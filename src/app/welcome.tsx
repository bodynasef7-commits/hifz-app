import { View } from 'react-native';
import { router } from 'expo-router';
import { Bar, Button, Card, Screen, T } from '../components/ui';
import { useSettings } from '../lib/settings';
import { nativeAvailable, prepare, useRecite } from '../lib/recite';
import { arNum } from '../lib/quran';
import { C, DISCLAIMER } from '../lib/theme';

export default function Welcome() {
  const set = useSettings((s) => s.set);
  const phase = useRecite((r) => r.phase);
  const progress = useRecite((r) => r.progress);
  const error = useRecite((r) => r.error);
  const done = () => {
    set({ onboarded: true });
    router.replace('/');
  };

  return (
    <Screen style={{ flexGrow: 1, justifyContent: 'center', paddingTop: 60 }}>
      <T size={34} bold center style={{ color: C.primary }}>تسميع</T>
      <T center muted>سمّع القرآن، والتطبيق يتابعك كلمة بكلمة ويعرّفك فين غلطت.</T>
      <Card>
        <T bold>إزاي بيشتغل</T>
        <T size={14}>١. افتح الصفحة اللي عايز تسمّعها ودوس على الميكروفون.</T>
        <T size={14}>٢. الآيات بتختفي، وكل كلمة بتظهر لما تقولها صح.</T>
        <T size={14}>٣. الغلط بيظهر بالأحمر، والكلمة اللي فاتتك بالبرتقالي.</T>
        <T size={14}>٤. بعد كل جلسة هتلاقي النتيجة، وأخطاءك بتتجمع في "أخطائي".</T>
      </Card>
      <Card>
        <T bold>نموذج التسميع</T>
        <T muted size={13}>بيشتغل على الموبايل نفسه، والصوت مبيخرجش منه. محتاج ينزل مرة واحدة (حوالي ٥٥ ميجا).</T>
        {phase === 'preparing' && <Bar value={progress} />}
        {nativeAvailable() && phase !== 'ready' && (
          <Button
            kind="soft"
            disabled={phase === 'preparing'}
            title={phase === 'preparing' ? `بينزل… ${arNum(Math.round(progress * 100))}٪` : 'نزّله دلوقتي'}
            onPress={() => void prepare()}
          />
        )}
        {phase === 'ready' && <T style={{ color: C.primary }}>جاهز ✓</T>}
        {error ? <T size={13} style={{ color: C.wrong }}>{error}</T> : null}
      </Card>
      <T muted size={12} center>{DISCLAIMER}</T>
      <View style={{ height: 8 }} />
      <Button title="يلا نبدأ" onPress={done} />
    </Screen>
  );
}
