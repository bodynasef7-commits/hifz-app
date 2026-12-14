import { memo, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View, type TextStyle } from 'react-native';
import { F, type Theme } from '../lib/theme';
import type { WordStatus } from '../judge/judge';
import type { Heat } from '../lib/db';

export function wordColors(t: Theme, st: WordStatus | undefined, heat?: Heat): TextStyle {
  switch (st) {
    case 'wrong': return { color: t.wrong, backgroundColor: t.wrongSoft };
    case 'missed': return { color: t.missed, backgroundColor: t.missedSoft };
    case 'harakah': return { color: t.ink, backgroundColor: t.harakahSoft };
  }
  if (heat && heat !== 'green') return { color: t.ink, backgroundColor: t.heat[heat] };
  return { color: t.ink };
}

/**
 * One Quran word. Hidden words keep their place (so lines never move) and fade
 * up into view when recited; a wrong or missed word turns red or orange and shakes once.
 */
export const Word = memo(function Word({ text, status, hidden, current, heat, size, lineH, theme: t, onPress }: {
  text: string;
  status?: WordStatus;
  hidden: boolean;
  current: boolean;
  heat?: Heat;
  size: number;
  lineH: number;
  theme: Theme;
  onPress?: () => void;
}) {
  const shown = useRef(new Animated.Value(hidden ? 0 : 1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const prev = useRef(status);

  useEffect(() => {
    Animated.timing(shown, {
      toValue: hidden ? 0 : 1,
      duration: hidden ? 120 : 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [hidden, shown]);

  useEffect(() => {
    const was = prev.current;
    prev.current = status;
    if (was === status) return;
    if (status === 'wrong' || status === 'missed') {
      shake.setValue(0);
      Animated.sequence(
        [6, -6, 4, -4, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 55, useNativeDriver: true })),
      ).start();
    }
  }, [status, shake]);

  // the word the reciter is on breathes gently while it is still hidden
  useEffect(() => {
    if (!(current && hidden)) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [current, hidden, pulse]);

  const colors = wordColors(t, status, hidden ? undefined : heat);
  const body = (
    <View style={{ height: lineH, justifyContent: 'center' }}>
      {current && hidden ? (
        <Animated.View
          style={{
            position: 'absolute', left: 2, right: 2, bottom: lineH * 0.18, height: 3, borderRadius: 2,
            backgroundColor: t.primary, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
          }}
        />
      ) : null}
      <Animated.Text
        numberOfLines={1}
        allowFontScaling={false}
        style={[
          {
            fontFamily: F.quran, fontSize: size, lineHeight: lineH, writingDirection: 'rtl',
            borderRadius: 6, paddingHorizontal: 1,
          },
          colors,
          !colors.backgroundColor && { backgroundColor: 'transparent' },
          {
            opacity: shown,
            transform: [
              { translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [size * 0.25, 0] }) },
              { translateX: shake },
            ],
          },
        ]}
      >
        {text}
      </Animated.Text>
    </View>
  );
  if (!onPress) return body;
  return <Pressable onPress={onPress}>{body}</Pressable>;
});
