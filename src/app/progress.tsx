import { useCallback, useState } from 'react';
import { Pressable } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Bar, Card, Row, Screen, Stat, T } from '../components/ui';
import { listSessions, memorizedCountBySurah, streak, type SessionRow } from '../lib/db';
import { SURAHS, arNum, surahName } from '../lib/quran';
import { C } from '../lib/theme';

const TOTAL_AYAHS = 6236;

function when(t: number) {
  const d = new Date(t);
  return `${arNum(d.getDate())}/${arNum(d.getMonth() + 1)} · ${arNum(d.getHours())}:${String(d.getMinutes()).padStart(2, "0").replace(/\d/g, (x) => "٠١٢٣٤٥٦٧٨٩"[+x])}`;
}

export default function Progress() {
  const [data, setData] = useState({ sessions: [] as SessionRow[], mem: [] as { s: number; n: number }[], streak: 0 });
  useFocusEffect(useCallback(() => setData({ sessions: listSessions(100), mem: memorizedCountBySurah(), streak: streak() }), []));
  const memTotal = data.mem.reduce((a, r) => a + r.n, 0);
  const words = data.sessions.reduce((a, s) => a + s.words, 0);
  const correct = data.sessions.reduce((a, s) => a + s.correct, 0);

  return (
    <Screen>
      <Card>
        <Row>
          <Stat label="أيام متتالية" value={arNum(data.streak)} />
          <Stat label="جلسة" value={arNum(data.sessions.length)} />
          <Stat label="دقة" value={words ? `${arNum(Math.round((correct / words) * 100))}٪` : '—'} />
        </Row>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T bold>المحفوظ</T>
          <T muted size={13}>{arNum(memTotal)} من {arNum(TOTAL_AYAHS)} آية</T>
        </Row>
        <Bar value={memTotal / TOTAL_AYAHS} />
        {data.mem.map((r) => (
          <Row key={r.s} style={{ justifyContent: 'space-between' }}>
            <T size={14}>{surahName(r.s)}</T>
            <T muted size={12}>{arNum(r.n)}/{arNum(SURAHS[r.s - 1].ayahs)}</T>
          </Row>
        ))}
        {!data.mem.length && <T muted size={13}>علّم اللي حافظه من الفهرس بضغطة مطوّلة على السورة.</T>}
      </Card>

      <T bold>الجلسات</T>
      {data.sessions.map((s) => (
        <Pressable key={s.id} onPress={() => router.push(`/summary/${s.id}`)}>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <T bold size={15}>{s.kind === 'test' ? 'اختبار' : 'تسميع'} · {surahName(s.from_s)} {arNum(s.from_a)}–{s.to_s !== s.from_s ? `${surahName(s.to_s)} ` : ''}{arNum(s.to_a)}</T>
              <T muted size={12}>{when(s.started_at)}</T>
            </Row>
            <Row>
              <T size={13} style={{ color: C.primary }}>✓ {arNum(s.correct)}</T>
              <T size={13} style={{ color: C.wrong }}>✗ {arNum(s.mistakes)}</T>
              <T size={13} style={{ color: C.missed }}>⤼ {arNum(s.missed)}</T>
            </Row>
          </Card>
        </Pressable>
      ))}
      {!data.sessions.length && <T muted center>لسه مسمّعتش. افتح المصحف ودوس على الميكروفون.</T>}
    </Screen>
  );
}
