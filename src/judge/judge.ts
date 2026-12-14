import { scoreWord } from './align.ts';

export type ExpectedWord = {
  /** the legal ways to say this word, as unit ids; forms[0] is the default */
  forms: number[][];
  /** true when a reciter may stop after this word */
  stoppableAfter: boolean;
};

export type WordStatus = 'pending' | 'correct' | 'harakah' | 'wrong' | 'missed';

export type WordResult = {
  status: WordStatus;
  /** heard unit range [from, to) in the take, when the word was heard */
  from?: number;
  to?: number;
  /** how many times the reciter went back over this word */
  repeats: number;
};

export type JudgeOptions = {
  /** show mistakes in short vowels only; off by default until they are calibrated */
  harakat: boolean;
  /** a word whose closest form is at most this far (distance / length) is wrong rather than unheard */
  wrongRatio: number;
  /** how far back a repeat may start, in words */
  repeatWindow: number;
  /** how many heard units may come before the first word (isti'adha, basmala) */
  preamble: number;
};

const DEFAULTS: JudgeOptions = { harakat: false, wrongRatio: 0.5, repeatWindow: 4, preamble: 120 };

type Fit = { ratio: number; vowelOnly: boolean; k: number };

/**
 * Follows a recitation against an expected word list, one word at a time.
 * Feed it the take's units (blank and word bar removed) and how many of them
 * are settled; it judges settled units only, so a result never flips back.
 */
export class Judge {
  readonly words: ExpectedWord[];
  readonly results: WordResult[];
  readonly opts: JudgeOptions;
  private vowels: ReadonlySet<number>;
  /** next word to judge */
  cursor = 0;
  /** next heard unit to read */
  private p = 0;
  private started = false;

  constructor(words: ExpectedWord[], vowels: Iterable<number>, opts: Partial<JudgeOptions> = {}) {
    this.words = words;
    this.vowels = new Set(vowels);
    this.opts = { ...DEFAULTS, ...opts };
    this.results = words.map(() => ({ status: 'pending' as WordStatus, repeats: 0 }));
  }

  /** Add more words at the end, for a recitation that runs past what was loaded. */
  append(words: ExpectedWord[]) {
    for (const w of words) {
      this.words.push(w);
      this.results.push({ status: 'pending', repeats: 0 });
    }
  }

  get done() {
    return this.cursor >= this.words.length;
  }

  /** Best fit of word w at heard position p, trying lengths around the form's. */
  private fit(units: readonly number[], p: number, w: number, avail: number): Fit {
    const forms = this.words[w].forms;
    const lens = forms.map((f) => f.length);
    const lo = Math.max(1, Math.min(...lens) - 2);
    const hi = Math.min(avail, Math.max(...lens) + 2);
    let best: Fit = { ratio: Infinity, vowelOnly: false, k: 0 };
    for (let k = lo; k <= hi; k++) {
      const s = scoreWord(units.slice(p, p + k), forms, this.vowels);
      // prefer the closer fit, then the longer one on ties so trailing vowels are not left behind
      if (s.ratio < best.ratio || (s.ratio === best.ratio && !(best.vowelOnly && !s.vowelOnly))) {
        best = { ratio: s.ratio, vowelOnly: s.vowelOnly, k };
      }
    }
    return best;
  }

  private maxLen(w: number) {
    return Math.max(...this.words[w].forms.map((f) => f.length));
  }

