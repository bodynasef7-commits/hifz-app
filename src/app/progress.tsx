import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Bar, Card, Icon, Row, Screen, SectionTitle, Stat, T } from '../components/ui';
import { listSessions, memorizedCountBySurah, streak, type SessionRow } from '../lib/db';
import { SURAHS, arNum, surahName } from '../lib/quran';
import { useTheme } from '../lib/theme';

const TOTAL_AYAHS = 6236;
const ar = (s: string) => s.replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[+x]);

function when(ts: number) {
  const d = new Date(ts);
  return ar(`${d.getDate()}/${d.getMonth() + 1} · ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`);
}

export default function Progress() {
  const t = useTheme();
  const [data, setData] = useState({ sessions: [] as SessionRow[], mem: [] as { s: number; n: number }[], streak: 0 });
  useFocusEffect(useCallback(() => setData({ sessions: listSessions(100), mem: memorizedCountBySurah(), streak: streak() }), []));
  const memTotal = data.mem.reduce((a, r) => a + r.n, 0);
  const words = data.sessions.reduce((a, s) => a + s.words, 0);
  const correct = data.sessions.reduce((a, s) => a + s.correct, 0);

  return (
    <Screen>
      <Card>
        <Row>
          <Stat label="يوم متتالي" value={arNum(data.streak)} color={t.missed} />
          <Stat label="جلسة" value={arNum(data.sessions.length)} />
          <Stat label="الدقة" value={words ? `${arNum(Math.round((correct / words) * 100))}٪` : '—'} color={t.primary} />
        </Row>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T weight="semibold">المحفوظ</T>
          <T muted size={13}>{arNum(memTotal)} من {arNum(TOTAL_AYAHS)} آية</T>
        </Row>
        <Bar value={memTotal / TOTAL_AYAHS} height={10} />
        {data.mem.map((r) => (
          <View key={r.s} style={{ gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T size={14}>{surahName(r.s)}</T>
              <T muted size={12}>{arNum(r.n)}/{arNum(SURAHS[r.s - 1].ayahs)}</T>
            </Row>
            <Bar value={r.n / SURAHS[r.s - 1].ayahs} height={5} color={t.gold} />
          </View>
        ))}
        {!data.mem.length && <T muted size={13}>علّم اللي حافظه من الفهرس بضغطة مطوّلة على السورة.</T>}
      </Card>

      <SectionTitle>الجلسات</SectionTitle>
      {data.sessions.map((s) => {
        const score = s.words ? Math.round((s.correct / s.words) * 100) : 0;
        const c = score >= 90 ? t.primary : score >= 70 ? t.gold : t.wrong;
        return (
          <Card key={s.id} onPress={() => router.push(`/summary/${s.id}`)}>
            <Row gap={12}>
              <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <T bold size={15} color={c} center>{arNum(score)}٪</T>
              </View>
              <View style={{ flex: 1 }}>
                <T weight="semibold" size={14} numberOfLines={1}>
                  {surahName(s.from_s)} {arNum(s.from_a)} ← {s.to_s !== s.from_s ? `${surahName(s.to_s)} ` : ''}{arNum(s.to_a)}
                </T>
                <Row gap={10}>
                  <T muted size={12}>{s.kind === 'test' ? 'اختبار' : 'تسميع'} · {when(s.started_at)}</T>
                </Row>
              </View>
              <Row gap={8}>
                <Row gap={2}><Icon name="close" size={14} color={t.wrong} /><T size={12} color={t.wrong}>{arNum(s.mistakes)}</T></Row>
                <Row gap={2}><Icon name="play-skip-back" size={12} color={t.missed} /><T size={12} color={t.missed}>{arNum(s.missed)}</T></Row>
              </Row>
            </Row>
          </Card>
        );
      })}
      {!data.sessions.length && (
        <View style={{ alignItems: 'center', padding: 30, gap: 10 }}>
          <Icon name="mic-outline" size={40} color={t.muted} />
          <T muted center>لسه مسمّعتش. افتح المصحف ودوس على الميكروفون.</T>
        </View>
      )}
    </Screen>
  );
}
