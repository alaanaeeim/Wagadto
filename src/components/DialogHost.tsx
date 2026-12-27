import {
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  currentDialog,
  DialogAction,
  DialogOptions,
  finishDialog,
  onDialogChange,
} from '../lib/dialog';
import { colors } from '../theme';
import { Btn } from './Btn';
import { DialogCard } from './DialogCard';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Wraps the app and draws dialogs from showDialog over it. */
export function DialogHost({ children }: { children: ReactNode }) {
  const dialog = useSyncExternalStore(onDialogChange, currentDialog);
  return (
    <View style={styles.root}>
      <View
        style={styles.root}
        // Screen readers stay inside the dialog while it is open.
        importantForAccessibility={dialog ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={!!dialog}
      >
        {children}
      </View>
      {dialog ? <Dialog key={keyOf(dialog)} dialog={dialog} /> : null}
    </View>
  );
}

// A new dialog starts fresh, even right after another one.
const keys = new WeakMap<DialogOptions, number>();
let nextKey = 0;
function keyOf(dialog: DialogOptions) {
  if (!keys.has(dialog)) {
    keys.set(dialog, nextKey++);
  }
  return keys.get(dialog);
}

const OK: DialogAction[] = [{ title: 'تمام' }];

function Dialog({ dialog }: { dialog: DialogOptions }) {
  const insets = useSafeAreaInsets();
  const { actions = OK, dismissable = true, rows, tiles } = dialog;
  const [shown] = useState(() => new Animated.Value(0));
  const closing = useRef(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    Keyboard.dismiss();
    Animated.timing(shown, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: true,
    }).start();
  }, [shown]);

  const close = useCallback(
    (then?: () => void) => {
      if (closing.current) {
        return;
      }
      closing.current = true;
      Animated.timing(shown, {
        toValue: 0,
        duration: 130,
        useNativeDriver: true,
      }).start(finishDialog);
      then?.();
    },
    [shown],
  );

  const dismiss = useCallback(() => {
    if (dismissable) {
      close(dialog.onDismiss);
    }
  }, [close, dialog, dismissable]);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => back.remove();
  }, [dismiss]);

  const press = (action: DialogAction) => {
    if (action.done) {
      action.onPress?.();
      setDone(action.title);
    } else {
      close(action.onPress);
    }
  };

  const choices = tiles ? actions.filter(a => a.icon) : [];
  const buttons = actions.filter(a => !choices.includes(a));
  // Long titles need a line of their own.
  const stacked = buttons.length > 2 || buttons.some(b => b.title.length > 14);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.back, { opacity: shown }]}>
        <Pressable
          style={styles.root}
          accessibilityLabel={dismissable ? 'إغلاق' : undefined}
          accessible={dismissable}
          onPress={dismiss}
        />
      </Animated.View>
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.center,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
          {
            opacity: shown,
            transform: [
              {
                scale: shown.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.9, 1],
                }),
              },
            ],
          },
        ]}
      >
        <DialogCard
          icon={dialog.icon}
          tone={dialog.tone}
          title={dialog.title}
          message={dialog.message}
        >
          {rows ? (
            <ScrollView style={styles.rows} bounces={false}>
              {rows.map((row, i) => (
                <View
                  key={row.label}
                  style={[styles.row, i > 0 && styles.divider]}
                >
                  <Txt style={styles.label}>{row.label}</Txt>
                  <Txt weight="bold" style={styles.value} selectable>
                    {row.value}
                  </Txt>
                </View>
              ))}
            </ScrollView>
          ) : null}
          {choices.length > 0 ? (
            <View style={styles.side}>
              {choices.map(action => (
                <Pressable
                  key={action.title}
                  accessibilityRole="button"
                  onPress={() => press(action)}
                  style={({ pressed }) => [
                    styles.tile,
                    pressed && styles.pressed,
                  ]}
                >
                  {action.icon ? (
                    <Icon name={action.icon} size={32} color={colors.teal} />
                  ) : null}
                  <Txt weight="semibold" style={styles.tileText}>
                    {action.title}
                  </Txt>
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={stacked ? styles.stack : styles.side}>
            {buttons.map(action => {
              const pressed = done === action.title;
              return (
                <Btn
                  key={action.title}
                  accessibilityLabel={pressed ? action.done : action.title}
                  variant={
                    action.kind === 'cancel'
                      ? 'neutral'
                      : action.kind === 'danger'
                      ? 'destructive'
                      : 'primary'
                  }
                  height={52}
                  style={stacked ? undefined : styles.flex1}
                  onPress={() => press(action)}
                >
                  <View style={styles.btn}>
                    {action.icon ? (
                      <Icon
                        name={pressed ? 'check' : action.icon}
                        size={20}
                        color={colors.white}
                      />
                    ) : null}
                    <Txt
                      weight="semibold"
                      style={[
                        styles.btnText,
                        action.kind === 'cancel' && { color: colors.ink },
                      ]}
                    >
                      {pressed ? action.done : action.title}
                    </Txt>
                  </View>
                </Btn>
              );
            })}
          </View>
        </DialogCard>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex1: { flex: 1 },
  back: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.backdrop,
  },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  rows: {
    flexGrow: 0,
    flexShrink: 1,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    backgroundColor: colors.cream,
  },
  row: { paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  divider: { borderTopWidth: 1, borderTopColor: colors.verseBg },
  label: { fontSize: 13, color: colors.muted },
  value: { fontSize: 20, writingDirection: 'ltr' },
  side: { flexDirection: 'row', gap: 12 },
  stack: { gap: 10 },
  tile: {
    flex: 1,
    minHeight: 104,
    borderRadius: 20,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tileText: { fontSize: 15, color: colors.teal },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { fontSize: 16, color: colors.white },
  pressed: { opacity: 0.75 },
});
