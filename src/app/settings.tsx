import { Linking, Switch } from 'react-native';
import { Bar, Button, Card, Chip, Row, Screen, T } from '../components/ui';
import { useSettings } from '../lib/settings';
import { nativeAvailable, prepare, useRecite } from '../lib/recite';
import { arNum } from '../lib/quran';
import { C, DISCLAIMER } from '../lib/theme';

function Toggle({ title, value, onChange }: { title: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Row style={{ flex: 1 }}>
        <T bold size={15}>{title}</T>
      </Row>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.primary }} />
    </Row>
  );
}

export default function Settings() {
  const s = useSettings();
  const phase = useRecite((r) => r.phase);
  const progress = useRecite((r) => r.progress);
  const model = useRecite((r) => r.model);
  const error = useRecite((r) => r.error);

  return (
    <Screen>
      <Card>
        <T bold>التسميع</T>
        <Toggle title="اخفي الآيات وأنا بسمّع" value={s.hideWhileReciting} onChange={(v) => s.set({ hideWhileReciting: v })} />
        <Toggle title="لوّن الكلمات حسب أخطائي السابقة" value={s.showHeat} onChange={(v) => s.set({ showHeat: v })} />
        <Toggle title="نبّهني على أخطاء التشكيل (تجريبي)" value={s.harakat} onChange={(v) => s.set({ harakat: v })} />
        <T muted size={12}>أخطاء التشكيل لسه مش متضبطة كويس، فممكن تطلع أخطاء مش موجودة.</T>
        <T bold size={15}>وقّف لوحده بعد سكوت</T>
        <Row>
          {[0, 3000, 5000, 10000].map((ms) => (
            <Chip key={ms} title={ms ? `${arNum(ms / 1000)} ثواني` : 'لأ'} active={s.endOnSilenceMs === ms} onPress={() => s.set({ endOnSilenceMs: ms })} />
          ))}
        </Row>
      </Card>

      <Card>
        <T bold>الهدف اليومي</T>
        <Row>
          {[100, 300, 600, 1000].map((n) => (
            <Chip key={n} title={`${arNum(n)} كلمة`} active={s.dailyGoalWords === n} onPress={() => s.set({ dailyGoalWords: n })} />
          ))}
        </Row>
      </Card>

      <Card>
        <T bold>نموذج التسميع</T>
        {!nativeAvailable() ? (
          <T muted size={13}>النموذج مش موجود في النسخة دي (Expo Go أو متصفح). نزّل الـ IPA أو الـ APK.</T>
        ) : model ? (
          <T size={13} style={{ color: C.primary }}>جاهز ✓ · الإصدار {model.version} · {model.backend}</T>
        ) : (
          <>
            <T muted size={13}>بينزل مرة واحدة (حوالي ٥٥ ميجا) وبعدها يشتغل من غير نت.</T>
            {phase === 'preparing' && <Bar value={progress} />}
            <Button title={phase === 'preparing' ? `بينزل… ${arNum(Math.round(progress * 100))}٪` : 'نزّل النموذج'} disabled={phase === 'preparing'} onPress={() => void prepare()} />
          </>
        )}
        {error ? <T size={13} style={{ color: C.wrong }}>{error}</T> : null}
      </Card>

      <Card>
        <T bold>عن التطبيق</T>
        <T size={13}>{DISCLAIMER}</T>
        <T muted size={12}>التسميع بيستخدم TajweedFormer من Quran Lab. نص المصحف برواية حفص، والخط Amiri Quran (رخصة OFL).</T>
        <Button kind="soft" title="Quran Lab" onPress={() => void Linking.openURL('https://quranlab.ai')} />
      </Card>
    </Screen>
  );
}
