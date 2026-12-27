import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Txt } from './Txt';

type Variant =
  | 'primary' // teal
  | 'outline' // teal border
  | 'neutral' // light grey
  | 'danger' // red border on white
  | 'destructive' // solid red
  | 'light' // white on teal screens
  | 'ghostOnTeal' // outline on teal screens
  | 'camera'; // dark card on camera screens

const look: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.teal, fg: colors.white },
  outline: { bg: 'transparent', fg: colors.teal, border: colors.teal },
  neutral: { bg: colors.neutralButton, fg: colors.ink },
  danger: { bg: colors.white, fg: colors.danger, border: colors.danger },
  destructive: { bg: colors.signOut, fg: colors.white },
  light: { bg: colors.white, fg: colors.teal },
  ghostOnTeal: {
    bg: 'transparent',
    fg: colors.white,
    border: colors.outlineOnTeal,
  },
  camera: { bg: colors.cameraCard, fg: colors.white },
};

type Props = {
  title?: string;
  children?: ReactNode;
  onPress?: () => void;
  variant?: Variant;
  height?: number;
  fontSize?: number;
  weight?: 'medium' | 'semibold';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Btn({
  title,
  children,
  onPress,
  variant = 'primary',
  height = 54,
  fontSize = 16,
  weight = 'semibold',
  accessibilityLabel,
  style,
}: Props) {
  const v = look[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          backgroundColor: v.bg,
          borderColor: v.border ?? 'transparent',
          borderWidth: v.border ? 2 : 0,
          opacity: pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {title ? (
        <Txt weight={weight} style={{ color: v.fg, fontSize }}>
          {title}
        </Txt>
      ) : (
        children
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
});
