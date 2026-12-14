import pagesData from '../../assets/quran/pages.json';
import meta from '../../assets/quran/meta.json';

/** [surah, ayah, wordIdx, text, ayahEnd]; wordIdx 0 is a lone verse marker */
export type Word = [number, number, number, string, number];
export type Line = ['h', number] | ['b'] | ['t', Word[]];
export type Surah = { n: number; name: string; ayahs: number; page: number; meccan: boolean };

export const PAGES = pagesData as unknown as Line[][];
export const SURAHS = meta.surahs as Surah[];
export const JUZ = meta.juz as { n: number; first: [number, number]; page: number }[];
export const PAGE_COUNT = PAGES.length;

const key = (s: number, a: number) => s * 1000 + a;

type AyahInfo = { page: number; words: string[] };
const ayahIndex = new Map<number, AyahInfo>();
PAGES.forEach((lines, i) => {
  for (const line of lines) {
    if (line[0] !== 't') continue;
    for (const [s, a, w, text] of line[1]) {
      if (w === 0) continue;
      const k = key(s, a);
      let info = ayahIndex.get(k);
      if (!info) ayahIndex.set(k, (info = { page: i + 1, words: [] }));
      info.words[w - 1] = text;
    }
  }
});

export function ayahText(s: number, a: number) {
  return ayahIndex.get(key(s, a))?.words.join(' ') ?? '';
}
export function ayahWordCount(s: number, a: number) {
  return ayahIndex.get(key(s, a))?.words.length ?? 0;
}
export function pageOf(s: number, a: number) {
  return ayahIndex.get(key(s, a))?.page ?? 1;
}

/** The ayahs on a page, in order. */
export function ayahsOnPage(page: number): [number, number][] {
  const out: [number, number][] = [];
  const seen = new Set<number>();
  for (const line of PAGES[page - 1] ?? []) {
    if (line[0] !== 't') continue;
    for (const [s, a, w] of line[1]) {
      if (w === 0 || seen.has(key(s, a))) continue;
      seen.add(key(s, a));
      out.push([s, a]);
    }
  }
  return out;
}

export function nextAyah(s: number, a: number): [number, number] | null {
  if (a < SURAHS[s - 1].ayahs) return [s, a + 1];
  if (s < 114) return [s + 1, 1];
  return null;
}

export function surahName(s: number) {
  return SURAHS[s - 1]?.name ?? '';
}

export function juzOfPage(page: number) {
  let j = 1;
  for (const z of JUZ) if (z.page <= page) j = z.n;
  return j;
}

const DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const arNum = (n: number) => String(n).replace(/\d/g, (d) => DIGITS[+d]);

/** Letters only: drop tashkeel, Quranic marks and tatweel; unify alef, ya and ta marbuta forms. */
export function normalize(t: string) {
  return t
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

let searchIndex: { s: number; a: number; norm: string }[] | null = null;
export function searchText(q: string, limit = 50) {
  const nq = normalize(q.trim()).replace(/\s+/g, ' ');
  if (nq.length < 2) return [];
  searchIndex ??= [...ayahIndex.entries()].map(([k, v]) => ({
    s: Math.floor(k / 1000),
    a: k % 1000,
    norm: normalize(v.words.join(' ')),
  }));
  const out: { s: number; a: number; page: number }[] = [];
  for (const e of searchIndex) {
    if (e.norm.includes(nq)) {
      out.push({ s: e.s, a: e.a, page: pageOf(e.s, e.a) });
      if (out.length >= limit) break;
    }
  }
  return out;
}

/** Every ayah from (s1,a1) to (s2,a2) inclusive. */
export function ayahRange(from: [number, number], to: [number, number]) {
  const out: [number, number][] = [];
  let cur: [number, number] | null = from;
  while (cur) {
    out.push(cur);
    if (cur[0] === to[0] && cur[1] === to[1]) break;
    cur = nextAyah(cur[0], cur[1]);
  }
  return out;
}
