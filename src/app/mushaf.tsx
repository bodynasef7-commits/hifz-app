import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, FlatList, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MushafPage } from '../components/MushafPage';
import { MicButton } from '../components/MicButton';
import { Button, Icon, Row, T } from '../components/ui';
import { PAGE_COUNT, arNum, ayahText, ayahsOnPage, juzOfPage, pageOf, surahName, type Word } from '../lib/quran';
import { useSettings } from '../lib/settings';
import { cancel, start, stop, useRecite } from '../lib/recite';
import { isBookmarked, setMemorized, toggleBookmark, wordHeat } from '../lib/db';
import { DISCLAIMER, F, useTheme } from '../lib/theme';

const PAGES = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
const BAR_TOP = 56;
const BAR_BOTTOM = 112;

export default function Mushaf() {
  const t = useTheme();
  const params = useLocalSearchParams<{ page?: string }>();
  const startPage = Math.min(PAGE_COUNT, Math.max(1, Number(params.page) || 1));
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const [page, setPage] = useState(startPage);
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
  }, [page, settings.showHeat, listening, heatTick]);

  const view = useMemo(
    () => ({ statuses: listening ? statuses : {}, current: listening ? current : null, hide: hide || (listening && settings.hideWhileReciting), heat }),
    [statuses, current, hide, listening, settings.hideWhileReciting, heat],
  );

  // opened again with another page (a link, or the index) while already showing: go there
  useEffect(() => {
    if (startPage === page) return;
    setPage(startPage);
    listRef.current?.scrollToIndex({ index: startPage - 1, animated: false });
  }, [startPage]);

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

  const shown = useRef<number | null>(null);
  useEffect(() => {
    if (lastSessionId && shown.current !== lastSessionId && phase === 'ready') {
      shown.current = lastSessionId;
      setHeatTick((x) => x + 1);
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
  const pageH = height - insets.top - insets.bottom - BAR_TOP - BAR_BOTTOM;

  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      <View style={[st.top, { paddingTop: insets.top, height: insets.top + BAR_TOP, backgroundColor: t.page, borderBottomColor: t.line }]}>
        <Row style={{ justifyContent: 'space-between', flex: 1 }}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={st.iconBtn}>
            <Icon name="chevron-forward" size={24} color={t.ink2} />
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <T weight="bold" size={16}>سورة {surahName(firstAyah[0])}</T>
            <T muted size={11}>الجزء {arNum(juzOfPage(page))}</T>
          </View>
          <Pressable onPress={() => setMarked(toggleBookmark(page))} hitSlop={12} style={st.iconBtn}>
            <Icon name={marked ? 'bookmark' : 'bookmark-outline'} size={22} color={marked ? t.gold : t.ink2} />
          </Pressable>
        </Row>
      </View>

      <FlatList
        ref={listRef}
        data={PAGES}
        horizontal
        inverted
        pagingEnabled
        scrollEnabled={!listening}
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
          <View style={{ width, height: pageH, justifyContent: 'center' }}>
            <MushafPage page={item} view={view} width={width} height={pageH} onWord={listening ? undefined : setSheet} />
            <Text style={[st.pageNo, { color: t.muted, fontFamily: F.medium }]}>{arNum(item)}</Text>
          </View>
        )}
      />

      <View style={[st.bottom, { paddingBottom: insets.bottom, height: insets.bottom + BAR_BOTTOM, backgroundColor: t.page, borderTopColor: t.line }]}>
        {error && !listening ? <T size={12} center color={t.wrong} numberOfLines={2} style={{ paddingHorizontal: 20 }}>{error}</T> : null}
        <Row style={{ justifyContent: 'space-around', flex: 1 }}>
          <SideButton icon={hide ? 'eye' : 'eye-off-outline'} label={hide ? 'إظهار' : 'إخفاء'} onPress={() => setHide((h) => !h)} active={hide} />
          <MicButton onStart={() => void begin()} onStop={() => void stop()} size={64} />
          <SideButton icon="list" label="الفهرس" onPress={() => router.push('/surahs')} />
        </Row>
      </View>

      {listening ? <ListeningHint finishing={phase === 'finishing'} top={insets.top + BAR_TOP + 8} /> : null}

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <Pressable style={st.backdrop} onPress={() => setSheet(null)} />
        {sheet && (
          <View style={[st.sheet, { paddingBottom: insets.bottom + 18, backgroundColor: t.surface }]}>
            <View style={[st.grab, { backgroundColor: t.line }]} />
            <T muted size={13}>سورة {surahName(sheet[0])} · آية {arNum(sheet[1])}</T>
            <Text style={{ fontFamily: F.quran, fontSize: 24, lineHeight: 48, textAlign: 'right', writingDirection: 'rtl', color: t.ink }}>
              {ayahText(sheet[0], sheet[1])}
            </Text>
            <Button icon="mic" title="سمّع من الآية دي" onPress={() => { const w = sheet; setSheet(null); void begin([w[0], w[1]]); }} />
            <Row>
              <Button kind="soft" icon="checkmark-circle-outline" style={{ flex: 1 }} title="محفوظة" onPress={() => { setMemorized([[sheet[0], sheet[1]]], true); setSheet(null); }} />
              <Button kind="ghost" icon="close-circle-outline" style={{ flex: 1 }} title="مش محفوظة" onPress={() => { setMemorized([[sheet[0], sheet[1]]], false); setSheet(null); }} />
            </Row>
            <T muted size={11} center>{DISCLAIMER}</T>
          </View>
        )}
      </Modal>
    </View>
  );
}

function SideButton({ icon, label, onPress, active }: { icon: Parameters<typeof Icon>[0]['name']; label: string; onPress: () => void; active?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ width: 70, alignItems: 'center', gap: 2 }}>
      <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? t.primarySoft : t.surface2 }}>
        <Icon name={icon} size={21} color={active ? t.primary : t.ink2} />
      </View>
      <T size={11} muted center>{label}</T>
    </Pressable>
  );
}

function ListeningHint({ finishing, top }: { finishing: boolean; top: number }) {
  const t = useTheme();
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [fade]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top, alignSelf: 'center', opacity: fade }}>
      <View style={{ backgroundColor: t.surface, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14, flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: t.line }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: finishing ? t.gold : t.wrong }} />
        <T size={12} weight="medium">{finishing ? 'بنجهّز النتيجة…' : 'بسمعك… الكلمات هتظهر وانت بتقرا'}</T>
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  top: { paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth, justifyContent: 'flex-end' },
  bottom: { paddingTop: 6, paddingHorizontal: 12, borderTopWidth: StyleSheet.hairlineWidth },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  pageNo: { position: 'absolute', bottom: 2, alignSelf: 'center', fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { padding: 18, gap: 12, borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  grab: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 4 },
});
