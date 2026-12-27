import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Txt } from './Txt';

/** Choices side by side, wrapping to more lines; the chosen ones are filled. */
export function Chips({
  options,
  chosen,
  onPress,
}: {
  options: { id: string; label: string }[];
  chosen: string[];
  onPress?: (id: string) => void;
}) {
  return (
    <View style={styles.wrap}>
      {options.map(o => {
        const on = chosen.includes(o.id);
        return (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onPress?.(o.id)}
            style={({ pressed }) => [
              styles.chip,
              on && styles.on,
              pressed && styles.pressed,
            ]}
          >
            <Txt
              weight={on ? 'semibold' : 'medium'}
              style={{ color: on ? colors.white : colors.ink }}
            >
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: colors.teal, borderColor: colors.teal },
  pressed: { opacity: 0.75 },
});
