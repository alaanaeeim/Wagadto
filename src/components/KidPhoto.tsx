import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
import { Txt } from './Txt';

/** The kid's photo, or the first letter of the name when there is none. */
export function KidPhoto({
  name,
  uri,
  letterSize = 19,
  style,
}: {
  name: string;
  uri: string | null;
  letterSize?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.box, style]}>
      <Txt weight="bold" style={[styles.letter, { fontSize: letterSize }]}>
        {name.trim()[0]}
      </Txt>
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  letter: { color: colors.teal },
});
