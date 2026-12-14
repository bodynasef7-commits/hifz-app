import { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AyahFlow } from '../../components/AyahFlow';
import { Button, Card, Row, Screen, Stat, T } from '../../components/ui';
import { getSession, sessionMarks } from '../../lib/db';
import { arNum, ayahRange, pageOf, surahName } from '../../lib/quran';
import { C, DISCLAIMER } from '../../lib/theme';

export default function Summary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useMemo(() => getSession(Number(id)), [id]);
  const marks = useMemo(() => sessionMarks(Number(id)), [id]);
  if (!s) return <Screen><T center muted>الجلسة دي مش موجودة.</T></Screen>;
  const statuses = Object.fromEntries(marks.map((m) => [`${m.s}:${m.a}:${m.w}`, m.status]));
  const ayahs = ayahRange([s.from_s, s.from_a], [s.to_s, s.to_a]);
  const score = s.words ? Math.round((s.correct / s.words) * 100) : 0;
  const mins = Math.max(1, Math.round(s.duration_ms / 60000));

  return (
    <Screen>
      <Card style={{ alignItems: 'center' }}>
        <T size={44} bold center style={{ color: score >= 90 ? C.primary : score >= 70 ? C.gold : C.wrong }}>{arNum(score)}٪</T>
        <T muted center>{surahName(s.from_s)} {arNum(s.from_a)} ← {surahName(s.to_s)} {arNum(s.to_a)} · {arNum(mins)} دقيقة</T>
        <Row style={{ marginTop: 8 }}>
          <Stat label="صح" value={arNum(s.correct)} />
          <Stat label="غلط" value={arNum(s.mistakes)} />
          <Stat label="فاتت" value={arNum(s.missed)} />
        </Row>
      </Card>
      <Card>
        <Row gap={12}>
          <T size={12} style={{ color: C.wrong }}>■ غلط</T>
          <T size={12} style={{ color: C.missed }}>■ فاتت</T>
          <T size={12} style={{ color: C.harakah }}>■ تشكيل</T>
        </Row>
        <AyahFlow ayahs={ayahs} statuses={statuses} size={22} />
      </Card>
      <Button title="سمّع تاني" onPress={() => router.replace({ pathname: '/mushaf', params: { page: String(pageOf(s.from_s, s.from_a)) } })} />
      <Button kind="soft" title="الرئيسية" onPress={() => router.dismissAll()} />
      <T muted size={11} center>{DISCLAIMER}</T>
    </Screen>
  );
}
