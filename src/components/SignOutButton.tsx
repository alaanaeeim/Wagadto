import { Alert, Pressable, StyleSheet } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { colors } from '../theme';
import { Icon } from './Icon';

/** Header icon that signs out, after a confirmation so a stray tap is harmless. */
export function SignOutButton() {
  const { signOut } = useAuth();

  const confirm = () =>
    Alert.alert('تسجيل خروج', 'عايز تخرج من حسابك؟', [
      { text: 'لأ', style: 'cancel' },
      { text: 'خروج', style: 'destructive', onPress: signOut },
    ]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="تسجيل خروج"
      onPress={confirm}
      hitSlop={6}
      style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
    >
      <Icon name="logout" size={22} color={colors.white} strokeWidth={2.5} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.signOut,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
});
