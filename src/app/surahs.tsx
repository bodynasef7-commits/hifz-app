import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Chip, Row, T } from '../components/ui';
import { JUZ, SURAHS, arNum, ayahRange, surahName } from '../lib/quran';
import { listBookmarks, memorizedCountBySurah, setMemorized } from '../lib/db';
import { C } from '../lib/theme';

type Tab = 'surah' | 'juz' | 'marks';
const open = (page: number) => router.push({ pathname: '/mushaf', params: { page: String(page) } });

export default function Surahs() {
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
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Row style={{ padding: 12 }}>
        <Chip title="السور" active={tab === 'surah'} onPress={() => setTab('surah')} />
        <Chip title="الأجزاء" active={tab === 'juz'} onPress={() => setTab('juz')} />
        <Chip title="العلامات" active={tab === 'marks'} onPress={() => setTab('marks')} />
      </Row>
      {tab === 'surah' && (
        <FlatList
          data={SURAHS}
          keyExtractor={(s) => String(s.n)}
          renderItem={({ item: s }) => {
            const m = mem.get(s.n) ?? 0;
            return (
              <Pressable onPress={() => open(s.page)} onLongPress={() => markSurah(s.n, s.ayahs)} style={rowStyle}>
                <Row gap={12}>
                  <T bold style={{ width: 34 }} center>{arNum(s.n)}</T>
                  <View style={{ flex: 1 }}>
                    <T bold>{s.name}</T>
                    <T muted size={12}>{s.meccan ? 'مكية' : 'مدنية'} · {arNum(s.ayahs)} آية{m ? ` · محفوظ ${arNum(m)}` : ''}</T>
                  </View>
                  <T muted size={12}>{arNum(s.page)}</T>
                </Row>
              </Pressable>
            );
          }}
          ListFooterComponent={<T muted size={12} center style={{ padding: 16 }}>اضغط مطوّل على السورة عشان تعلّمها محفوظة</T>}
        />
      )}
      {tab === 'juz' && (
        <FlatList
          data={JUZ}
          keyExtractor={(j) => String(j.n)}
          renderItem={({ item: j }) => (
            <Pressable onPress={() => open(j.page)} style={rowStyle}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T bold>الجزء {arNum(j.n)}</T>
                <T muted size={12}>{surahName(j.first[0])} {arNum(j.first[1])} · صفحة {arNum(j.page)}</T>
              </Row>
            </Pressable>
          )}
        />
      )}
      {tab === 'marks' && (
        <FlatList
          data={marks}
          keyExtractor={(b) => String(b.page)}
          ListEmptyComponent={<T muted center style={{ padding: 24 }}>مفيش علامات لسه. دوس ☆ فوق في المصحف.</T>}
          renderItem={({ item }) => (
            <Pressable onPress={() => open(item.page)} style={rowStyle}>
              <T bold>صفحة {arNum(item.page)}</T>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const rowStyle = { paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 0.5, borderBottomColor: C.line };
