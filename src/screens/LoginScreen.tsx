import { ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { ChurchArt } from '../components/Art';
import { Btn } from '../components/Btn';
import { Txt } from '../components/Txt';
import { colors, fonts } from '../theme';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  // On success the navigator switches to the home screen for the user's role.
  const login = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    const message = await signIn(username, password);
    setBusy(false);
    if (message) {
      setError(message);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top }]}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={styles.art}>
          <ChurchArt />
        </View>
        <View style={styles.hero}>
          <Txt weight="verseBold" style={styles.title}>
            وجدته
          </Txt>
          <Txt weight="verse" style={styles.verse}>
            «افرحوا معي، لأني وجدت خروفي الضال»
          </Txt>
          <Txt style={styles.ref}>لوقا 15: 6</Txt>
        </View>

        <View style={[styles.sheet, { paddingBottom: 28 + insets.bottom }]}>
          <View style={styles.field}>
            <Txt weight="medium" style={styles.label} nativeID="username">
              اسم المستخدم أو الإيميل
            </Txt>
            <TextInput
              accessibilityLabelledBy="username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              keyboardType="email-address"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              editable={!busy}
              style={styles.input}
            />
          </View>
          <View style={styles.field}>
            <Txt weight="medium" style={styles.label} nativeID="password">
              كلمة السر
            </Txt>
            <TextInput
              ref={passwordRef}
              accessibilityLabelledBy="password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={login}
              editable={!busy}
              style={styles.input}
            />
          </View>
          {error ? (
            <Txt
              weight="medium"
              style={styles.error}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              {error}
            </Txt>
          ) : null}
          <Btn
            title={busy ? undefined : 'دخول'}
            onPress={login}
            height={56}
            fontSize={17}
            accessibilityLabel="دخول"
          >
            <ActivityIndicator color={colors.white} />
          </Btn>
          <Txt style={styles.hint}>نسيت كلمة السر؟ كلم أمين المرحلة</Txt>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.teal },
  scroll: { flexGrow: 1 },
  art: { alignItems: 'center' },
  hero: { paddingTop: 12, paddingHorizontal: 20, alignItems: 'center' },
  title: { fontSize: 58, lineHeight: 78, color: colors.white },
  verse: {
    fontSize: 21,
    lineHeight: 34,
    color: colors.gold,
    textAlign: 'center',
  },
  ref: { fontSize: 13, color: colors.onTealMuted },
  sheet: {
    marginTop: 'auto',
    backgroundColor: colors.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 26,
    paddingHorizontal: 24,
    gap: 16,
  },
  field: { gap: 7 },
  label: { fontSize: 14 },
  input: {
    height: 52,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    borderRadius: 15,
    paddingHorizontal: 16,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    textAlign: 'right',
  },
  hint: { textAlign: 'center', fontSize: 13, color: colors.muted },
  error: {
    fontSize: 14,
    color: colors.danger,
    backgroundColor: colors.dangerBg,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    overflow: 'hidden',
  },
});
