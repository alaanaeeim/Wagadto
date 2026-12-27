import { ReactNode } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { BackButton } from './BackButton';
import { Txt } from './Txt';

/** Teal header with a back button, a centered title, and room for an action. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  end,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  end?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: 16 + insets.top }]}>
      <StatusBar barStyle="light-content" />
      <BackButton bg={colors.tealSoft} onPress={onBack} />
      <View style={styles.text}>
        <Txt weight="semibold" style={styles.title} accessibilityRole="header">
          {title}
        </Txt>
        {subtitle ? <Txt style={styles.sub}>{subtitle}</Txt> : null}
      </View>
      {end ?? <View style={styles.spacer} />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.teal,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  text: { flex: 1, alignItems: 'center' },
  title: { fontSize: 17, color: colors.white },
  sub: { fontSize: 13, color: colors.onTealMuted },
  spacer: { width: 44 },
});
