import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { Glow, gold } from './art';

// The box shakes at least this long, even when the gift is already known.
const SUSPENSE = 1300;
// Both parts are drawn in the same square, so they fit when stacked.
const BOX = 330;

const native = { useNativeDriver: true } as const;

/**
 * A gift box that shakes in front of `before` until the gift is known
 * (`ready`), then opens with light and confetti while the whole screen turns
 * into the children. Mount a new one for each child. `quiet` skips the party.
 */
export function GiftReveal({
  ready,
  quiet = false,
  glow,
  before,
  onOpen,
  children,
}: {
  ready: boolean;
  quiet?: boolean;
  glow: string;
  /** The screen until the box opens. */
  before: ReactNode;
  /** The card is out, so what it says is no longer a surprise. */
  onOpen: () => void;
  children: ReactNode;
}) {
  const { height } = useWindowDimensions();
  const [enter] = useState(() => new Animated.Value(0));
  const [shake] = useState(() => new Animated.Value(0));
  const [open] = useState(() => new Animated.Value(0));
  const [waited, setWaited] = useState(false);
  const opening = ready && waited;
  const opened = useRef(onOpen);
  useEffect(() => {
    opened.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 6, ...native }).start();
    const timer = setTimeout(() => setWaited(true), SUSPENSE);
    return () => clearTimeout(timer);
  }, [enter]);

  useEffect(() => {
    if (opening) {
      return;
    }
    const step = (toValue: number) =>
      Animated.timing(shake, { toValue, duration: 70, ...native });
    const loop = Animated.loop(
      Animated.sequence([...[1, -1, 1, -1, 0].map(step), Animated.delay(240)]),
    );
    loop.start();
    return () => loop.stop();
  }, [opening, shake]);

  useEffect(() => {
    if (!opening) {
      return;
    }
    if (!quiet) {
      Vibration.vibrate([0, 60, 70, 180]);
    }
    const duration = quiet ? 250 : 1100;
    Animated.timing(open, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      ...native,
    }).start();
    const timer = setTimeout(() => opened.current(), duration * 0.7);
    return () => clearTimeout(timer);
  }, [opening, quiet, open]);

  const move = (from: number, to: number, start = 0, end = 1) =>
    open.interpolate({
      inputRange: [start, end],
      outputRange: [from, to],
      extrapolate: 'clamp',
    });

  return (
    <View style={styles.stage} pointerEvents="box-none">
      {before}
      {ready ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { opacity: quiet ? open : move(0, 1, 0.1, 0.45) },
          ]}
        >
          {children}
        </Animated.View>
      ) : null}

      {quiet ? null : (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.middle,
            styles.onSnow,
            {
              opacity: move(1, 0, 0.45, 0.8),
              transform: [
                { translateY: move(0, height * 0.35, 0.3, 1) },
                { scale: enter },
                {
                  rotate: shake.interpolate({
                    inputRange: [-1, 1],
                    outputRange: ['-5deg', '5deg'],
                  }),
                },
              ],
            },
          ]}
        >
          <Image
            source={require('../../../assets/feast/box.webp')}
            style={styles.box}
            fadeDuration={0}
          />
          <Animated.Image
            source={require('../../../assets/feast/lid.webp')}
            fadeDuration={0}
            style={[
              styles.box,
              styles.lid,
              {
                transform: [
                  { translateY: move(0, -height * 0.5, 0, 0.7) },
                  { translateX: move(0, 120, 0, 0.7) },
                  {
                    rotate: open.interpolate({
                      inputRange: [0, 0.7, 1],
                      outputRange: ['0deg', '40deg', '46deg'],
                    }),
                  },
                ],
              },
            ]}
          />
        </Animated.View>
      )}

      {quiet ? null : (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.middle,
            {
              opacity: open.interpolate({
                inputRange: [0, 0.3, 1],
                outputRange: [0, 1, 0],
              }),
              transform: [{ scale: move(0.3, 1.3) }],
            },
          ]}
        >
          <Glow size={height} color={glow} />
        </Animated.View>
      )}
      {opening && !quiet ? <Confetti /> : null}
    </View>
  );
}

const COLORS = [gold.main, gold.light, '#E0525C', '#3FB8A5', '#8C7BE8'];

/** Paper pieces that fly up from the middle, then fall. */
function Confetti({ count = 46 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  const [time] = useState(() => new Animated.Value(0));
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      x: (Math.random() - 0.5) * width * 1.1,
      up: height * (0.15 + Math.random() * 0.35),
      turns: 360 * (1 + Math.random() * 3) * (i % 2 ? 1 : -1),
      size: 7 + Math.random() * 7,
      color: COLORS[i % COLORS.length],
      ...(i % 3 === 0
        ? { stretch: 1, radius: 7 }
        : { stretch: 1.7, radius: 2 }),
    })),
  );
  useEffect(() => {
    Animated.timing(time, {
      toValue: 1,
      duration: 3200,
      easing: Easing.linear,
      ...native,
    }).start();
  }, [time]);

  return (
    <View style={styles.middle} pointerEvents="none">
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            styles.piece,
            {
              width: p.size,
              height: p.size * p.stretch,
              borderRadius: p.radius,
              backgroundColor: p.color,
              opacity: time.interpolate({
                inputRange: [0, 0.8, 1],
                outputRange: [1, 1, 0],
              }),
              transform: [
                {
                  translateX: time.interpolate({
                    inputRange: [0, 0.25, 1],
                    outputRange: [0, p.x * 0.75, p.x],
                  }),
                },
                {
                  translateY: time.interpolate({
                    inputRange: [0, 0.12, 0.25, 0.4, 1],
                    outputRange: [
                      0,
                      -p.up * 0.75,
                      -p.up,
                      -p.up * 0.8,
                      height * 0.6,
                    ],
                  }),
                },
                {
                  rotate: time.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${p.turns}deg`],
                  }),
                },
                {
                  rotateX: time.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${p.turns * 1.5}deg`],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: StyleSheet.absoluteFill,
  middle: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onSnow: { paddingTop: '88%' },
  box: { width: BOX, height: BOX },
  lid: { position: 'absolute' },
  piece: { position: 'absolute' },
});
