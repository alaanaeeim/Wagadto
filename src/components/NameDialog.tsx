import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { colors, fonts } from '../theme';
import { Btn } from './Btn';
import { DialogCard } from './DialogCard';
import { Icon } from './Icon';
import { Txt } from './Txt';

/**
 * Asks for a name. `onSave` and `onDelete` return what went wrong, or null
 * when done. Mount it only while it is open.
 */
export function NameDialog({
  title,
  initial = '',
  onSave,
  onDelete,
  onClose,
}: {
  title: string;
  initial?: string;
  onSave: (name: string) => Promise<string | null>;
  onDelete?: () => Promise<string | null>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Asks here, since a dialog can't open over this one on iPhone.
  const [deleting, setDeleting] = useState(false);

  const run = async (action: () => Promise<string | null>) => {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    const problem = await action();
    if (problem) {
      setError(problem);
      setBusy(false);
    } else {
      onClose();
    }
  };

  const save = () => {
    const clean = name.trim().replace(/\s+/g, ' ');
    if (!clean) {
      setError('اكتب الاسم');
    } else {
      run(() => onSave(clean));
    }
  };

  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView style={styles.back} behavior="padding">
        {deleting && onDelete ? (
          <DialogCard icon="trash" tone="danger" title={`تمسح ${initial}؟`}>
            {error ? <Problem text={error} /> : null}
            <View style={styles.actions}>
              <Btn
                title={busy ? undefined : 'امسح'}
                accessibilityLabel="امسح"
                variant="destructive"
                height={52}
                style={styles.flex1}
                onPress={() => run(onDelete)}
              >
                <ActivityIndicator color={colors.white} />
              </Btn>
              <Btn
                title="رجوع"
                variant="neutral"
                height={52}
                style={styles.flex1}
                onPress={() => {
                  if (!busy) {
                    setError(null);
                    setDeleting(false);
                  }
                }}
              />
            </View>
          </DialogCard>
        ) : (
          <DialogCard icon={onDelete ? 'edit' : 'plus'} title={title}>
            <View style={styles.field}>
              <TextInput
                accessibilityLabel="الاسم"
                placeholder="اكتب الاسم"
                placeholderTextColor={colors.muted}
                autoFocus
                autoCorrect={false}
                maxLength={40}
                editable={!busy}
                value={name}
                onChangeText={setName}
                onSubmitEditing={save}
                style={styles.input}
              />
              {error ? <Problem text={error} /> : null}
            </View>
            <View style={styles.actions}>
              <Btn
                title={busy ? undefined : 'حفظ'}
                accessibilityLabel="حفظ"
                height={52}
                style={styles.flex1}
                onPress={save}
              >
                <ActivityIndicator color={colors.white} />
              </Btn>
              <Btn
                title="إلغاء"
                variant="neutral"
                height={52}
                style={styles.flex1}
                onPress={onClose}
              />
              {onDelete ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="مسح"
                  onPress={() => {
                    if (!busy) {
                      setError(null);
                      setDeleting(true);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.trash,
                    pressed && styles.pressed,
                  ]}
                >
                  <Icon name="trash" size={22} color={colors.signOut} />
                </Pressable>
              ) : null}
            </View>
          </DialogCard>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <Txt style={styles.error} accessibilityRole="alert">
      {text}
    </Txt>
  );
}

const styles = StyleSheet.create({
  back: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.backdrop,
  },
  field: { gap: 8 },
  input: {
    height: 54,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontFamily: fonts.regular,
    fontSize: 17,
    color: colors.ink,
    textAlign: 'center',
  },
  error: { color: colors.danger, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 10 },
  trash: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: { flex: 1 },
  pressed: { opacity: 0.75 },
});
