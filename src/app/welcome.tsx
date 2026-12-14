import { View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar, Button, Card, Icon, IconBadge, Row, Screen, T, type IconName } from '../components/ui';
import { useSettings } from '../lib/settings';
import { nativeAvailable, prepare, useRecite } from '../lib/recite';
import { arNum } from '../lib/quran';
import { DISCLAIMER, useTheme } from '../lib/theme';

export default function Welcome() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const set = useSettings((s) => s.set);
  const phase = useRecite((r) => r.phase);
  const progress = useRecite((r) => r.progress);
  const error = useRecite((r) => r.error);
  const done = () => {
    set({ onboarded: true });
    router.replace('/');
  };
  const steps: { icon: IconName; text: string; color: string; bg: string }[] = [
    { icon: 'book-outline', text: 'افتح الصفحة اللي عايز تسمّعها ودوس على الميكروفون', color: t.primary, bg: t.primarySoft },
    { icon: 'eye-off-outline', text: 'الآيات بتختفي، وكل كلمة بتظهر لما تقولها صح', color: t.gold, bg: t.goldSoft },
    { icon: 'alert-circle-outline', text: 'الغلط بيظهر بالأحمر، واللي فاتك بالبرتقالي', color: t.wrong, bg: t.wrongSoft },
    { icon: 'stats-chart-outline', text: 'بعد كل جلسة نتيجتك، وأخطاءك بتتجمع عشان تراجعها', color: t.missed, bg: t.missedSoft },
  ];

  return (
    <Screen style={{ paddingTop: insets.top + 16 }}>
      <LinearGradient colors={t.hero} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ borderRadius: 28, padding: 26, alignItems: 'center', gap: 8 }}>
        <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="mic" size={36} color="#fff" />
        </View>
        <T size={30} bold center color="#fff">تسميع</T>
        <T center color="rgba(255,255,255,0.85)">سمّع القرآن، والتطبيق يتابعك كلمة بكلمة ويعرّفك فين غلطت</T>
      </LinearGradient>

      <Card>
        {steps.map((s) => (
          <Row key={s.icon} gap={12}>
            <IconBadge name={s.icon} color={s.color} bg={s.bg} size={36} />
            <T size={14} style={{ flex: 1 }}>{s.text}</T>
          </Row>
        ))}
      </Card>

      <Card>
        <Row gap={8}><Icon name="shield-checkmark-outline" size={18} color={t.primary} /><T weight="semibold">نموذج التسميع</T></Row>
        <T muted size={13}>بيشتغل على الموبايل نفسه والصوت مبيخرجش منه. بينزل مرة واحدة (حوالي ٥٥ ميجا).</T>
        {phase === 'preparing' && <Bar value={progress} />}
        {nativeAvailable() && phase !== 'ready' && (
          <Button
            kind="soft"
            icon="cloud-download-outline"
            disabled={phase === 'preparing'}
            title={phase === 'preparing' ? `بينزل… ${arNum(Math.round(progress * 100))}٪` : 'نزّله دلوقتي'}
            onPress={() => void prepare()}
          />
        )}
        {phase === 'ready' && <Row gap={6}><Icon name="checkmark-circle" size={18} color={t.primary} /><T color={t.primary}>جاهز</T></Row>}
        {error ? <T size={13} color={t.wrong}>{error}</T> : null}
      </Card>

      <Button icon="arrow-back" title="يلا نبدأ" onPress={done} />
      <T muted size={12} center>{DISCLAIMER}</T>
    </Screen>
  );
}
