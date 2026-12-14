import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { Bar, Card, Row, Screen, Stat, T } from '../components/ui';
import { useSettings } from '../lib/settings';
import { arNum, juzOfPage, surahName, PAGES } from '../lib/quran';
import { listBookmarks, memorizedList, streak, todayStats } from '../lib/db';
import { C, DISCLAIMER } from '../lib/theme';

function firstSurahOn(page: number) {
  for (const l of PAGES[page - 1] ?? []) if (l[0] === 't') return l[1][0][0];
  return 1;
}

const ACTIONS: { title: string; sub: string; href: '/surahs' | '/search' | '/test' | '/mistakes' | '/progress' | '/settings' }[] = [
  { title: 'الفهرس', sub: 'السور والأجزاء', href: '/surahs' },
  { title: 'اختبر حفظك', sub: 'آية عشوائية من محفوظك', href: '/test' },
  { title: 'أخطائي', sub: 'الكلمات اللي بتغلط فيها', href: '/mistakes' },
  { title: 'تقدمي', sub: 'الجلسات والمحفوظ', href: '/progress' },
  { title: 'البحث', sub: 'دوّر على آية', href: '/search' },
  { title: 'الإعدادات', sub: 'التسميع والنموذج', href: '/settings' },
];

export default function Home() {
  const { lastPage, dailyGoalWords, onboarded } = useSettings();
  const [stats, setStats] = useState({ today: { sessions: 0, words: 0, ms: 0 }, streak: 0, memorized: 0, bookmarks: 0 });
  useFocusEffect(
    useCallback(() => {
      setStats({ today: todayStats(), streak: streak(), memorized: memorizedList().length, bookmarks: listBookmarks().length });
    }, []),
  );
  if (!onboarded) return <Redirect href="/welcome" />;

  return (
    <Screen>
      <Card onPress={() => router.push({ pathname: '/mushaf', params: { page: String(lastPage) } })} style={{ backgroundColor: C.primary }}>
        <T size={13} style={{ color: '#E5F2EC' }}>كمّل من حيث وقفت</T>
        <T size={24} bold style={{ color: '#fff' }}>سورة {surahName(firstSurahOn(lastPage))}</T>
        <T size={14} style={{ color: '#E5F2EC' }}>صفحة {arNum(lastPage)} · الجزء {arNum(juzOfPage(lastPage))}</T>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T bold>هدف النهارده</T>
          <T muted size={13}>{arNum(stats.today.words)} من {arNum(dailyGoalWords)} كلمة</T>
        </Row>
        <Bar value={stats.today.words / Math.max(1, dailyGoalWords)} />
        <Row style={{ marginTop: 6 }}>
          <Stat label="أيام متتالية" value={arNum(stats.streak)} />
          <Stat label="جلسات النهارده" value={arNum(stats.today.sessions)} />
          <Stat label="آيات محفوظة" value={arNum(stats.memorized)} />
        </Row>
      </Card>

      <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 }}>
        {ACTIONS.map((a) => (
          <Card key={a.href} onPress={() => router.push(a.href)} style={{ width: '48%' as const, flexGrow: 1 }}>
            <T bold>{a.title}</T>
            <T muted size={13}>{a.sub}</T>
          </Card>
        ))}
      </View>

      <T muted size={12} center>{DISCLAIMER}</T>
    </Screen>
  );
}
