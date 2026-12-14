import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Divider, Icon, ListRow, T } from '../components/ui';
import { mistakeWords } from '../lib/db';
import { arNum, ayahText, pageOf, surahName } from '../lib/quran';
import { F, useTheme } from '../lib/theme';

export default function Mistakes() {
  const t = useTheme();
  const [rows, setRows] = useState<ReturnType<typeof mistakeWords>>([]);
  useFocusEffect(useCallback(() => setRows(mistakeWords()), []));
  return (
    <FlatList
      style={{ backgroundColor: t.bg }}
      data={rows}
      keyExtractor={(r) => `${r.s}:${r.a}:${r.w}`}
      ItemSeparatorComponent={Divider}
      ListEmptyComponent={
        <View style={{ alignItems: 'center', padding: 40, gap: 10 }}>
          <Icon name="sparkles-outline" size={40} color={t.muted} />
          <T muted center>مفيش أخطاء متسجلة لسه. سمّع، وهنجمعلك هنا الكلمات اللي بتغلط فيها.</T>
        </View>
      }
      renderItem={({ item }) => {
        const words = ayahText(item.s, item.a).split(' ');
        return (
          <ListRow
            onPress={() => router.push({ pathname: '/mushaf', params: { page: String(pageOf(item.s, item.a)) } })}
            title={
              <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between' }}>
                <T muted size={12}>{surahName(item.s)} · آية {arNum(item.a)}</T>
                <View style={{ backgroundColor: t.wrongSoft, borderRadius: 999, paddingHorizontal: 8 }}>
                  <T size={11} weight="semibold" color={t.wrong}>{arNum(item.n)} مرة</T>
                </View>
              </View>
            }
            sub={
              <Text style={{ fontFamily: F.quran, fontSize: 20, lineHeight: 42, textAlign: 'right', writingDirection: 'rtl', color: t.ink }}>
                {words.map((w, i) => (
                  <Text key={i} style={i + 1 === item.w ? { color: t.wrong, backgroundColor: t.wrongSoft } : undefined}>
                    {w}{i < words.length - 1 ? ' ' : ''}
                  </Text>
                ))}
              </Text>
            }
          />
        );
      }}
    />
  );
}
