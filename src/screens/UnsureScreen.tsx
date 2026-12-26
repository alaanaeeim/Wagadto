import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraScene, KidPortrait } from '../components/Art';
import { Btn } from '../components/Btn';
import { CameraHeader } from '../components/CameraHeader';
import { Txt } from '../components/Txt';
import { kid, session, today } from '../data/mock';
import { comingSoon } from '../lib/comingSoon';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function UnsureScreen({ navigation }: ScreenProps<'Unsure'>) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <CameraHeader
        title={`غياب ${kid.className}`}
        date={today}
        recorded={session.recorded - 1}
        total={session.total}
        onBack={navigation.goBack}
      />

      <View
        style={styles.camera}
        accessibilityLabel="الكاميرا لقت وش طفل ومش متأكدة هو مين"
      >
        <CameraScene state="unsure" />
      </View>

      <View style={[styles.sheet, { paddingBottom: 26 + insets.bottom }]}>
        <View style={styles.question}>
          <KidPortrait width={68} height={76} radius={16} />
          <View style={styles.gap4}>
            <Txt style={styles.muted}>مش متأكد، هل ده</Txt>
            <Txt weight="bold" style={styles.name}>
              {kid.name}؟
            </Txt>
          </View>
        </View>

        <View style={styles.row}>
          <Btn
            title="أيوه، سجل حضور"
            height={60}
            fontSize={17}
            style={styles.yes}
            onPress={() =>
              navigation.replace('Present', { name: kid.firstName })
            }
          />
          <Btn
            title="مش هو"
            variant="danger"
            height={60}
            fontSize={17}
            style={styles.no}
            onPress={navigation.goBack}
          />
        </View>
        <Btn
          title="اختار من القايمة بإيدي"
          variant="neutral"
          height={48}
          fontSize={15}
          weight="medium"
          style={styles.radius16}
          onPress={comingSoon}
        />

        <View style={styles.footer}>
          <Txt style={styles.muted}>
            آخر واحد اتسجل: <Txt weight="semibold">{session.lastRecorded}</Txt>
          </Txt>
          <Btn
            title="تراجع"
            variant="light"
            height={44}
            fontSize={14}
            style={styles.undo}
            onPress={comingSoon}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.camera },
  camera: { flex: 1, minHeight: 240 },
  sheet: {
    marginTop: -28,
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 22,
    paddingHorizontal: 20,
    gap: 16,
  },
  question: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  gap4: { gap: 4 },
  muted: { fontSize: 14, color: colors.muted },
  name: { fontSize: 23 },
  row: { flexDirection: 'row', gap: 12 },
  yes: { flex: 2, borderRadius: 18 },
  no: { flex: 1, borderRadius: 18 },
  radius16: { borderRadius: 16 },
  footer: {
    marginTop: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  undo: { paddingHorizontal: 8 },
});