  /**
   * Judge as far as the settled units allow. `final` means the take is over:
   * everything heard counts, and words still unheard stay pending.
   * Returns the indices of words whose status changed.
   */
  update(units: readonly number[], settled: number, final = false): number[] {
    const changed: number[] = [];
    const limit = final ? units.length : Math.min(settled, units.length);
    const set = (w: number, r: Partial<WordResult>) => {
      Object.assign(this.results[w], r);
      changed.push(w);
    };

    while (!this.done && this.p < limit) {
      const w = this.cursor;
      const avail = limit - this.p;
      const need = this.maxLen(w) + 2;
      const enough = final || avail >= need + 1;
      const here = this.fit(units, this.p, w, avail);

      // before the first word: drop isti'adha, basmala and noise one unit at a time
      if (!this.started) {
        if (here.ratio === 0 && (enough || avail > here.k)) {
          this.started = true;
        } else if (!enough) {
          break;
        } else if (this.p >= this.opts.preamble || (here.ratio <= 0.2 && !this.betterSoon(units, avail, here.ratio))) {
          this.started = true;
        } else {
          this.p++;
          continue;
        }
      }

      // an exact word, with something heard after it, needs no more waiting
      if (here.ratio === 0 && (final || avail > here.k)) {
        set(w, { status: 'correct', from: this.p, to: this.p + here.k });
        this.p += here.k;
        this.cursor++;
        continue;
      }
      if (!enough) break;

      // going back over words already said is allowed
      const back = this.repeatAt(units, this.p, avail);
      if (back && back.fit.ratio === 0 && here.ratio > 0) {
        for (let r = back.from; r < w; r++) this.results[r].repeats++;
        this.p += back.k;
        continue;
      }

      // the reciter jumped ahead: the next word or two fit far better
      const skip = this.skipAt(units, this.p, avail, here.ratio);
      if (skip > 0) {
        for (let s = 0; s < skip; s++) set(w + s, { status: 'missed' });
        this.cursor += skip;
        continue;
      }

      if (here.vowelOnly && here.ratio > 0) {
        set(w, { status: this.opts.harakat ? 'harakah' : 'correct', from: this.p, to: this.p + here.k });
      } else if (here.ratio <= this.opts.wrongRatio) {
        set(w, { status: 'wrong', from: this.p, to: this.p + here.k });
      } else {
        // nothing close: count the word as said wrongly over its own length
        const k = Math.min(avail, here.k || this.maxLen(w));
        set(w, { status: 'wrong', from: this.p, to: this.p + k });
        this.p += k;
        this.cursor++;
        continue;
      }
      this.p += here.k;
      this.cursor++;
    }
    return changed;
  }

  /** Whether the first word fits better a unit or two later: then we are still in the preamble. */
  private betterSoon(units: readonly number[], avail: number, ratio: number) {
    for (let d = 1; d <= 2 && d < avail; d++) {
      if (this.fit(units, this.p + d, this.cursor, avail - d).ratio < ratio) return true;
    }
    return false;
  }

  private repeatAt(units: readonly number[], p: number, avail: number) {
    const w = this.cursor;
    for (let from = w - 1; from >= Math.max(0, w - this.opts.repeatWindow); from--) {
      const f = this.fit(units, p, from, avail);
      if (f.ratio === 0) return { from, k: f.k, fit: f };
    }
    return null;
  }

  private skipAt(units: readonly number[], p: number, avail: number, hereRatio: number) {
    for (let s = 1; s <= 2 && this.cursor + s < this.words.length; s++) {
      const f = this.fit(units, p, this.cursor + s, avail);
      if (f.ratio <= 0.15 && f.ratio + 0.25 < hereRatio) return s;
    }
    return 0;
  }

  /** Words the reciter never reached once the take is over. */
  finishMissing(upTo = this.words.length) {
    const changed: number[] = [];
    for (let w = this.cursor; w < upTo; w++) {
      this.results[w].status = 'missed';
      changed.push(w);
    }
    this.cursor = Math.max(this.cursor, upTo);
    return changed;
  }
}

/** Remove blank and word-bar tokens from a decoded stream. */
export function toUnits(ids: readonly number[], blank: number, wordBar: number) {
  return ids.filter((id) => id !== blank && id !== wordBar);
}

/**
 * Map the reference's phonetic words onto the mushaf's words.
 * Returns, per mushaf word, the phonetic word indices it covers.
 */
export function mapWords(phonetic: { stoppableAfter: boolean }[], mushafCount: number): number[][] {
  const P = phonetic.length;
  if (P === mushafCount) return phonetic.map((_, i) => [i]);
  if (P > mushafCount) {
    // merge runs that cannot be stopped inside (muqatta'at letter names) until counts agree
    const groups: number[][] = phonetic.map((_, i) => [i]);
    let i = 0;
    while (groups.length > mushafCount && i < groups.length - 1) {
      const last = groups[i][groups[i].length - 1];
      if (!phonetic[last].stoppableAfter) groups.splice(i, 2, [...groups[i], ...groups[i + 1]]);
      else i++;
    }
    while (groups.length > mushafCount) {
      const a = groups.splice(groups.length - 2, 2);
      groups.push([...a[0], ...a[1]]);
    }
    return groups;
  }
  // fewer phonetic words: share them across the mushaf words in order
  return Array.from({ length: mushafCount }, (_, j) => [Math.min(P - 1, Math.floor((j * P) / mushafCount))]);
}

/** The status a mushaf word shows when it covers several phonetic words: the worst wins. */
export function worst(statuses: WordStatus[]): WordStatus {
  const order: WordStatus[] = ['wrong', 'missed', 'harakah', 'pending', 'correct'];
  for (const s of order) if (statuses.includes(s)) return s;
  return 'pending';
}
