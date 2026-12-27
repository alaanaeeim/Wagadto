import { StyleSheet, TextInput } from 'react-native';
import { colors, fonts } from '../theme';

export function SearchInput({
  value,
  onChangeText,
}: {
  value: string;
  onChangeText: (text: string) => void;
}) {
  return (
    <TextInput
      accessibilityLabel="دور على مخدوم بالاسم"
      placeholder="دور بالاسم"
      placeholderTextColor={colors.muted}
      value={value}
      onChangeText={onChangeText}
      autoCorrect={false}
      style={styles.input}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    height: 50,
    borderRadius: 15,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    textAlign: 'right',
  },
});
