import { memo } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { PAGES, arNum, surahName, type Word } from '../lib/quran';
import { C, F } from '../lib/theme';
import type { WordStatus } from '../judge/judge';
import type { Heat } from '../lib/db';

export type WordView = {
  statuses: Record<string, WordStatus>;
  current: string | null;
  /** hide words that have not been recited yet */
  hide: boolean;
  heat?: Map<string, Heat>;
};

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';

export function wordStyle(st: WordStatus | undefined, hidden: boolean, heat?: Heat) {
  if (hidden) return { color: 'transparent' };
  switch (st) {
    case 'wrong': return { color: C.wrong, backgroundColor: C.wrongSoft };
    case 'missed': return { color: C.missed, backgroundColor: C.missedSoft };
    case 'harakah': return { color: C.ink, backgroundColor: C.harakahSoft };
  }
  if (heat && heat !== 'green') return { color: C.ink, backgroundColor: C.heat[heat] };
  return { color: C.ink };
}

export const MushafPage = memo(function MushafPage({ page, view, onWord, width }: {
  page: number; view: WordView; onWord?: (w: Word) => void; width?: number;
}) {
  const win = useWindowDimensions();
  const W = width ?? win.width;
  const size = Math.min(30, Math.max(15, (W - 24) / 16.5));
  const lineH = size * 1.95;
  const lines = PAGES[page - 1] ?? [];
  // the first two pages are short and centred
  const centred = page <= 2;

  return (
    <View style={[st.page, { width: W, paddingVertical: lineH * 0.3 }]}>
      {lines.map((line, i) => {
        if (line[0] === 'h') {
          return (
            <View key={i} style={[st.header, { height: lineH }]}>
              <Text style={[st.headerText, { fontSize: size * 0.8 }]}>سورة {surahName(line[1])}</Text>
            </View>
          );
        }
        if (line[0] === 'b') {
          return (
            <View key={i} style={{ height: lineH, justifyContent: 'center' }}>
              <Text style={[st.q, { fontSize: size, textAlign: 'center', lineHeight: lineH }]}>{BASMALA}</Text>
            </View>
          );
        }
        const words = line[1];
        return (
          <View
            key={i}
            style={[st.line, { height: lineH, justifyContent: centred || words.length < 3 ? 'center' : 'space-between', gap: centred ? size * 0.3 : 0 }]}
          >
            {words.map((w) => {
              const [s, a, n, text, end] = w;
              const k = `${s}:${a}:${n}`;
              if (n === 0) return <Marker key={k} n={end} size={size} hidden={false} />;
              const status = view.statuses[k];
              const hidden = view.hide && (!status || status === 'pending');
              const isCur = view.current === k;
              return (
                <Pressable key={k} onPress={onWord ? () => onWord(w) : undefined} style={{ flexDirection: 'row-reverse', alignItems: 'center' }}>
                  <Text
                    style={[
                      st.q,
                      { fontSize: size, lineHeight: lineH, borderRadius: 4 },
                      wordStyle(status, hidden, view.heat?.get(k)),
                      isCur && hidden && st.cur,
                    ]}
                  >
                    {text}
                  </Text>
                  {end > 0 && <Marker n={end} size={size} hidden={false} />}
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
});

function Marker({ n, size }: { n: number; size: number; hidden: boolean }) {
  return <Text style={[st.q, { fontSize: size * 0.9, color: C.gold, marginHorizontal: 1 }]}>{`﴿${arNum(n)}﴾`}</Text>;
}

const st = StyleSheet.create({
  page: { backgroundColor: C.page, paddingHorizontal: 12, alignSelf: 'center' },
  line: { flexDirection: 'row-reverse', alignItems: 'center' },
  q: { fontFamily: F.quran, writingDirection: 'rtl', color: C.ink },
  header: { borderWidth: 1, borderColor: C.gold, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6EEDB', marginVertical: 2 },
  headerText: { fontFamily: F.quran, color: C.ink },
  cur: { borderBottomWidth: 2, borderBottomColor: C.primary, backgroundColor: C.primarySoft },
});
