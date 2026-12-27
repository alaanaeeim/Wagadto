import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { roleLabel } from '../auth/roles';
import { BackButton } from '../components/BackButton';
import { Btn } from '../components/Btn';
import { SignOutButton } from '../components/SignOutButton';
import { Txt } from '../components/Txt';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

/** The signed-in user's account: who they are, and sign out. */
export function AccountScreen({ navigation }: ScreenProps<'Account'>) {
  const insets = useSafeAreaInsets();
  const { profile, session } = useAuth();
  const name = profile?.full_name ?? '';

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.header, { paddingTop: 20 + insets.top }]}>
        <BackButton bg={colors.tealSoft} onPress={navigation.goBack} />
        <Txt
          weight="semibold"
          style={styles.headerTitle}
          accessibilityRole="header"
        >
          حسابي
        </Txt>
        <SignOutButton />
      </View>

      <View style={styles.body}>
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Txt weight="bold" style={styles.avatarLetter}>
              {name.slice(0, 1).toUpperCase()}
            </Txt>
          </View>
          <Txt weight="bold" style={styles.name}>
            {name}
          </Txt>
          <Txt style={styles.email}>
            {profile?.phone ?? session?.user.email}
          </Txt>
          {profile ? (
            <View style={styles.role}>
              <Txt weight="semibold" style={styles.roleText}>
                {roleLabel[profile.role]}
              </Txt>
            </View>
          ) : null}
        </View>
        <Btn
          title="تغيير كلمة السر"
          variant="outline"
          fontSize={15}
          onPress={() => navigation.navigate('NewPassword')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    backgroundColor: colors.teal,
    paddingHorizontal: 20,
    paddingBottom: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 17, color: colors.white },
  body: { marginTop: -44, paddingHorizontal: 20, gap: 14 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    gap: 4,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarLetter: { fontSize: 28, color: colors.teal },
  name: { fontSize: 20 },
  email: { fontSize: 14, color: colors.muted },
  role: {
    marginTop: 8,
    backgroundColor: colors.mint,
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  roleText: { fontSize: 13, color: colors.teal },
});
