import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, StatusBar, StyleSheet, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../components/Btn';
import { CameraHeader } from '../components/CameraHeader';
import { FaceCamera, FaceCameraRef } from '../components/FaceCamera';
import { KidPhoto } from '../components/KidPhoto';
import { KidTiles } from '../components/KidTiles';
import { LoadState } from '../components/LoadState';
import { Txt } from '../components/Txt';
import { dayLabel, todayISO } from '../lib/dates';
import { FaceTracker, fetchFaces } from '../lib/faces';
import {
  fetchKids,
  fetchPresentIds,
  firstName,
  Kid,
  setStatus as saveStatus,
} from '../lib/kids';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

type Status =
  | { kind: 'looking' | 'unknown' }
  | { kind: 'present'; kid: Kid; already: boolean }
  | { kind: 'ask'; kids: Kid[] };

const wait = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

/** Takes attendance by recognizing each kid who stands before the camera. */
export function RecognizeScreen({ navigation }: ScreenProps<'Recognize'>) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [date] = useState(todayISO);
  const load = useCallback(async () => {
    const [kids, present, faces] = await Promise.all([
      fetchKids(),
      fetchPresentIds(date),
      fetchFaces(),
    ]);
    return { kids, present, faces };
  }, [date]);
  const { data, setData, failed, reload } = useLoad(load);
  const [position, setPosition] = useState<'front' | 'back'>('back');
  const [status, setStatus] = useState<Status>({ kind: 'looking' });
  const camera = useRef<FaceCameraRef>(null);
  const tracker = useRef(new FaceTracker());
  // The scan loop reads the newest data without restarting on every change.
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const record = useCallback(
    async (kid: Kid, present: boolean) => {
      const mark = (on: boolean) =>
        setData(prev => {
          if (!prev) {
            return prev;
          }
          const next = new Set(prev.present);
          if (on) {
            next.add(kid.id);
          } else {
            next.delete(kid.id);
          }
          return { ...prev, present: next };
        });
      mark(present);
      try {
        await saveStatus(kid.id, date, present || null);
      } catch (e) {
        console.warn('Saving attendance failed', e);
        mark(!present);
        setStatus({ kind: 'looking' });
        Alert.alert('متسجلش', `${firstName(kid)}: اتأكد من النت وجرب تاني`, [
          { text: 'تمام' },
        ]);
      }
    },
    [date, setData],
  );

  // While a question is open, wait for the answer instead of scanning.
  const scanning =
    focused && !!data && data.faces.length > 0 && status.kind !== 'ask';

  useEffect(() => {
    if (!scanning) {
      return;
    }
    let stopped = false;
    const run = async () => {
      while (!stopped) {
        try {
          const result = await camera.current?.scan(false);
          const now = dataRef.current;
          if (stopped || !now) {
            return;
          }
          const match = result && tracker.current.push(result, now.faces);
          if (match?.kind === 'unknown') {
            setStatus({ kind: 'unknown' });
          } else if (match?.kind === 'similar') {
            const kids = match.kidIds.flatMap(
              id => now.kids.find(k => k.id === id) ?? [],
            );
            if (kids.length > 0) {
              setStatus({ kind: 'ask', kids });
              return;
            }
          } else if (match) {
            const kid = now.kids.find(k => k.id === match.kidId);
            const already = now.present.has(match.kidId);
            if (kid) {
              setStatus({ kind: 'present', kid, already });
              if (!already) {
                record(kid, true);
                Vibration.vibrate(80);
              }
            }
          }
          await wait(150);
        } catch {
          // The camera is still starting, or the app is in the background.
          await wait(600);
        }
      }
    };
    run();
    return () => {
      stopped = true;
    };
  }, [scanning, record]);

  const notHim = (kid: Kid, undo: boolean) => {
    tracker.current.reject([kid.id]);
    setStatus({ kind: 'looking' });
    if (undo) {
      record(kid, false);
    }
  };

  const choose = (kid: Kid, from: Kid[]) => {
    tracker.current.answer(from.map(k => k.id));
    const already = data?.present.has(kid.id) ?? false;
    setStatus({ kind: 'present', kid, already });
    if (!already) {
      record(kid, true);
    }
  };

  const recorded = data?.kids.filter(k => data.present.has(k.id)).length ?? 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <CameraHeader
        title="غياب النهارده"
        date={dayLabel(date)}
        recorded={recorded}
        total={data?.kids.length ?? 0}
        onBack={navigation.goBack}
      />

      <View style={styles.camera}>
        <FaceCamera ref={camera} position={position} active={focused} />
        <Btn
          variant="camera"
          height={48}
          accessibilityLabel="قلب الكاميرا"
          onPress={() => setPosition(p => (p === 'back' ? 'front' : 'back'))}
          style={styles.flip}
          title="قلب الكاميرا"
          fontSize={14}
        />
      </View>

      <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
        {!data ? (
          <LoadState failed={failed} onRetry={reload} />
        ) : data.faces.length === 0 ? (
          <Txt style={styles.hint}>
            لسه مفيش مخدومين متصورين. صوّرهم وإنت بتضيفهم أو من «تعديل» في صفحة
            المخدوم، أو سجل الغياب بإيدك.
          </Txt>
        ) : status.kind === 'ask' ? (
          <View style={styles.ask} accessibilityLiveRegion="polite">
            <Txt weight="bold" style={styles.name}>
              {status.kids.length === 1 ? 'هل ده هو؟' : 'ده مين فيهم؟'}
            </Txt>
            <Txt style={styles.muted}>
              {status.kids.length === 1
                ? 'مش متأكد. لو هو، دوس على صورته'
                : `${status.kids.length} شبه بعض، دوس على صورة الصح`}
            </Txt>
            <KidTiles
              kids={status.kids}
              present={data.present}
              onPress={kid => choose(kid, status.kids)}
            />
          </View>
        ) : (
          <View style={styles.result} accessibilityLiveRegion="polite">
            {status.kind === 'present' ? (
              <KidPhoto
                name={status.kid.full_name}
                uri={status.kid.photoUrl}
                letterSize={28}
                style={styles.photo}
              />
            ) : null}
            <View style={styles.resultText}>
              {status.kind === 'present' ? (
                <>
                  <Txt weight="bold" style={[styles.name, styles.present]}>
                    {firstName(status.kid)} حاضر
                  </Txt>
                  <Txt style={styles.muted}>
                    {status.already ? 'متسجل قبل كده' : 'اتسجل دلوقتي'}
                  </Txt>
                </>
              ) : (
                <>
                  <Txt weight="bold" style={styles.name}>
                    {status.kind === 'unknown' ? 'مش عارفه' : 'بدوّر على وش…'}
                  </Txt>
                  <Txt style={styles.muted}>
                    {status.kind === 'unknown'
                      ? 'خليه يبص للكاميرا، أو اختاره بإيدك'
                      : 'خلي المخدوم يبص للكاميرا'}
                  </Txt>
                </>
              )}
            </View>
            {status.kind === 'present' ? (
              <Btn
                title="مش هو"
                variant="danger"
                height={48}
                fontSize={15}
                onPress={() => notHim(status.kid, !status.already)}
              />
            ) : null}
          </View>
        )}

        {status.kind === 'ask' ? (
          <Btn
            title={status.kids.length === 1 ? 'مش هو' : 'مش حد منهم'}
            variant="danger"
            height={48}
            fontSize={15}
            onPress={() => {
              tracker.current.reject(status.kids.map(k => k.id));
              setStatus({ kind: 'looking' });
            }}
          />
        ) : null}

        <View style={styles.actions}>
          <Btn
            title="اختار بإيدي"
            variant="neutral"
            height={52}
            fontSize={15}
            weight="medium"
            style={styles.flex1}
            onPress={() => navigation.navigate('Attendance')}
          />
          <Btn
            title="إنهاء الغياب"
            height={52}
            fontSize={15}
            style={styles.flex1}
            onPress={navigation.goBack}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.camera },
  camera: { flex: 1, minHeight: 240, overflow: 'hidden' },
  flip: { position: 'absolute', top: 12, end: 12, borderRadius: 15 },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 20,
    paddingHorizontal: 20,
    gap: 14,
  },
  result: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  ask: { gap: 6 },
  photo: { width: 72, height: 72, borderRadius: 18 },
  resultText: { flex: 1, alignItems: 'flex-start' },
  name: { fontSize: 21 },
  present: { color: colors.teal },
  muted: { fontSize: 14, color: colors.muted },
  hint: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
