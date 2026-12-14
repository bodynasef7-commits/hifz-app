import { useMemo } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AyahFlow } from '../../components/AyahFlow';
import { Button, Card, Row, Screen, Stat, T } from '../../components/ui';
import { getSession, sessionMarks } from '../../lib/db';
import { arNum, ayahRange, pageOf, surahName } from '../../lib/quran';
import { DISCLAIMER, useTheme } from '../../lib/theme';

export default function Summary() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useMemo(() => getSession(Number(id)), [id]);
  const marks = useMemo(() => sessionMarks(Number(id)), [id]);
  if (!s) return <Screen><T center muted>الجلسة دي مش موجودة.</T></Screen>;
  const statuses = Object.fromEntries(marks.map((m) => [`${m.s}:${m.a}:${m.w}`, m.status]));
  const ayahs = ayahRange([s.from_s, s.from_a], [s.to_s, s.to_a]);
  const score = s.words ? Math.round((s.correct / s.words) * 100) : 0;
  const mins = Math.max(1, Math.round(s.duration_ms / 60000));
  const c = score >= 90 ? t.primary : score >= 70 ? t.gold : t.wrong;
  const msg = score >= 95 ? 'ما شاء الله، تسميع ممتاز' : score >= 80 ? 'كويس جداً، راجع الكلمات المعلّمة' : 'محتاج مراجعة، ركّز على الأحمر';

  return (
    <Screen>
      <Card style={{ alignItems: 'center', paddingVertical: 22 }}>
        <View style={{ width: 120, height: 120, borderRadius: 60, borderWidth: 8, borderColor: c, alignItems: 'center', justifyContent: 'center' }}>
          <T size={34} bold center color={c}>{arNum(score)}٪</T>
        </View>
        <T weight="semibold" center>{msg}</T>
        <T muted size={13} center>{surahName(s.from_s)} {arNum(s.from_a)} ← {surahName(s.to_s)} {arNum(s.to_a)} · {arNum(mins)} دقيقة</T>
        <Row style={{ marginTop: 6, alignSelf: 'stretch' }}>
          <Stat label="صح" value={arNum(s.correct)} color={t.primary} />
          <Stat label="غلط" value={arNum(s.mistakes)} color={t.wrong} />
          <Stat label="فاتت" value={arNum(s.missed)} color={t.missed} />
        </Row>
      </Card>
      <Card>
        <Row gap={14}>
          <Legend color={t.wrong} bg={t.wrongSoft} label="غلط" />
          <Legend color={t.missed} bg={t.missedSoft} label="فاتت" />
          <Legend color={t.harakah} bg={t.harakahSoft} label="تشكيل" />
        </Row>
        <AyahFlow ayahs={ayahs} statuses={statuses} size={22} />
      </Card>
      <Button icon="refresh" title="سمّع تاني" onPress={() => router.replace({ pathname: '/mushaf', params: { page: String(pageOf(s.from_s, s.from_a)) } })} />
      <Button kind="ghost" icon="home-outline" title="الرئيسية" onPress={() => router.dismissAll()} />
      <T muted size={11} center>{DISCLAIMER}</T>
    </Screen>
  );
}

function Legend({ color, bg, label }: { color: string; bg: string; label: string }) {
  return (
    <Row gap={5}>
      <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: bg, borderWidth: 1.5, borderColor: color }} />
      <T size={12}>{label}</T>
    </Row>
  );
}
