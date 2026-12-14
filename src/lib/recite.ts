import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { create } from 'zustand';
import { Recitation, normalizeReason, type ChunkEvent, type HeardToken, type PrepareResult, type SessionEvent } from '../../modules/recitation/src';
import { Judge, mapWords, toUnits, worst, type ExpectedWord, type WordStatus } from '../judge/judge';
import { ayahWordCount, nextAyah } from './quran';
import { saveSession, type WordMark } from './db';
import { useSettings } from './settings';

export type Phase = 'idle' | 'preparing' | 'ready' | 'listening' | 'finishing' | 'error';
export type Kind = 'recite' | 'test';

/** "s:a:w" of a mushaf word */
export const wkey = (s: number, a: number, w: number) => `${s}:${a}:${w}`;

type State = {
  phase: Phase;
  progress: number;
  error: string | null;
  model: PrepareResult | null;
  kind: Kind;
  statuses: Record<string, WordStatus>;
  /** the mushaf word the reciter is on */
  current: string | null;
  from: [number, number] | null;
  /** last ayah of a bounded session (test mode) */
  to: [number, number] | null;
  lastSessionId: number | null;
  speaking: boolean;
};

export const useRecite = create<State>(() => ({
  phase: 'idle',
  progress: 0,
  error: null,
  model: null,
  kind: 'recite',
  statuses: {},
  current: null,
  from: null,
  to: null,
  lastSessionId: null,
  speaking: false,
}));

const set = useRecite.setState;
const get = useRecite.getState;

export const nativeAvailable = () => !!Recitation && Recitation.isAvailable();

function key() {
  const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;
  return (Platform.OS === 'ios' ? extra.quranLabKeyIos : extra.quranLabKeyAndroid) ?? '';
}

function message(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (/no_key|key/i.test(m) && !key()) return 'مفتاح Quran Lab مش موجود في النسخة دي. ضيفه في GitHub Secrets وابني تاني.';
  if (/network|offline|internet/i.test(m)) return 'محتاج إنترنت أول مرة عشان ينزل نموذج التسميع (حوالي ٥٥ ميجا).';
  if (/permission|microphone|record/i.test(m)) return 'اسمح للتطبيق باستخدام الميكروفون من الإعدادات.';
  return m;
}

let progressSub: { remove(): void } | null = null;

/** Download and load the model once; safe to call again. */
export async function prepare() {
  if (!Recitation) {
    set({ phase: 'error', error: 'التسميع محتاج النسخة المبنية من التطبيق (IPA أو APK)، مش شغال في Expo Go أو المتصفح.' });
    return null;
  }
  const { model, phase } = get();
  if (model) return model;
  if (phase === 'preparing') return null;
  set({ phase: 'preparing', progress: 0, error: null });
  try {
    Recitation.configure(key());
    progressSub?.remove();
    progressSub = Recitation.addListener('onProgress', (e) => set({ progress: e.total ? e.done / e.total : 0 }));
    const m = await Recitation.prepare();
    set({ model: m, phase: 'ready', progress: 1 });
    return m;
  } catch (e) {
    set({ phase: 'error', error: message(e) });
    return null;
  } finally {
    progressSub?.remove();
    progressSub = null;
  }
}

// ---- one take ----
type Owner = { s: number; a: number; w: number };
let judge: Judge | null = null;
/** for each phonetic word in the judge, the mushaf word it belongs to */
let owners: Owner[] = [];
/** for each mushaf word key, its phonetic word indices */
let groups = new Map<string, number[]>();
let tokens: HeardToken[] = [];
let take = 0;
let startedAt = 0;
let loadedUpTo: [number, number] | null = null;
let loading = false;
let subs: { remove(): void }[] = [];
let vowels: number[] = [];

async function loadAyah(s: number, a: number) {
  const ref = await Recitation!.ayahWords(s, a);
  const count = ayahWordCount(s, a);
  const map = mapWords(ref, count);
  const words: ExpectedWord[] = [];
  const base = owners.length;
  map.forEach((phon, j) => {
    groups.set(wkey(s, a, j + 1), phon.map((i) => base + i));
  });
  ref.forEach((r, i) => {
    const j = map.findIndex((g) => g.includes(i));
    owners.push({ s, a, w: (j < 0 ? count - 1 : j) + 1 });
    words.push({ forms: r.forms.length ? r.forms : [r.units], stoppableAfter: r.stoppableAfter });
  });
  return words;
}

/** Load ayahs after what is loaded until at least `min` more phonetic words are waiting. */
async function loadMore(min = 40) {
  if (loading || !loadedUpTo || !judge) return;
  loading = true;
  try {
    const to = get().to;
    while (judge.words.length - judge.cursor < min) {
      if (to && loadedUpTo[0] === to[0] && loadedUpTo[1] === to[1]) break;
      const next = nextAyah(loadedUpTo[0], loadedUpTo[1]);
      if (!next) break;
      judge.append(await loadAyah(next[0], next[1]));
      loadedUpTo = next;
    }
  } finally {
    loading = false;
  }
}

