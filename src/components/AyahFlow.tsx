import { View } from 'react-native';
import { ayahText } from '../lib/quran';
import { useTheme } from '../lib/theme';
import { Word } from './Word';
import { AyahMarker } from './MushafPage';
import type { WordStatus } from '../judge/judge';

/** A run of ayahs that wraps word by word (a word never splits), each word coloured by its status. */
export function AyahFlow({ ayahs, statuses, hide, current, size = 24 }: {
  ayahs: [number, number][];
  statuses: Record<string, WordStatus | string>;
  hide?: boolean;
  current?: string | null;
  size?: number;
}) {
  const t = useTheme();
  const lineH = size * 1.9;
  return (
    <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', columnGap: size * 0.28, alignItems: 'center' }}>
      {ayahs.flatMap(([s, a]) => [
        ...ayahText(s, a).split(' ').map((text, i) => {
          const k = `${s}:${a}:${i + 1}`;
          const status = statuses[k] as WordStatus | undefined;
          return (
            <Word
              key={k}
              text={text}
              status={status}
              hidden={!!hide && (!status || status === 'pending')}
              current={current === k}
              size={size}
              lineH={lineH}
              theme={t}
            />
          );
        }),
        <AyahMarker key={`${s}:${a}:end`} n={a} size={size} t={t} />,
      ])}
    </View>
  );
}
