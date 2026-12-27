import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Btn } from './Btn';
import { Txt } from './Txt';

/** Shown until data arrives: a spinner, or the error with a retry button. */
export function LoadState({
  failed,
  onRetry,
}: {
  failed: boolean;
  onRetry: () => void;
}) {
  return (
    <View style={styles.box}>
      {failed ? (
        <>
          <Txt style={styles.text} accessibilityRole="alert">
            مقدرناش نحمّل البيانات، اتأكد من النت وجرب تاني
          </Txt>
          <Btn
            title="جرب تاني"
            variant="outline"
            height={48}
            fontSize={15}
            onPress={onRetry}
          />
        </>
      ) : (
        <ActivityIndicator color={colors.teal} size="large" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 32, gap: 16, alignItems: 'center' },
  text: { fontSize: 15, color: colors.muted, textAlign: 'center' },
});
