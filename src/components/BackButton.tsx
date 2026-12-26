import { Pressable, StyleSheet } from 'react-native';
import { Icon } from './Icon';

/** Square back button from the screen headers. */
export function BackButton({
  onPress,
  bg,
}: {
  onPress: () => void;
  bg: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="رجوع"
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: pressed ? 0.75 : 1 },
      ]}
    >
      <Icon name="back" color="#FFFFFF" strokeWidth={2.2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
