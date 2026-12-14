import { useCallback, useState } from 'react';
import { Alert, FlatList, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Divider, Icon, ListRow, Segmented, T } from '../components/ui';
import { JUZ, SURAHS, arNum, ayahRange, surahName } from '../lib/quran';
import { listBookmarks, memorizedCountBySurah, setMemorized } from '../lib/db';
import { useTheme } from '../lib/theme';

type Tab = 'surah' | 'juz' | 'marks';
const open = (page: number) => router.push({ pathname: '/mushaf', params: { page: String(page) } });

function Num({ n }: { n: number }) {
  const t = useTheme();
  return (
    <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] }}>
      <View style={{ transform: [{ rotate: '-45deg' }] }}>
        <T size={13} bold color={t.primary} center>{arNum(n)}</T>
      </View>
    </View>
  );
}

export default function Surahs() {
  const t = useTheme();
  const [tab, setTab] = useState<Tab>('surah');
  const [mem, setMem] = useState(new Map<number, number>());
  const [marks, setMarks] = useState<{ page: number }[]>([]);
  const reload = useCallback(() => {
    setMem(new Map(memorizedCountBySurah().map((r) => [r.s, r.n])));
    setMarks(listBookmarks());
  }, []);
  useFocusEffect(reload);

  const markSurah = (n: number, ayahs: number) =>
    Alert.alert(`سورة ${surahName(n)}`, 'تعلّم السورة كلها؟', [
      { text: 'محفوظة', onPress: () => { setMemorized(ayahRange([n, 1], [n, ayahs]), true); reload(); } },
      { text: 'مش محفوظة', onPress: () => { setMemorized(ayahRange([n, 1], [n, ayahs]), false); reload(); } },
      { text: 'إلغاء', style: 'cancel' },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ padding: 14 }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[{ value: 'surah', label: 'السور' }, { value: 'juz', label: 'الأجزاء' }, { value: 'marks', label: 'العلامات' }]}
        />
      </View>
      {tab === 'surah' && (
        <FlatList
          data={SURAHS}
          keyExtractor={(s) => String(s.n)}
          ItemSeparatorComponent={Divider}
          renderItem={({ item: s }) => {
            const m = mem.get(s.n) ?? 0;
            const full = m >= s.ayahs;
            return (
              <ListRow
                onPress={() => open(s.page)}
                onLongPress={() => markSurah(s.n, s.ayahs)}
                left={<Num n={s.n} />}
                title={s.name}
                sub={`${s.meccan ? 'مكية' : 'مدنية'} · ${arNum(s.ayahs)} آية${m && !full ? ` · محفوظ ${arNum(m)}` : ''}`}
                right={
                  <View style={{ alignItems: 'center', gap: 2 }}>
                    {full ? <Icon name="checkmark-circle" size={18} color={t.primary} /> : null}
                    <T muted size={11}>ص {arNum(s.page)}</T>
                  </View>
                }
              />
            );
          }}
          ListFooterComponent={<T muted size={12} center style={{ padding: 18 }}>اضغط مطوّل على السورة عشان تعلّمها محفوظة</T>}
        />
      )}
      {tab === 'juz' && (
        <FlatList
          data={JUZ}
          keyExtractor={(j) => String(j.n)}
          ItemSeparatorComponent={Divider}
          renderItem={({ item: j }) => (
            <ListRow
              onPress={() => open(j.page)}
              left={<Num n={j.n} />}
              title={`الجزء ${arNum(j.n)}`}
              sub={`يبدأ من ${surahName(j.first[0])} ${arNum(j.first[1])}`}
              right={<T muted size={11}>ص {arNum(j.page)}</T>}
            />
          )}
        />
      )}
      {tab === 'marks' && (
        <FlatList
          data={marks}
          keyExtractor={(b) => String(b.page)}
          ItemSeparatorComponent={Divider}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', padding: 40, gap: 10 }}>
              <Icon name="bookmark-outline" size={40} color={t.muted} />
              <T muted center>مفيش علامات لسه. دوس على علامة الحفظ فوق في المصحف.</T>
            </View>
          }
          renderItem={({ item }) => (
            <ListRow onPress={() => open(item.page)} left={<Icon name="bookmark" size={20} color={t.gold} />} title={`صفحة ${arNum(item.page)}`} />
          )}
        />
      )}
    </View>
  );
}
