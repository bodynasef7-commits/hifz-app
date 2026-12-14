import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { T } from '../components/ui';
import { arNum, ayahText, searchText, surahName } from '../lib/quran';
import { C, F } from '../lib/theme';

export default function Search() {
  const [q, setQ] = useState('');
  const results = useMemo(() => searchText(q, 80), [q]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TextInput
        value={q}
        onChangeText={setQ}
        autoFocus
        placeholder="اكتب كلمات من الآية…"
        placeholderTextColor={C.muted}
        style={{ margin: 12, padding: 12, borderRadius: 12, backgroundColor: C.page, borderWidth: 1, borderColor: C.line, fontSize: 17, textAlign: 'right', writingDirection: 'rtl', color: C.ink }}
      />
      <FlatList
        data={results}
        keyExtractor={(r) => `${r.s}:${r.a}`}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={q.trim().length >= 2 ? <T muted center style={{ padding: 24 }}>مفيش نتايج</T> : undefined}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/mushaf', params: { page: String(item.page) } })}
            style={{ paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: 0.5, borderBottomColor: C.line }}
          >
            <T muted size={12}>{surahName(item.s)} · {arNum(item.a)} · صفحة {arNum(item.page)}</T>
            <Text numberOfLines={2} style={{ fontFamily: F.quran, fontSize: 20, lineHeight: 38, textAlign: 'right', writingDirection: 'rtl', color: C.ink }}>
              {ayahText(item.s, item.a)}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}
