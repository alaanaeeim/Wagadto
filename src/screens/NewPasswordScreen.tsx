import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { Btn } from '../components/Btn';
import { Field } from '../components/Field';
import { KeyboardScroll } from '../components/KeyboardScroll';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import { changeOwnPassword, passwordProblem } from '../lib/accounts';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';
import { showDialog } from '../lib/dialog';

/**
 * Chooses a new password: required at the first login, when it is the only
 * screen, or opened from the account screen.
 */
export function NewPasswordScreen({
  navigation,
}: ScreenProps<'FirstPassword' | 'NewPassword'>) {
  const insets = useSafeAreaInsets();
  const { profile, signOut } = useAuth();
  const first = !!profile?.must_change_password;
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy) {
      return;
    }
    const problem =
      passwordProblem(password) ??
      (password === again ? null : 'الكلمتين مش زي بعض');
    if (problem) {
      return setError(problem);
    }
    setBusy(true);
    setError(null);
    const failure = await changeOwnPassword(password);
    if (failure) {
      setError(failure);
      setBusy(false);
    } else if (!first) {
      navigation.goBack();
      showDialog({
        title: 'كلمة السر اتغيرت',
        icon: 'check',
        tone: 'success',
      });
    }
    // At the first login, the navigator opens the home screen by itself.
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScreenHeader
        title="كلمة سر جديدة"
        onBack={first ? signOut : navigation.goBack}
      />
      <KeyboardScroll contentContainerStyle={styles.body}>
        {first ? (
          <Txt weight="bold" style={styles.hello}>
            أهلًا يا {profile?.full_name.split(' ')[0]} 👋
          </Txt>
        ) : null}
        <Txt style={styles.note}>
          اختار كلمة سر محدش غيرك يعرفها، 8 حروف أو أرقام على الأقل
        </Txt>
        <Field
          label="كلمة السر الجديدة"
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          editable={!busy}
          value={password}
          onChangeText={setPassword}
        />
        <Field
          label="اكتبها تاني"
          secureTextEntry
          autoCapitalize="none"
          textContentType="newPassword"
          editable={!busy}
          value={again}
          onChangeText={setAgain}
          onSubmitEditing={save}
        />
      </KeyboardScroll>
      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        {error ? (
          <Txt style={styles.error} accessibilityRole="alert">
            {error}
          </Txt>
        ) : null}
        <Btn
          title={busy ? undefined : 'حفظ'}
          accessibilityLabel="حفظ"
          onPress={save}
        >
          <ActivityIndicator color={colors.white} />
        </Btn>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 18 },
  hello: { fontSize: 22 },
  note: { fontSize: 15, color: colors.muted },
  footer: { paddingTop: 12, paddingHorizontal: 20, gap: 10 },
  error: { color: colors.danger, textAlign: 'center' },
});
