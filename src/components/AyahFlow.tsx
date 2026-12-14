import { StyleSheet, Text, View } from 'react-native';
import { arNum, ayahText } from '../lib/quran';
import { C, F } from '../lib/theme';
import { wordStyle } from './MushafPage';
import type { WordStatus } from '../judge/judge';

/** A run of ayahs as wrapping text, each word coloured by its status. */
export function AyahFlow({ ayahs, statuses, hide, current, size = 24 }: {
  ayahs: [number, number][];
  statuses: Record<string, WordStatus | string>;
  hide?: boolean;
  current?: string | null;
  size?: number;
}) {
  return (
    <View style={st.wrap}>
      {ayahs.flatMap(([s, a]) => {
        const words = ayahText(s, a).split(' ');
        return [
          ...words.map((text, i) => {
            const k = `${s}:${a}:${i + 1}`;
            const status = statuses[k] as WordStatus | undefined;
            const hidden = !!hide && (!status || status === 'pending');
            return (
              <Text
                key={k}
                style={[
                  st.q,
                  { fontSize: size, lineHeight: size * 1.9 },
                  wordStyle(status, hidden),
                  current === k && hidden && st.cur,
                ]}
              >
                {text}
              </Text>
            );
          }),
          <Text key={`${s}:${a}:end`} style={[st.q, { fontSize: size * 0.85, color: C.gold, lineHeight: size * 1.9 }]}>
            {`﴿${arNum(a)}﴾`}
          </Text>,
        ];
      })}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row-reverse', flexWrap: 'wrap', columnGap: 6, alignItems: 'center' },
  q: { fontFamily: F.quran, color: C.ink, writingDirection: 'rtl', borderRadius: 4 },
  cur: { borderBottomWidth: 2, borderBottomColor: C.primary, backgroundColor: C.primarySoft, minWidth: 30 },
});
