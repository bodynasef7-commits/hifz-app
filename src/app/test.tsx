import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { AyahFlow } from '../components/AyahFlow';
import { MicButton } from '../components/MicButton';
import { Button, Card, Chip, Row, Screen, T } from '../components/ui';
import { SURAHS, arNum, ayahRange, nextAyah, surahName } from '../lib/quran';
import { memorizedList } from '../lib/db';
import { start, stop, cancel, useRecite } from '../lib/recite';
import { C, DISCLAIMER } from '../lib/theme';

type Pool = 'memorized' | 'surah';

export default function Test() {
  const [pool, setPool] = useState<Pool>('memorized');
  const [surah, setSurah] = useState(1);
  const [count, setCount] = useState(3);
  const [q, setQ] = useState<{ prompt: [number, number]; from: [number, number]; to: [number, number] } | null>(null);
  const phase = useRecite((s) => s.phase);
  const statuses = useRecite((s) => s.statuses);
  const current = useRecite((s) => s.current);
  const lastSessionId = useRecite((s) => s.lastSessionId);
  const memorized = useMemo(() => memorizedList().map((r) => [r.s, r.a] as [number, number]), []);
  const shown = useRef<number | null>(null);

  useEffect(() => () => void cancel(), []);
  useEffect(() => {
    if (q && lastSessionId && shown.current !== lastSessionId && phase === 'ready') {
      shown.current = lastSessionId;
      router.push(`/summary/${lastSessionId}`);
    }
  }, [lastSessionId, phase]);

  const pick = () => {
    const list = pool === 'memorized' ? memorized : ayahRange([surah, 1], [surah, SURAHS[surah - 1].ayahs]);
    if (!list.length) {
      Alert.alert('اختبار', 'معلّمتش آيات محفوظة لسه. علّمها من الفهرس (ضغطة مطوّلة على السورة) أو اختار سورة.');
      return;
    }
    const prompt = list[Math.floor(Math.random() * list.length)];
    const from = nextAyah(prompt[0], prompt[1]) ?? prompt;
    let to = from;
    for (let i = 1; i < count; i++) {
      const n = nextAyah(to[0], to[1]);
      if (!n || n[0] !== from[0]) break;
      to = n;
    }
    setQ({ prompt, from, to });
  };

  const listening = phase === 'listening' || phase === 'finishing';
  return (
    <Screen>
      <Card>
        <T bold>تختبر من فين؟</T>
        <Row>
          <Chip title={`محفوظي (${arNum(memorized.length)})`} active={pool === 'memorized'} onPress={() => setPool('memorized')} />
          <Chip title="سورة" active={pool === 'surah'} onPress={() => setPool('surah')} />
        </Row>
        {pool === 'surah' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, flexDirection: 'row-reverse' }}>
            {SURAHS.map((s) => (
              <Chip key={s.n} title={s.name} active={surah === s.n} onPress={() => setSurah(s.n)} />
            ))}
          </ScrollView>
        )}
        <T bold>كام آية تسمّع؟</T>
        <Row>
          {[1, 3, 5, 10].map((n) => <Chip key={n} title={arNum(n)} active={count === n} onPress={() => setCount(n)} />)}
        </Row>
        <Button title={q ? 'سؤال تاني' : 'هات سؤال'} onPress={pick} disabled={listening} />
      </Card>

      {q && (
        <Card>
          <T muted size={13}>سورة {surahName(q.prompt[0])} · آية {arNum(q.prompt[1])}</T>
          <T size={13} bold style={{ color: C.primary }}>كمّل بعد الآية دي:</T>
          <AyahFlow ayahs={[q.prompt]} statuses={{}} size={22} />
          <View style={{ height: 1, backgroundColor: C.line, marginVertical: 4 }} />
          <AyahFlow ayahs={ayahRange(q.from, q.to)} statuses={statuses} hide current={current} size={22} />
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <MicButton onStart={() => void start(q.from, { kind: 'test', to: q.to })} onStop={() => void stop()} />
          </View>
          <T muted size={12} center>
            {listening ? 'سمّع من حفظك…' : `هتسمّع ${arNum(ayahRange(q.from, q.to).length)} آية من ${surahName(q.from[0])}`}
          </T>
        </Card>
      )}
      {!q && memorized.length === 0 && pool === 'memorized' ? (
        <T muted size={13} center>علّم السور اللي حافظها من الفهرس، أو اختار "سورة".</T>
      ) : null}
      <T muted size={11} center>{DISCLAIMER}</T>
    </Screen>
  );
}
