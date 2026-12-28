import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import type { FeastCard } from '../../lib/feast';
import { FeastScene } from './FeastCardView';

/** Which card a finished drag goes to. The next one waits on the left. */
export function pageAfter(
  index: number,
  count: number,
  dx: number,
  vx: number,
  width: number,
) {
  const step =
    dx > width * 0.25 || (vx > 0.3 && dx > 0)
      ? 1
      : dx < -width * 0.25 || (vx < -0.3 && dx < 0)
      ? -1
      : 0;
  return Math.max(0, Math.min(count - 1, index + step));
}

/**
 * Whole-screen cards to swipe through, as in a gallery. Only the cards beside
 * the current one are drawn, so it stays light with hundreds of them.
 */
export function CardPager({
  cards,
  index,
  onIndex,
}: {
  cards: FeastCard[];
  index: number;
  onIndex: (index: number) => void;
}) {
  const { width } = useWindowDimensions();
  // Card k is placed k screens to the left, so this is index × width at rest.
  const [scroll] = useState(() => new Animated.Value(index * width));
  const from = useRef(index * width);
  const count = cards.length;

  // Also after a deletion, or when the screen changes size.
  useEffect(() => {
    Animated.spring(scroll, {
      toValue: index * width,
      bounciness: 0,
      speed: 18,
      useNativeDriver: true,
    }).start();
  }, [scroll, index, width]);

  const pan = useMemo(() => {
    const settle = (dx: number, vx: number) => {
      const next = pageAfter(index, count, dx, vx, width);
      if (next !== index) {
        onIndex(next);
      } else {
        Animated.spring(scroll, {
          toValue: index * width,
          bounciness: 0,
          useNativeDriver: true,
        }).start();
      }
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        from.current = index * width;
        // A finger can catch the card while it still moves.
        scroll.stopAnimation(value => {
          from.current = value;
        });
      },
      onPanResponderMove: (_, g) => {
        const wanted = from.current + g.dx;
        const last = (count - 1) * width;
        const inside = Math.max(0, Math.min(last, wanted));
        // Past the first or the last card it only gives a little.
        scroll.setValue(inside + (wanted - inside) / 4);
      },
      onPanResponderRelease: (_, g) => settle(g.dx, g.vx),
      onPanResponderTerminate: () => settle(0, 0),
    });
  }, [scroll, index, count, width, onIndex]);

  return (
    <View style={styles.pager} {...pan.panHandlers}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: scroll }] },
        ]}
      >
        {cards.map((card, k) =>
          Math.abs(k - index) <= 1 ? (
            <View
              key={card.id}
              style={[styles.page, { width, left: -k * width }]}
              importantForAccessibility={
                k === index ? 'auto' : 'no-hide-descendants'
              }
              accessibilityElementsHidden={k !== index}
            >
              <FeastScene value={card.value} photo={card.photoUrl} />
            </View>
          ) : null,
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Positions are by left, whatever the language direction.
  pager: { ...StyleSheet.absoluteFill, direction: 'ltr', overflow: 'hidden' },
  page: { position: 'absolute', top: 0, bottom: 0 },
});
