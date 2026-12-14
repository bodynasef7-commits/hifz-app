import { Linking, Switch, View } from 'react-native';
import { Bar, Button, Card, Chip, Icon, Row, Screen, Segmented, T, type IconName } from '../components/ui';
import { useSettings } from '../lib/settings';
import { nativeAvailable, prepare, useRecite } from '../lib/recite';
import { arNum } from '../lib/quran';
import { DISCLAIMER, useTheme } from '../lib/theme';

function Toggle({ icon, title, sub, value, onChange }: { icon: IconName; title: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <Row gap={12}>
      <Icon name={icon} size={20} color={t.primary} />
      <View style={{ flex: 1 }}>
        <T weight="medium" size={15}>{title}</T>
        {sub ? <T muted size={12}>{sub}</T> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: t.primary, false: t.surface2 }} thumbColor="#fff" />
    </Row>
  );
}

export default function Settings() {
  const t = useTheme();
  const s = useSettings();
  const phase = useRecite((r) => r.phase);
  const progress = useRecite((r) => r.progress);
  const model = useRecite((r) => r.model);
  const error = useRecite((r) => r.error);

  return (
    <Screen>
      <Card>
        <Row gap={8}><Icon name="contrast" size={18} color={t.primary} /><T weight="semibold">المظهر</T></Row>
        <Segmented
          value={s.theme}
          onChange={(v) => s.set({ theme: v })}
          options={[{ value: 'light', label: 'فاتح' }, { value: 'dark', label: 'داكن' }, { value: 'system', label: 'زي الموبايل' }]}
        />
      </Card>

      <Card>
        <Row gap={8}><Icon name="mic" size={18} color={t.primary} /><T weight="semibold">التسميع</T></Row>
        <Toggle icon="eye-off-outline" title="اخفي الآيات وأنا بسمّع" sub="كل كلمة تظهر لما تقولها" value={s.hideWhileReciting} onChange={(v) => s.set({ hideWhileReciting: v })} />
        <Toggle icon="color-palette-outline" title="لوّن الكلمات حسب أخطائي" sub="من آخر ١٢ جلسة" value={s.showHeat} onChange={(v) => s.set({ showHeat: v })} />
        <Toggle icon="musical-notes-outline" title="أخطاء التشكيل (تجريبي)" sub="لسه مش متضبطة، ممكن تطلع أخطاء مش موجودة" value={s.harakat} onChange={(v) => s.set({ harakat: v })} />
        <T weight="medium" size={14}>وقّف لوحده بعد سكوت</T>
        <Row>
          {[0, 3000, 5000, 10000].map((ms) => (
            <Chip key={ms} title={ms ? `${arNum(ms / 1000)} ث` : 'لأ'} active={s.endOnSilenceMs === ms} onPress={() => s.set({ endOnSilenceMs: ms })} />
          ))}
        </Row>
      </Card>

      <Card>
        <Row gap={8}><Icon name="flag" size={18} color={t.primary} /><T weight="semibold">الهدف اليومي</T></Row>
        <Row>
          {[100, 300, 600, 1000].map((n) => (
            <Chip key={n} title={`${arNum(n)} كلمة`} active={s.dailyGoalWords === n} onPress={() => s.set({ dailyGoalWords: n })} />
          ))}
        </Row>
      </Card>

      <Card>
        <Row gap={8}><Icon name="hardware-chip-outline" size={18} color={t.primary} /><T weight="semibold">نموذج التسميع</T></Row>
        {!nativeAvailable() ? (
          <T muted size={13}>النموذج مش موجود في النسخة دي.</T>
        ) : model ? (
          <Row gap={6}><Icon name="checkmark-circle" size={18} color={t.primary} /><T size={13} color={t.primary}>جاهز · الإصدار {model.version} · {model.backend}</T></Row>
        ) : (
          <>
            <T muted size={13}>بينزل مرة واحدة (حوالي ٥٥ ميجا) وبعدها يشتغل من غير نت.</T>
            {phase === 'preparing' && <Bar value={progress} />}
            <Button icon="cloud-download-outline" title={phase === 'preparing' ? `بينزل… ${arNum(Math.round(progress * 100))}٪` : 'نزّل النموذج'} disabled={phase === 'preparing'} onPress={() => void prepare()} />
          </>
        )}
        {error ? <T size={13} color={t.wrong}>{error}</T> : null}
      </Card>

      <Card>
        <Row gap={8}><Icon name="information-circle-outline" size={18} color={t.primary} /><T weight="semibold">عن التطبيق</T></Row>
        <T size={13}>{DISCLAIMER}</T>
        <T muted size={12}>التسميع بيستخدم TajweedFormer من Quran Lab. نص المصحف برواية حفص، والخطوط Amiri Quran و IBM Plex Sans Arabic (رخصة OFL).</T>
        <Button kind="ghost" icon="open-outline" title="Quran Lab" onPress={() => void Linking.openURL('https://quranlab.ai')} />
      </Card>
    </Screen>
  );
}
