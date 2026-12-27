import { Pressable, StyleSheet } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { colors } from '../theme';
import { Icon } from './Icon';
import { showDialog } from '../lib/dialog';

/** Header icon that signs out, after a confirmation so a stray tap is harmless. */
export function SignOutButton() {
  const { signOut } = useAuth();

  const confirm = () =>
    showDialog({
      title: 'عايز تخرج من حسابك؟',
      icon: 'logout',
      tone: 'danger',
      actions: [
        { title: 'خروج', kind: 'danger', onPress: signOut },
        { title: 'لأ', kind: 'cancel' },
      ],
    });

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
