import { useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Divider, Icon, ListRow, T } from '../components/ui';
import { arNum, ayahText, searchText, surahName } from '../lib/quran';
import { F, useTheme } from '../lib/theme';

export default function Search() {
  const t = useTheme();
  const [q, setQ] = useState('');
  const results = useMemo(() => searchText(q, 80), [q]);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ margin: 14, paddingHorizontal: 14, borderRadius: 16, backgroundColor: t.surface, flexDirection: 'row-reverse', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: t.line }}>
        <Icon name="search" size={19} color={t.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          autoFocus
          placeholder="اكتب كلمات من الآية…"
          placeholderTextColor={t.muted}
          style={{ flex: 1, paddingVertical: 12, fontSize: 16, textAlign: 'right', writingDirection: 'rtl', color: t.ink, fontFamily: F.regular }}
        />
      </View>
      <FlatList
        data={results}
        keyExtractor={(r) => `${r.s}:${r.a}`}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={Divider}
        ListEmptyComponent={q.trim().length >= 2 ? <T muted center style={{ padding: 30 }}>مفيش نتايج</T> : undefined}
        renderItem={({ item }) => (
          <ListRow
            onPress={() => router.push({ pathname: '/mushaf', params: { page: String(item.page) } })}
            title={<T muted size={12}>{surahName(item.s)} · آية {arNum(item.a)} · صفحة {arNum(item.page)}</T>}
            sub={
              <Text numberOfLines={2} style={{ fontFamily: F.quran, fontSize: 20, lineHeight: 40, textAlign: 'right', writingDirection: 'rtl', color: t.ink }}>
                {ayahText(item.s, item.a)}
              </Text>
            }
          />
        )}
      />
    </View>
  );
}
