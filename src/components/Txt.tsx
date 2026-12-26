import { StyleSheet, Text, TextProps } from 'react-native';
import { colors, fonts } from '../theme';

type Weight =
  | 'regular'
  | 'medium'
  | 'semibold'
  | 'bold'
  | 'verse'
  | 'verseBold';

type Props = TextProps & { weight?: Weight };

/**
 * Text in the app font (IBM Plex Sans Arabic) by default, with line spacing
 * that suits Arabic: roomy for body text, a little tighter for headings.
 * A lineHeight in `style` still wins.
 */
export function Txt({ weight = 'regular', style, ...rest }: Props) {
  const flat = StyleSheet.flatten(style) ?? {};
  const fontSize = flat.fontSize ?? styles.base.fontSize;
  const lineHeight =
    flat.lineHeight ?? Math.round(fontSize * (fontSize >= 20 ? 1.45 : 1.6));
  return (
    <Text
      {...rest}
      style={[styles.base, { fontFamily: fonts[weight], lineHeight }, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    color: colors.ink,
    fontSize: 14,
  },
});
