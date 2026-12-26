import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraScene, KidPortrait } from '../components/Art';
import { BackButton } from '../components/BackButton';
import { Btn } from '../components/Btn';
import { Txt } from '../components/Txt';
import { kid, session, today } from '../data/mock';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';
import { SessionCount } from './parts/SessionCount';

export function UnsureScreen({ navigation }: ScreenProps<'Unsure'>) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <BackButton bg={colors.cameraCard} onPress={navigation.goBack} />
        <View style={styles.headerText}>
          <Txt
            weight="semibold"
            style={styles.headerTitle}
            accessibilityRole="header"
          >
            غياب {kid.className}
          </Txt>
          <Txt style={styles.headerDate}>{today}</Txt>
        </View>
        <SessionCount recorded={session.recorded - 1} total={session.total} />
      </View>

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
          />
        </View>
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
    gap: 12,
  },
  headerText: { alignItems: 'center', gap: 3 },
  headerTitle: { fontSize: 17, color: colors.white },
  headerDate: { fontSize: 13, color: colors.cameraMuted },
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
