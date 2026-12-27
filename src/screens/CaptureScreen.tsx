import { useIsFocused } from '@react-navigation/native';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { Btn } from '../components/Btn';
import { FaceCamera, FaceCameraRef } from '../components/FaceCamera';
import { Icon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { shotProblem } from '../lib/faces';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

/** One clear photo of a kid's face, for the profile and attendance by camera. */
export function CaptureScreen({ navigation }: ScreenProps<'Capture'>) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const camera = useRef<FaceCameraRef>(null);
  const [position, setPosition] = useState<'front' | 'back'>('back');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const capture = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const shot = await camera.current?.scan(true);
      const wrong = shot ? shotProblem(shot) : 'الكاميرا لسه بتفتح، جرب تاني';
      if (shot && !wrong) {
        navigation.popTo('KidForm', { shot }, { merge: true });
        return;
      }
      setProblem(wrong);
    } catch (e) {
      console.warn('Reading the face failed', e);
      setProblem('مقدرناش ناخد الصورة، جرب تاني');
    }
    setBusy(false);
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingBottom: 30 + insets.bottom },
      ]}
    >
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <BackButton bg={colors.cameraCard} onPress={navigation.goBack} />
        <Txt weight="semibold" style={styles.headerTitle}>
          صوّر المخدوم
        </Txt>
        <View style={styles.headerSpace} />
      </View>

      <View style={styles.titles}>
        <Txt weight="bold" style={styles.title} accessibilityRole="header">
          بص للكاميرا على طول
        </Txt>
        <Txt
          style={[styles.subtitle, problem ? styles.problem : null]}
          accessibilityLiveRegion="polite"
        >
          {problem ?? 'خلي الوش كله جوه الإطار'}
        </Txt>
      </View>

      <View style={styles.preview}>
        <FaceCamera ref={camera} position={position} active={focused} />
        <View style={styles.guide} pointerEvents="none" />
      </View>
      <Txt style={styles.consent}>خد موافقة الأسرة قبل ما تحفظ وش المخدوم</Txt>

      <View style={styles.controls}>
        <View style={styles.sideSpace} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="التقاط الصورة"
          onPress={capture}
          style={({ pressed }) => [styles.shutter, pressed && styles.pressed]}
        >
          <View style={styles.shutterInner}>
            {busy ? <ActivityIndicator color={colors.ink} /> : null}
          </View>
        </Pressable>
        <Btn
          variant="camera"
          height={48}
          accessibilityLabel="قلب الكاميرا"
          onPress={() => setPosition(p => (p === 'back' ? 'front' : 'back'))}
          style={styles.sideBtn}
        >
          <Icon name="flip" size={23} color={colors.white} />
        </Btn>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.camera },
  header: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 17, color: colors.white },
  headerSpace: { width: 44 },
  titles: { paddingHorizontal: 20, alignItems: 'center', gap: 6 },
  title: { fontSize: 23, color: colors.white },
  subtitle: { fontSize: 14, color: colors.cameraMuted },
  problem: { color: colors.gold },
  guide: {
    position: 'absolute',
    alignSelf: 'center',
    top: '10%',
    height: '80%',
    aspectRatio: 0.75,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: colors.gold,
  },
  consent: {
    marginTop: 10,
    fontSize: 13,
    color: colors.cameraMuted,
    textAlign: 'center',
  },
  preview: {
    flex: 1,
    maxHeight: 520,
    marginTop: 18,
    marginHorizontal: 20,
    borderRadius: 28,
    overflow: 'hidden',
  },
  controls: {
    marginTop: 'auto',
    paddingTop: 16,
    paddingHorizontal: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideSpace: { width: 76 },
  sideBtn: { width: 76, borderRadius: 15, paddingHorizontal: 0 },
  shutter: {
    width: 80,
    height: 80,
    borderRadius: 26,
    borderWidth: 5,
    borderColor: colors.white,
    padding: 5,
  },
  shutterInner: {
    flex: 1,
    borderRadius: 17,
    backgroundColor: colors.gold,
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
});
