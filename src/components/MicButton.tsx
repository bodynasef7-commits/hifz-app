import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRecite } from '../lib/recite';
import { useTheme } from '../lib/theme';
import { arNum } from '../lib/quran';
import { T } from './ui';

export function MicButton({ onStart, onStop, size = 72 }: { onStart: () => void; onStop: () => void; size?: number }) {
  const t = useTheme();
  const phase = useRecite((s) => s.phase);
  const speaking = useRecite((s) => s.speaking);
  const progress = useRecite((s) => s.progress);
  const listening = phase === 'listening';
  const busy = phase === 'preparing' || phase === 'finishing';
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!listening) {
      ring.stopAnimation();
      ring.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(ring, { toValue: 1, duration: speaking ? 1100 : 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [listening, speaking, ring]);

  const bg = listening ? t.wrong : t.primary;
  return (
    <View style={{ width: size * 1.6, height: size * 1.6, alignItems: 'center', justifyContent: 'center' }}>
      {listening ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: bg,
            opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.55] }) }],
          }}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={listening ? 'إيقاف التسميع' : 'ابدأ التسميع'}
        disabled={busy}
        onPress={listening ? onStop : onStart}
        style={({ pressed }) => ({
          width: size, height: size, borderRadius: size, backgroundColor: bg, alignItems: 'center', justifyContent: 'center',
          opacity: busy ? 0.8 : 1, transform: [{ scale: pressed ? 0.94 : 1 }],
          shadowColor: bg, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6,
        })}
      >
        {phase === 'preparing' ? (
          <T size={15} bold color={t.primaryInk} center>{arNum(Math.round(progress * 100))}٪</T>
        ) : (
          <Ionicons name={listening ? 'stop' : busy ? 'hourglass-outline' : 'mic'} size={size * 0.42} color={listening ? '#fff' : t.primaryInk} />
        )}
      </Pressable>
    </View>
  );
}
