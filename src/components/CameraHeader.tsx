import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { BackButton } from './BackButton';
import { Txt } from './Txt';

type Props = {
  title: string;
  date: string;
  recorded: number;
  total: number;
  onBack: () => void;
};

/** Header of the attendance camera screens: back, class and date, and the count. */
export function CameraHeader({ title, date, recorded, total, onBack }: Props) {
  return (
    <View style={styles.header}>
      <BackButton bg={colors.cameraCard} onPress={onBack} />
      <View style={styles.text}>
        <Txt weight="semibold" style={styles.title} accessibilityRole="header">
          {title}
        </Txt>
        <Txt style={styles.date}>{date}</Txt>
      </View>
      <View
        style={styles.badge}
        accessibilityLabel={`اتسجل ${recorded} من ${total}`}
      >
        {/* The left-to-right isolate keeps "15 / 23" in that order in the RTL app. */}
        <Txt weight="bold" style={styles.badgeText}>
          {`\u2066${recorded} / ${total}\u2069`}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  text: { alignItems: 'center', gap: 2, flexShrink: 1 },
  title: { fontSize: 17, color: colors.white },
  date: { fontSize: 13, color: colors.cameraMuted },
  badge: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.gold,
    justifyContent: 'center',
  },
  badgeText: { fontSize: 15 },
});
