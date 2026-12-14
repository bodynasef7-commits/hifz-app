# Credits and licences of bundled data

| what | source | licence |
| --- | --- | --- |
| Mushaf page and line layout (Madani 15 lines, KFGQPC V2 line breaks) and Uthmani word text | [zonetecde/mushaf-layout](https://github.com/zonetecde/mushaf-layout) (v2 branch, `mushaf/QPC2`), generated from Quran.com data | see that repository |
| Surah names, ayah counts, juz starts | [quran-meta](https://www.npmjs.com/package/quran-meta) | MIT |
| Amiri Quran font | [Amiri project](https://github.com/aliftype/amiri), via Google Fonts | SIL Open Font License 1.1 (`assets/fonts/AmiriQuran-OFL.txt`) |
| Recitation recognition | [Quran Lab TajweedFormer V4](https://huggingface.co/Quran-Lab/tajweedformer-v4) SDK | Quran-Lab No-Profit License 1.3: free, no paywall on features it powers, its output is not a religious ruling |

Regenerate the Quran data with `node scripts/build-quran-data.mjs <mushaf-layout checkout>`.

## IBM Plex Sans Arabic
The interface font, © IBM Corp., under the SIL Open Font License 1.1 (`assets/fonts/IBMPlexSansArabic-OFL.txt`), from github.com/google/fonts.
