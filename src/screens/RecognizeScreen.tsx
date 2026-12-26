import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraScene } from '../components/Art';
import { BackButton } from '../components/BackButton';
import { Btn } from '../components/Btn';
import { Txt } from '../components/Txt';
import { kid, session, today } from '../data/mock';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';
import { SessionCount } from './parts/SessionCount';

export function RecognizeScreen({ navigation }: ScreenProps<'Recognize'>) {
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
        <SessionCount recorded={session.recorded} total={session.total} />
      </View>

      <View
        style={styles.camera}
        accessibilityLabel="الكاميرا لقت وش طفل وحددته بإطار"
      >
        <CameraScene state="matched" />
      </View>

      <View style={[styles.sheet, { paddingBottom: 24 + insets.bottom }]}>
        <View style={styles.resultRow}>
          <View style={styles.gap2}>
            <Txt weight="bold" style={styles.result}>
              {kid.firstName} حاضر
            </Txt>
            <Txt style={styles.muted}>اتسجل لوحده دلوقتي</Txt>
          </View>
          <Btn
            title="مش هو"
            variant="danger"
            height={48}
            fontSize={15}
            style={styles.notHim}
            onPress={() => navigation.navigate('Unsure')}
          />
        </View>

        <View style={styles.verseBox}>
          <Txt weight="verse" style={styles.verse}>
            «وأعرف خاصتي، وخاصتي تعرفني»
          </Txt>
        </View>

        <View style={styles.recent}>
          <Txt style={styles.muted}>آخر اللي اتسجلوا</Txt>
          <View style={styles.chips}>
            {session.recent.map(name => (
              <View key={name} style={styles.chip}>
                <Txt weight="semibold" style={styles.chipText}>
                  {name}
                </Txt>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <Btn
            title="اختار بإيدي"
            variant="neutral"
            height={52}
            fontSize={15}
            weight="medium"
            style={styles.flex1}
            onPress={() => navigation.navigate('Unsure')}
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
    gap: 14,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  gap2: { gap: 2 },
  result: { fontSize: 27, color: colors.teal },
  muted: { fontSize: 14, color: colors.muted },
  notHim: { borderRadius: 16, paddingHorizontal: 20 },
  verseBox: {
    backgroundColor: colors.verseBg,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  verse: { fontSize: 21, lineHeight: 34, textAlign: 'center' },
  recent: { gap: 10 },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    backgroundColor: colors.mint,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  chipText: { fontSize: 14, color: colors.teal },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  flex1: { flex: 1, borderRadius: 16 },
});
