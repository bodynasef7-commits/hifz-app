import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRecite } from '../lib/recite';
import { C } from '../lib/theme';

export function MicButton({ onStart, onStop }: { onStart: () => void; onStop: () => void }) {
  const phase = useRecite((s) => s.phase);
  const speaking = useRecite((s) => s.speaking);
  const progress = useRecite((s) => s.progress);
  const listening = phase === 'listening';
  const busy = phase === 'preparing' || phase === 'finishing';
  const label = phase === 'preparing' ? `${Math.round(progress * 100)}٪` : phase === 'finishing' ? '…' : listening ? '■' : '🎙';
  return (
    <View style={{ alignItems: 'center' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={listening ? 'إيقاف التسميع' : 'ابدأ التسميع'}
        disabled={busy}
        onPress={listening ? onStop : onStart}
        style={({ pressed }) => [
          st.btn,
          { backgroundColor: listening ? C.wrong : C.primary, opacity: pressed || busy ? 0.75 : 1 },
          listening && speaking && st.ring,
        ]}
      >
        <Text style={{ color: '#fff', fontSize: listening ? 22 : 26, fontWeight: '700' }}>{label}</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  btn: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', elevation: 3, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  ring: { borderWidth: 4, borderColor: C.primarySoft },
});
