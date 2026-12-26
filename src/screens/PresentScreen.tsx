import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PresentArt } from '../components/Art';
import { Btn } from '../components/Btn';
import { Txt } from '../components/Txt';
import { session } from '../data/mock';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function PresentScreen({ navigation, route }: ScreenProps<'Present'>) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingBottom: 28 + insets.bottom },
      ]}
    >
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Txt weight="verseBold" style={styles.brand}>
          وجدته
        </Txt>
        <View style={styles.count}>
          <Txt weight="semibold" style={styles.countText}>
            حضر {session.recorded} من {session.total}
          </Txt>
        </View>
      </View>

      <View
        style={styles.art}
        accessibilityLabel="صورة المخدوم جوه قوس وعليها علامة حاضر"
      >
        <PresentArt width="100%" height="100%" />
      </View>

      <View style={styles.text}>
        <Txt weight="bold" style={styles.title} accessibilityRole="header">
          {route.params.name} حاضر
        </Txt>
        <Txt weight="verse" style={styles.verse}>
          «وأعرف خاصتي، وخاصتي تعرفني»
        </Txt>
        <Txt style={styles.ref}>يوحنا 10: 14</Txt>
      </View>

      <View style={styles.actions}>
        <Btn
          title="اللي بعده"
          variant="light"
          height={56}
          fontSize={17}
          style={styles.next}
          onPress={navigation.goBack}
        />
        <Btn
          title="تراجع"
          variant="ghostOnTeal"
          height={56}
          weight="medium"
          style={styles.undo}
          onPress={navigation.goBack}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.teal },
  header: {
    paddingTop: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { fontSize: 30, lineHeight: 44, color: colors.gold },
  count: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.tealDark,
    justifyContent: 'center',
  },
  countText: { fontSize: 14, color: colors.white },
  art: { flex: 1, maxHeight: 430, minHeight: 240 },
  text: { paddingTop: 4, paddingHorizontal: 20, alignItems: 'center', gap: 10 },
  title: { fontSize: 38, color: colors.white },
  verse: {
    fontSize: 28,
    lineHeight: 42,
    color: colors.gold,
    textAlign: 'center',
  },
  ref: { fontSize: 14, color: colors.onTealMuted },
  actions: {
    marginTop: 'auto',
    paddingTop: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    gap: 12,
  },
  next: { flex: 2 },
  undo: { flex: 1 },
});
