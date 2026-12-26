import { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CaptureScene } from '../components/Art';
import { BackButton } from '../components/BackButton';
import { Btn } from '../components/Btn';
import { Icon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { comingSoon } from '../lib/comingSoon';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

// The three photos saved for face recognition.
const STEPS = [
  { label: 'قدام', title: 'بص للكاميرا على طول' },
  { label: 'يمين', title: 'لف وشك يمين شوية' },
  { label: 'شمال', title: 'لف وشك شمال شوية' },
];

export function CaptureScreen({ navigation }: ScreenProps<'Capture'>) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);

  const capture = () => {
    // Sample flow: the real camera comes later.
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      navigation.goBack();
    }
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
          إضافة مخدوم جديد
        </Txt>
        <Txt weight="semibold" style={styles.stepCount}>
          {step + 1} من {STEPS.length}
        </Txt>
      </View>

      <View style={styles.titles}>
        <Txt weight="bold" style={styles.title} accessibilityRole="header">
          {STEPS[step].title}
        </Txt>
        <Txt style={styles.subtitle}>خلي الوش كله جوه الإطار</Txt>
      </View>

      <View
        style={styles.preview}
        accessibilityLabel="معاينة الكاميرا ووش الطفل جوه الإطار"
      >
        <CaptureScene />
      </View>

      <View style={styles.steps}>
        {STEPS.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <View
              key={s.label}
              style={[
                styles.step,
                done && styles.stepDone,
                current && styles.stepCurrent,
                !done && !current && styles.stepTodo,
              ]}
            >
              {done ? (
                <Icon name="check" color={colors.white} strokeWidth={2.8} />
              ) : (
                <Txt
                  weight="bold"
                  style={[
                    styles.stepNum,
                    { color: current ? colors.gold : colors.cameraMuted },
                  ]}
                >
                  {i + 1}
                </Txt>
              )}
              <Txt
                weight="medium"
                style={[
                  styles.stepLabel,
                  {
                    color: current || done ? colors.white : colors.cameraMuted,
                  },
                ]}
              >
                {s.label}
              </Txt>
            </View>
          );
        })}
      </View>

      <View style={styles.controls}>
        <Btn
          title="إعادة"
          variant="camera"
          height={48}
          fontSize={14}
          weight="medium"
          style={styles.sideBtn}
          onPress={() => setStep(0)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="التقاط الصورة"
          onPress={capture}
          style={({ pressed }) => [styles.shutter, pressed && styles.pressed]}
        >
          <View style={styles.shutterInner} />
        </Pressable>
        <Btn
          variant="camera"
          height={48}
          accessibilityLabel="قلب الكاميرا"
          onPress={comingSoon}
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
  stepCount: {
    minWidth: 44,
    fontSize: 14,
    color: colors.gold,
    textAlign: 'center',
  },
  titles: { paddingHorizontal: 20, alignItems: 'center', gap: 6 },
  title: { fontSize: 23, color: colors.white },
  subtitle: { fontSize: 14, color: colors.cameraMuted },
  preview: {
    flex: 1,
    maxHeight: 400,
    marginTop: 18,
    marginHorizontal: 20,
    borderRadius: 28,
    overflow: 'hidden',
  },
  steps: { flexDirection: 'row', gap: 10, marginTop: 16, marginHorizontal: 20 },
  step: {
    flex: 1,
    height: 76,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  stepDone: { backgroundColor: colors.tealBright },
  stepCurrent: { borderWidth: 2, borderColor: colors.gold },
  stepTodo: { backgroundColor: colors.cameraCard },
  stepNum: { fontSize: 17 },
  stepLabel: { fontSize: 14 },
  controls: {
    marginTop: 'auto',
    paddingTop: 16,
    paddingHorizontal: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideBtn: { width: 76, borderRadius: 15, paddingHorizontal: 0 },
  shutter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 5,
    borderColor: colors.white,
    padding: 5,
  },
  shutterInner: { flex: 1, borderRadius: 30, backgroundColor: colors.gold },
  pressed: { opacity: 0.75 },
});
