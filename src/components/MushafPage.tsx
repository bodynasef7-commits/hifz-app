import { memo, useCallback, useMemo, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { PAGES, arNum, surahName, type Word as QWord } from '../lib/quran';
import { F, useTheme, type Theme } from '../lib/theme';
import { Word } from './Word';
import type { WordStatus } from '../judge/judge';
import type { Heat } from '../lib/db';

export type WordView = {
  statuses: Record<string, WordStatus>;
  current: string | null;
  hide: boolean;
  heat?: Map<string, Heat>;
};

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
const REF = 20;
const PAD = 14;

/** Font size per page and width, measured once. */
const fitCache = new Map<string, number>();

export function AyahMarker({ n, size, t }: { n: number; size: number; t: Theme }) {
  return (
    <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: F.quran, fontSize: size * 0.92, color: t.gold, writingDirection: 'rtl', marginHorizontal: size * 0.08 }}>
      {`﴿${arNum(n)}﴾`}
    </Text>
  );
}

function SurahHeader({ s, size, lineH, t }: { s: number; size: number; lineH: number; t: Theme }) {
  return (
    <View style={{ height: lineH, justifyContent: 'center' }}>
      <View
        style={{
          height: lineH * 0.82, borderRadius: lineH, borderWidth: 1.2, borderColor: t.gold, backgroundColor: t.goldSoft,
          alignItems: 'center', justifyContent: 'center', flexDirection: 'row-reverse', gap: 10,
        }}
      >
        <Text style={{ color: t.gold, fontSize: size * 0.55 }}>۞</Text>
        <Text allowFontScaling={false} style={{ fontFamily: F.quran, fontSize: size * 0.82, color: t.ink, lineHeight: lineH * 0.8 }}>
          سورة {surahName(s)}
        </Text>
        <Text style={{ color: t.gold, fontSize: size * 0.55 }}>۞</Text>
      </View>
    </View>
  );
}

/** Lays one page out invisibly at a reference size to learn how wide its longest line is. */
function Measure({ page, onDone }: { page: number; onDone: (maxWidth: number) => void }) {
  const lines = PAGES[page - 1] ?? [];
  const textLines = lines.filter((l) => l[0] === 't');
  const widths = useMemo(() => new Map<number, number>(), [page]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: 4000, opacity: 0 }}>
      {textLines.map((line, i) => (
        <View
          key={i}
          style={{ flexDirection: 'row-reverse', alignSelf: 'flex-start' }}
          onLayout={(e) => {
            widths.set(i, e.nativeEvent.layout.width);
            if (widths.size === textLines.length) onDone(Math.max(...widths.values()));
          }}
        >
          {(line[1] as QWord[]).map(([s, a, n, text, end]) => (
            <View key={`${s}:${a}:${n}`} style={{ flexDirection: 'row-reverse' }}>
              {n !== 0 ? (
                <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: F.quran, fontSize: REF, paddingHorizontal: 1 }}>{text}</Text>
              ) : null}
              {end > 0 || n === 0 ? (
                <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: F.quran, fontSize: REF * 0.92, marginHorizontal: REF * 0.08 }}>{`﴿${arNum(end)}﴾`}</Text>
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export const MushafPage = memo(function MushafPage({ page, view, onWord, width, height }: {
  page: number; view: WordView; onWord?: (w: QWord) => void; width?: number; height?: number;
}) {
  const t = useTheme();
  const win = useWindowDimensions();
  const W = width ?? win.width;
  const H = height ?? win.height;
  const key = `${page}:${Math.round(W)}`;
  const [size, setSize] = useState<number | null>(fitCache.get(key) ?? null);
  const lines = PAGES[page - 1] ?? [];
  const centred = page <= 2;

  const onMeasured = useCallback(
    (maxWidth: number) => {
      const avail = W - PAD * 2;
      // fit the longest line, leave a little air, and keep 15 lines inside the screen height
      const byWidth = (REF * avail * 0.97) / Math.max(1, maxWidth);
      const byHeight = (H * 0.82) / (15 * 1.9);
      const s = Math.max(12, Math.min(byWidth, byHeight, centred ? 30 : 34));
      fitCache.set(key, s);
      setSize(s);
    },
    [W, H, key, centred],
  );

  if (size == null) {
    return (
      <View style={{ width: W, flex: 1, backgroundColor: t.page }}>
        <Measure page={page} onDone={onMeasured} />
      </View>
    );
  }

  const lineH = size * 1.9;
  return (
    <View style={{ width: W, paddingHorizontal: PAD, paddingVertical: lineH * 0.25, backgroundColor: t.page }}>
      {lines.map((line, i) => {
        if (line[0] === 'h') return <SurahHeader key={i} s={line[1]} size={size} lineH={lineH} t={t} />;
        if (line[0] === 'b') {
          return (
            <View key={i} style={{ height: lineH, justifyContent: 'center' }}>
              <Text allowFontScaling={false} style={{ fontFamily: F.quran, fontSize: size, lineHeight: lineH, textAlign: 'center', color: t.ink }}>{BASMALA}</Text>
            </View>
          );
        }
        const words = line[1];
        const short = centred || words.length < 3;
        return (
          <View
            key={i}
            style={{
              flexDirection: 'row-reverse', alignItems: 'center', height: lineH,
              justifyContent: short ? 'center' : 'space-between', gap: short ? size * 0.35 : 0,
            }}
          >
            {words.map((w) => {
              const [s, a, n, text, end] = w;
              const k = `${s}:${a}:${n}`;
              if (n === 0) return <AyahMarker key={k} n={end} size={size} t={t} />;
              const status = view.statuses[k];
              const hidden = view.hide && (!status || status === 'pending');
              return (
                <View key={k} style={{ flexDirection: 'row-reverse', alignItems: 'center' }}>
                  <Word
                    text={text}
                    status={status}
                    hidden={hidden}
                    current={view.current === k}
                    heat={view.heat?.get(k)}
                    size={size}
                    lineH={lineH}
                    theme={t}
                    onPress={onWord ? () => onWord(w) : undefined}
                  />
                  {end > 0 ? <AyahMarker n={end} size={size} t={t} /> : null}
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
});
