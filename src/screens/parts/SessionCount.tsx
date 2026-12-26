import { StyleSheet, View } from 'react-native';
import { Txt } from '../../components/Txt';
import { colors } from '../../theme';

/**
 * Gold "15 / 23" badge: how many were recorded in this attendance session.
 * The left-to-right isolate (U+2066…U+2069) keeps "15 / 23" in that order
 * inside the right-to-left app.
 */
export function SessionCount({
  recorded,
  total,
}: {
  recorded: number;
  total: number;
}) {
  return (
    <View
      style={styles.badge}
      accessibilityLabel={`اتسجل ${recorded} من ${total}`}
    >
      <Txt weight="bold" style={styles.text}>
        {`\u2066${recorded} / ${total}\u2069`}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.gold,
    justifyContent: 'center',
  },
  text: { fontSize: 15 },
});
