import { ComponentRef, useEffect, useRef } from 'react';
import {
  Keyboard,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

// Leaves room for an error message under the input.
const GAP = 52;

/**
 * ScrollView for forms: when the keyboard opens, scrolls until the input being
 * typed in is visible. Put it inside a KeyboardAvoidingView, which makes room
 * for the keyboard.
 */
export function KeyboardScroll(props: ScrollViewProps) {
  const box = useRef<ComponentRef<typeof View>>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      clearTimeout(timer);
      // Wait for the screen to shrink above the keyboard first.
      timer = setTimeout(() => {
        const input = TextInput.State.currentlyFocusedInput();
        box.current?.measureInWindow((_x, boxY, _w, boxHeight) => {
          input?.measureInWindow((_ix, y, _iw, height) => {
            const hidden = y + height + GAP - (boxY + boxHeight);
            if (hidden > 0) {
              scroll.current?.scrollTo({ y: offset.current + hidden });
            }
          });
        });
      }, 150);
    });
    return () => {
      clearTimeout(timer);
      shown.remove();
    };
  }, []);

  return (
    <View ref={box} style={styles.box} collapsable={false}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        {...props}
        ref={scroll}
        scrollEventThrottle={16}
        onScroll={e => {
          offset.current = e.nativeEvent.contentOffset.y;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1 },
});
