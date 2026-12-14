// Builds the Quran data the app ships with, from two open sources:
//  - mushaf layout (15-line Madani, KFGQPC V2 lines): github.com/zonetecde/mushaf-layout (v2 branch, mushaf/QPC2)
//  - surah and juz metadata: the quran-meta npm package (MIT)
// Usage: node scripts/build-quran-data.mjs <path-to-mushaf-layout-checkout>
import fs from 'node:fs';
import path from 'node:path';
import { getSurahMeta, getJuzMeta } from 'quran-meta/hafs';

const src = process.argv[2];
if (!src) throw new Error('pass the path of a mushaf-layout checkout');
const dir = path.join(src, 'mushaf', 'QPC2');
const outDir = path.join(import.meta.dirname, '..', 'assets', 'quran');
fs.mkdirSync(outDir, { recursive: true });

const ARABIC_DIGITS = /^[٠-٩]+$/;
const toInt = (s) => Number([...s].map((c) => c.charCodeAt(0) - 0x0660).join(''));

// pages[i] = lines; line = ["h", surah] | ["b"] | ["t", words, centered]
// word = [surah, ayah, word, text, ayahEndNumber] (word 0 = a verse-number marker alone on its line)
const pages = [];
const surahFirstPage = {};
const ayahFirstPage = {};
let words = 0;
for (let p = 1; p <= 604; p++) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, `page-${String(p).padStart(3, '0')}.json`), 'utf8'));
  const lines = [];
  for (const l of d.lines) {
    if (l.type === 'surah-header') {
      const s = Number(l.surah);
      surahFirstPage[s] ??= p;
      lines.push(['h', s]);
    } else if (l.type === 'basmala') {
      lines.push(['b']);
    } else {
      const ws = l.words.map((w) => {
        const [s, a, i] = w.location.split(':').map(Number);
        ayahFirstPage[`${s}:${a}`] ??= p;
        const parts = w.word.trim().split(' ');
        const last = parts[parts.length - 1];
        if (parts.length === 1 && ARABIC_DIGITS.test(last)) return [s, a, 0, '', toInt(last)];
        words++;
        if (parts.length > 1 && ARABIC_DIGITS.test(last)) return [s, a, i, parts.slice(0, -1).join(' '), toInt(last)];
        return [s, a, i, w.word.trim(), 0];
      });
      lines.push(['t', ws]);
    }
  }
  pages.push(lines);
}
// Al-Fatiha starts on page 1 without a header line in some layouts
surahFirstPage[1] ??= 1;

const surahs = [];
for (let s = 1; s <= 114; s++) {
  const m = getSurahMeta(s);
  surahs.push({ n: s, name: m.name, ayahs: m.ayahCount, page: surahFirstPage[s], meccan: m.isMeccan });
}
const juz = [];
for (let j = 1; j <= 30; j++) {
  const m = getJuzMeta(j);
  juz.push({ n: j, first: m.first, page: ayahFirstPage[`${m.first[0]}:${m.first[1]}`] });
}

fs.writeFileSync(path.join(outDir, 'pages.json'), JSON.stringify(pages));
fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify({ surahs, juz }));
console.log(`pages: ${pages.length}, words: ${words}, surahs with a page: ${Object.keys(surahFirstPage).length}`);