function refresh(changed: number[]) {
  if (!judge) return;
  const statuses = { ...get().statuses };
  const touched = new Set(changed.map((i) => owners[i]).filter(Boolean).map((o) => wkey(o.s, o.a, o.w)));
  for (const k of touched) {
    const g = groups.get(k) ?? [];
    statuses[k] = worst(g.map((i) => judge!.results[i]?.status ?? 'pending'));
  }
  const cur = owners[judge.cursor];
  set({ statuses, current: cur ? wkey(cur.s, cur.a, cur.w) : null });
}

function onChunk(e: ChunkEvent) {
  if (e.take !== take || !judge || !get().model) return;
  const { blank, wordBar } = get().model!;
  tokens = tokens.slice(0, e.base).concat(e.tokens);
  const ids = tokens.map((t) => t.id);
  const units = toUnits(ids, blank, wordBar);
  const settledUnits = toUnits(ids.slice(0, e.settled), blank, wordBar).length;
  refresh(judge.update(units, settledUnits, e.isFinal));
  if (get().speaking !== e.speech) set({ speaking: e.speech });
  void loadMore();
  // a bounded take ends by itself once its last word is judged
  if (judge.done && get().to) void stop();
}

function onEvent(e: SessionEvent) {
  if (e.take !== take) return;
  if (e.type === 'speechStarted') set({ speaking: true });
  if (e.type === 'speechEnded') set({ speaking: false });
  if (e.type === 'backendChanged') tokens = [];
  if (e.type === 'ended') {
    const reason = normalizeReason(e.reason);
    if (e.error) set({ error: message(e.error) });
    void finish(reason === 'error');
  }
}

/** Start listening from an ayah. `to` bounds the take (test mode). */
export async function start(from: [number, number], opts: { kind?: Kind; to?: [number, number] } = {}) {
  const m = await prepare();
  if (!m || !Recitation) return false;
  if (get().phase === 'listening') await cancel();
  const names = m.tokenNames;
  const vowelNames = new Set(['a', 'i', 'u', 'aa', 'ii', 'uu']);
  vowels = names.map((n, i) => (vowelNames.has(n.toLowerCase()) ? i : -1)).filter((i) => i >= 0);
  if (!vowels.length) vowels = [31, 32, 33, 34, 35, 36];

  owners = [];
  groups = new Map();
  tokens = [];
  const { harakat, endOnSilenceMs } = useSettings.getState();
  judge = new Judge([], vowels, { harakat });
  set({ statuses: {}, current: null, from, to: opts.to ?? null, kind: opts.kind ?? 'recite', error: null, lastSessionId: null });
  try {
    judge.append(await loadAyah(from[0], from[1]));
    loadedUpTo = from;
    await loadMore();
    refresh([0]);
    subs.forEach((s) => s.remove());
    subs = [Recitation.addListener('onChunk', onChunk), Recitation.addListener('onEvent', onEvent)];
    startedAt = Date.now();
    take = await Recitation.start(endOnSilenceMs > 0 ? endOnSilenceMs : null);
    set({ phase: 'listening' });
    return true;
  } catch (e) {
    set({ phase: 'error', error: message(e) });
    return false;
  }
}

/** Stop listening; the final chunk and the ended event finish the take. */
export async function stop() {
  if (get().phase !== 'listening' || !Recitation) return;
  set({ phase: 'finishing' });
  try {
    await Recitation.stop();
  } catch {
    await finish(true);
  }
  // if the ended event never comes, finish anyway
  setTimeout(() => {
    if (get().phase === 'finishing') void finish(false);
  }, 4000);
}

export async function cancel() {
  subs.forEach((s) => s.remove());
  subs = [];
  judge = null;
  try {
    await Recitation?.cancel();
  } catch {}
  set({ phase: get().model ? 'ready' : 'idle', statuses: {}, current: null, speaking: false });
}

async function finish(failed: boolean) {
  if (!judge || (get().phase !== 'listening' && get().phase !== 'finishing')) return;
  subs.forEach((s) => s.remove());
  subs = [];
  const j = judge;
  judge = null;
  const { to, kind, from } = get();
  // in a bounded take, words never reached count as missed
  const changed = to ? j.finishMissing() : [];
  if (changed.length) {
    judge = j;
    refresh(changed);
    judge = null;
  }
  const statuses = get().statuses;
  const marks: WordMark[] = Object.entries(statuses)
    .filter(([, st]) => st !== 'pending')
    .map(([k, status]) => {
      const [s, a, w] = k.split(':').map(Number);
      return { s, a, w, status };
    });
  let lastSessionId: number | null = null;
  if (marks.length && from) {
    const last = marks.reduce((m, x) => (x.s * 1000 + x.a > m.s * 1000 + m.a ? x : m), marks[0]);
    const count = (st: string) => marks.filter((m) => m.status === st).length;
    lastSessionId = saveSession(
      {
        kind,
        started_at: startedAt,
        ended_at: Date.now(),
        from_s: from[0], from_a: from[1], to_s: last.s, to_a: last.a,
        words: marks.length,
        correct: count('correct'),
        mistakes: count('wrong') + count('harakah'),
        missed: count('missed'),
        duration_ms: Date.now() - startedAt,
      },
      marks,
    );
  }
  set({ phase: failed && !lastSessionId ? 'error' : 'ready', lastSessionId, speaking: false, current: null });
}
