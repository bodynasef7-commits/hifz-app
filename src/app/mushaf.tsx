import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MushafPage } from '../components/MushafPage';
import { MicButton } from '../components/MicButton';
import { Button, Row, T } from '../components/ui';
import { PAGE_COUNT, arNum, ayahText, ayahsOnPage, juzOfPage, pageOf, surahName, type Word } from '../lib/quran';
import { useSettings } from '../lib/settings';
import { cancel, start, stop, useRecite } from '../lib/recite';
import { isBookmarked, setMemorized, toggleBookmark, wordHeat } from '../lib/db';
import { C, DISCLAIMER } from '../lib/theme';

const PAGES = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);

export default function Mushaf() {
  const params = useLocalSearchParams<{ page?: string }>();
  const startPage = Math.min(PAGE_COUNT, Math.max(1, Number(params.page) || 1));
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const [page, setPage] = useState(startPage);
  const [chrome, setChrome] = useState(true);
  const [hide, setHide] = useState(false);
  const [sheet, setSheet] = useState<Word | null>(null);
  const [marked, setMarked] = useState(isBookmarked(startPage));
  const listRef = useRef<FlatList<number>>(null);

  const phase = useRecite((s) => s.phase);
  const statuses = useRecite((s) => s.statuses);
  const current = useRecite((s) => s.current);
  const error = useRecite((s) => s.error);
  const lastSessionId = useRecite((s) => s.lastSessionId);
  const listening = phase === 'listening' || phase === 'finishing';
  const [heatTick, setHeatTick] = useState(0);

  const heat = useMemo(() => {
    if (!settings.showHeat || listening) return undefined;
    const pages = [page - 1, page, page + 1].filter((p) => p >= 1 && p <= PAGE_COUNT);
    return wordHeat(pages.flatMap(ayahsOnPage));
    // heatTick refreshes after a session is saved
  }, [page, settings.showHeat, listening, heatTick]);

  const view = useMemo(
    () => ({ statuses: listening || Object.keys(statuses).length ? statuses : {}, current, hide: hide || (listening && settings.hideWhileReciting), heat }),
    [statuses, current, hide, listening, settings.hideWhileReciting, heat],
  );

  // remember where we are
  useEffect(() => {
    settings.set({ lastPage: page });
    setMarked(isBookmarked(page));
  }, [page]);

  // follow the reciter onto the next page
  useEffect(() => {
    if (!listening || !current) return;
    const [s, a] = current.split(':').map(Number);
    const p = pageOf(s, a);
    if (p !== page) listRef.current?.scrollToIndex({ index: p - 1, animated: true });
  }, [current, listening]);

  // a finished session opens its summary
  const shown = useRef<number | null>(null);
  useEffect(() => {
    if (lastSessionId && shown.current !== lastSessionId && phase === 'ready') {
      shown.current = lastSessionId;
      setHeatTick((t) => t + 1);
      router.push(`/summary/${lastSessionId}`);
    }
  }, [lastSessionId, phase]);

  useEffect(() => () => void cancel(), []);

  const onViewable = useRef(({ viewableItems }: { viewableItems: { item: number }[] }) => {
    const v = viewableItems[0];
    if (v?.item) setPage(v.item);
  }).current;

  const begin = useCallback(
    async (from?: [number, number]) => {
      const first = from ?? ayahsOnPage(page)[0];
      if (!first) return;
      const ok = await start(first);
      if (!ok && useRecite.getState().error) Alert.alert('التسميع', useRecite.getState().error ?? '');
    },
    [page],
  );

  const firstAyah = ayahsOnPage(page)[0] ?? [1, 1];

  return (
    <View style={{ flex: 1, backgroundColor: C.page }}>
      {chrome && (
        <View style={[st.top, { paddingTop: insets.top + 4 }]}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Pressable onPress={() => router.back()} hitSlop={12}><Text style={st.icon}>→</Text></Pressable>
            <View style={{ alignItems: 'center' }}>
              <T bold>سورة {surahName(firstAyah[0])}</T>
              <T muted size={12}>صفحة {arNum(page)} · الجزء {arNum(juzOfPage(page))}</T>
            </View>
            <Pressable onPress={() => setMarked(toggleBookmark(page))} hitSlop={12}>
              <Text style={[st.icon, { color: marked ? C.gold : C.muted }]}>{marked ? '★' : '☆'}</Text>
            </Pressable>
          </Row>
        </View>
      )}

      <FlatList
        ref={listRef}
        data={PAGES}
        horizontal
        inverted
        pagingEnabled
        initialScrollIndex={startPage - 1}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={(p) => String(p)}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        renderItem={({ item }) => (
          <Pressable onPress={() => setChrome((c) => !c)} style={{ width, flex: 1, justifyContent: 'center' }}>
            <MushafPage page={item} view={view} onWord={listening ? undefined : setSheet} />
          </Pressable>
        )}
      />

      {(chrome || listening) && (
        <View style={[st.bottom, { paddingBottom: insets.bottom + 8 }]}>
          {error && !listening ? <T size={13} center style={{ color: C.wrong }}>{error}</T> : null}
          <Row style={{ justifyContent: 'space-around' }}>
            <Pressable onPress={() => setHide((h) => !h)} style={st.side}>
              <Text style={st.icon}>{hide ? '◉' : '◎'}</Text>
              <T size={11} muted center>{hide ? 'إظهار' : 'إخفاء'}</T>
            </Pressable>
            <MicButton onStart={() => void begin()} onStop={() => void stop()} />
            <Pressable onPress={() => router.push('/surahs')} style={st.side}>
              <Text style={st.icon}>☰</Text>
              <T size={11} muted center>الفهرس</T>
            </Pressable>
          </Row>
          {listening ? <T size={12} muted center>{phase === 'finishing' ? 'بنجهّز النتيجة…' : 'سمّع، والكلمات هتظهر وانت بتقرا'}</T> : null}
        </View>
      )}

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <Pressable style={st.backdrop} onPress={() => setSheet(null)} />
        {sheet && (
          <View style={[st.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <T muted size={13}>سورة {surahName(sheet[0])} · آية {arNum(sheet[1])}</T>
            <Text style={st.ayah}>{ayahText(sheet[0], sheet[1])}</Text>
            <Button title="سمّع من الآية دي" onPress={() => { const w = sheet; setSheet(null); void begin([w[0], w[1]]); }} />
            <Row>
              <Button kind="soft" style={{ flex: 1 }} title="علّمها محفوظة" onPress={() => { setMemorized([[sheet[0], sheet[1]]], true); setSheet(null); }} />
              <Button kind="soft" style={{ flex: 1 }} title="شيل علامة الحفظ" onPress={() => { setMemorized([[sheet[0], sheet[1]]], false); setSheet(null); }} />
            </Row>
            <T muted size={11} center>{DISCLAIMER}</T>
          </View>
        )}
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  top: { backgroundColor: C.bg, paddingHorizontal: 16, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  bottom: { backgroundColor: C.bg, paddingTop: 10, paddingHorizontal: 16, gap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  side: { width: 64, alignItems: 'center' },
  icon: { fontSize: 24, color: C.primary, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  sheet: { backgroundColor: C.bg, padding: 16, gap: 12, borderTopLeftRadius: 18, borderTopRightRadius: 18 },
  ayah: { fontFamily: 'AmiriQuran', fontSize: 24, lineHeight: 46, textAlign: 'right', writingDirection: 'rtl', color: C.ink },
});
