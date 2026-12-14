import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Redirect, router, useFocusEffect, type Href } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar, Card, Icon, IconBadge, Row, Screen, SectionTitle, T, type IconName } from '../components/ui';
import { useSettings } from '../lib/settings';
import { arNum, juzOfPage, surahName, PAGES } from '../lib/quran';
import { listBookmarks, memorizedList, streak, todayStats } from '../lib/db';
import { DISCLAIMER, useTheme } from '../lib/theme';

function firstSurahOn(page: number) {
  for (const l of PAGES[page - 1] ?? []) if (l[0] === 't') return l[1][0][0];
  return 1;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'صباح الخير';
  if (h < 18) return 'مساء النور';
  return 'مساء الخير';
}

export default function Home() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { lastPage, dailyGoalWords, onboarded } = useSettings();
  const [stats, setStats] = useState({ today: { sessions: 0, words: 0, ms: 0 }, streak: 0, memorized: 0, bookmarks: 0 });
  useFocusEffect(
    useCallback(() => {
      setStats({ today: todayStats(), streak: streak(), memorized: memorizedList().length, bookmarks: listBookmarks().length });
    }, []),
  );
  if (!onboarded) return <Redirect href="/welcome" />;

  const goal = stats.today.words / Math.max(1, dailyGoalWords);
  const tiles: { title: string; sub: string; icon: IconName; color: string; bg: string; href: Href }[] = [
    { title: 'الفهرس', sub: 'السور والأجزاء', icon: 'list', color: t.primary, bg: t.primarySoft, href: '/surahs' },
    { title: 'اختبر حفظك', sub: 'آية عشوائية', icon: 'help-circle', color: t.gold, bg: t.goldSoft, href: '/test' },
    { title: 'أخطائي', sub: 'راجع اللي بتغلط فيه', icon: 'alert-circle', color: t.wrong, bg: t.wrongSoft, href: '/mistakes' },
    { title: 'تقدمي', sub: 'الجلسات والمحفوظ', icon: 'stats-chart', color: t.missed, bg: t.missedSoft, href: '/progress' },
  ];

  return (
    <Screen style={{ paddingTop: insets.top + 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <T muted size={13}>{greeting()}</T>
          <T size={24} bold>تسميع</T>
        </View>
        <Row gap={6}>
          <Pressable onPress={() => router.push('/search')} hitSlop={8} style={{ padding: 8, borderRadius: 14, backgroundColor: t.surface }}>
            <Icon name="search" size={21} />
          </Pressable>
          <Pressable onPress={() => router.push('/settings')} hitSlop={8} style={{ padding: 8, borderRadius: 14, backgroundColor: t.surface }}>
            <Icon name="settings-outline" size={21} />
          </Pressable>
        </Row>
      </Row>

      <Pressable onPress={() => router.push({ pathname: '/mushaf', params: { page: String(lastPage) } })} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
        <LinearGradient colors={t.hero} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ borderRadius: 24, padding: 20, gap: 4, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: -30, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.07)' }} />
          <View style={{ position: 'absolute', left: 40, bottom: -50, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.05)' }} />
          <T size={13} color="rgba(255,255,255,0.8)">كمّل من حيث وقفت</T>
          <T size={26} bold color="#fff">سورة {surahName(firstSurahOn(lastPage))}</T>
          <T size={13} color="rgba(255,255,255,0.8)">صفحة {arNum(lastPage)} · الجزء {arNum(juzOfPage(lastPage))}</T>
          <Row style={{ marginTop: 12 }}>
            <View style={{ backgroundColor: '#fff', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16, flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
              <Icon name="mic" size={17} color={t.hero[0]} />
              <T size={14} weight="semibold" color={t.hero[0]}>سمّع دلوقتي</T>
            </View>
          </Row>
        </LinearGradient>
      </Pressable>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={8}>
            <Icon name="flag" size={18} color={t.primary} />
            <T weight="semibold">هدف النهارده</T>
          </Row>
          <T muted size={13}>{arNum(stats.today.words)} / {arNum(dailyGoalWords)} كلمة</T>
        </Row>
        <Bar value={goal} height={10} />
        <Row style={{ marginTop: 4 }}>
          <Row gap={6} style={{ flex: 1 }}>
            <Icon name="flame" size={18} color={t.missed} />
            <T size={13}>{arNum(stats.streak)} يوم متتالي</T>
          </Row>
          <Row gap={6} style={{ flex: 1 }}>
            <Icon name="book" size={17} color={t.gold} />
            <T size={13}>{arNum(stats.memorized)} آية محفوظة</T>
          </Row>
        </Row>
      </Card>

      <SectionTitle>اختصارات</SectionTitle>
      <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 12 }}>
        {tiles.map((a) => (
          <Card key={a.title} onPress={() => router.push(a.href)} style={{ width: '47%', flexGrow: 1, gap: 12 }}>
            <IconBadge name={a.icon} color={a.color} bg={a.bg} />
            <View>
              <T weight="semibold">{a.title}</T>
              <T muted size={12}>{a.sub}</T>
            </View>
          </Card>
        ))}
      </View>

      <T muted size={12} center style={{ marginTop: 8 }}>{DISCLAIMER}</T>
    </Screen>
  );
}
