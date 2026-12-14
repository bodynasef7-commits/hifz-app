import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { T } from '../components/ui';
import { mistakeWords } from '../lib/db';
import { arNum, ayahText, pageOf, surahName } from '../lib/quran';
import { C, F } from '../lib/theme';

export default function Mistakes() {
  const [rows, setRows] = useState<ReturnType<typeof mistakeWords>>([]);
  useFocusEffect(useCallback(() => setRows(mistakeWords()), []));
  return (
    <FlatList
      style={{ backgroundColor: C.bg }}
      data={rows}
      keyExtractor={(r) => `${r.s}:${r.a}:${r.w}`}
      ListEmptyComponent={<T muted center style={{ padding: 24 }}>مفيش أخطاء متسجلة لسه. سمّع وهنجمعلك الكلمات اللي بتغلط فيها هنا.</T>}
      renderItem={({ item }) => {
        const words = ayahText(item.s, item.a).split(' ');
        return (
          <Pressable
            onPress={() => router.push({ pathname: '/mushaf', params: { page: String(pageOf(item.s, item.a)) } })}
            style={{ padding: 14, borderBottomWidth: 0.5, borderBottomColor: C.line, gap: 4 }}
          >
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between' }}>
              <T muted size={12}>{surahName(item.s)} · آية {arNum(item.a)}</T>
              <T size={12} style={{ color: C.wrong }}>{arNum(item.n)} مرة</T>
            </View>
            <Text style={{ fontFamily: F.quran, fontSize: 20, lineHeight: 40, textAlign: 'right', writingDirection: 'rtl', color: C.ink }}>
              {words.map((w, i) => (
                <Text key={i} style={i + 1 === item.w ? { color: C.wrong, backgroundColor: C.wrongSoft } : undefined}>
                  {w}{i < words.length - 1 ? ' ' : ''}
                </Text>
              ))}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}
