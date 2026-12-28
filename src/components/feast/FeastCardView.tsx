import { useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { colors } from '../../theme';
import type { Frame } from '../FaceCamera';
import { Icon } from '../Icon';
import { Txt } from '../Txt';
import { gold } from './art';

// 1200 × 1800, enough to print at 10 × 15 cm.
export const CARDS: Record<number, ImageSourcePropType> = {
  5: require('../../../assets/feast/card5.webp'),
  10: require('../../../assets/feast/card10.webp'),
  20: require('../../../assets/feast/card20.webp'),
};
export const CARD = { width: 1200, height: 1800 };

// The same church with more sky, trees and snow around it, for whole screens.
// 0 is the one before the gift is known.
const SCENES: Record<number, ImageSourcePropType> = {
  0: require('../../../assets/feast/scene0.webp'),
  5: require('../../../assets/feast/scene5.webp'),
  10: require('../../../assets/feast/scene10.webp'),
  20: require('../../../assets/feast/scene20.webp'),
};
const SCENE = { width: 1800, height: 2700 };
// Where the card starts in the scene.
const AROUND = { left: 300, top: 450 };

// Where the church door is open in the card, for the photo behind it.
export const DOOR = { left: 232, top: 532, width: 736, height: 886 };

type Gift = {
  value: number;
  photo: string | null;
  /** Stamps it, for a child who comes back. */
  taken?: boolean;
};

const label = ({ value, taken }: Gift) =>
  `كارت العيد، ${value} جنيه${taken ? '، أخد هديته' : ''}`;

/** The card a child gets: a church in the snow with their photo in its door. */
export function FeastCardView({ width, ...gift }: Gift & { width: number }) {
  const u = width / CARD.width;
  return (
    <View
      accessible
      accessibilityLabel={label(gift)}
      style={[
        styles.card,
        { width, height: CARD.height * u, borderRadius: 36 * u },
      ]}
    >
      <Photo u={u} left={0} top={0} photo={gift.photo} />
      <Image
        source={CARDS[gift.value] ?? CARDS[20]}
        style={{ width, height: CARD.height * u }}
        fadeDuration={0}
      />
      {gift.taken ? <Stamp u={u} left={0} top={0} /> : null}
    </View>
  );
}

type Size = { width: number; height: number };

/** Where the card is in a scene that fills a screen of this size. */
function placeIn({ width, height }: Size): Place {
  // As wide as the screen, but the whole church shows and the scene covers.
  const u = Math.max(
    width / SCENE.width,
    height / SCENE.height,
    Math.min(width / CARD.width, height / 2250),
  );
  return {
    u,
    left: (width - SCENE.width * u) / 2 + AROUND.left * u,
    top: height - SCENE.height * u + AROUND.top * u,
  };
}

/** The open door of the scene, as shares of the screen it fills. */
export function doorIn(size: Size): Frame {
  const { u, left, top } = placeIn(size);
  return [
    (left + DOOR.left * u) / size.width,
    (top + DOOR.top * u) / size.height,
    (DOOR.width * u) / size.width,
    (DOOR.height * u) / size.height,
  ];
}

/**
 * The card as a whole screen, with nothing around it: its sky and snow go on
 * to the edges. `live` leaves the door open, to see the camera through it.
 */
export function FeastScene({
  live = false,
  ...gift
}: Gift & { live?: boolean }) {
  // The window is only a first guess: the bars of the phone may not be in it.
  const window = useWindowDimensions();
  const [size, setSize] = useState<Size>(window);
  const at = placeIn(size);
  const { u } = at;
  return (
    <View
      accessible={!!gift.value}
      accessibilityLabel={gift.value ? label(gift) : undefined}
      style={styles.scene}
      onLayout={e => setSize(e.nativeEvent.layout)}
    >
      {live ? null : <Photo {...at} photo={gift.photo} />}
      <Image
        source={SCENES[gift.value] ?? SCENES[20]}
        style={[
          styles.art,
          {
            left: at.left - AROUND.left * u,
            top: at.top - AROUND.top * u,
            width: SCENE.width * u,
            height: SCENE.height * u,
          },
        ]}
        fadeDuration={0}
      />
      {gift.taken ? <Stamp {...at} /> : null}
    </View>
  );
}

/** `u` is the size of one card pixel; left and top are where the card is. */
type Place = { u: number; left: number; top: number };

function Photo({ u, left, top, photo }: Place & { photo: string | null }) {
  const place: StyleProp<ViewStyle> = {
    left: left + DOOR.left * u,
    top: top + DOOR.top * u,
    width: DOOR.width * u,
    height: DOOR.height * u,
  };
  return (
    <View style={[styles.photo, place]}>
      <Icon name="person" size={260 * u} color={gold.mid} strokeWidth={1.4} />
      {photo ? (
        <Image
          source={{ uri: photo }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          fadeDuration={0}
        />
      ) : null}
    </View>
  );
}

function Stamp({ u, left, top }: Place) {
  return (
    <View
      style={[
        styles.stampRow,
        { left, top: top + 1172 * u, width: CARD.width * u },
      ]}
    >
      <View
        style={[
          styles.stamp,
          {
            borderWidth: 9 * u,
            borderRadius: 26 * u,
            paddingHorizontal: 44 * u,
          },
        ]}
      >
        <Txt
          weight="bold"
          style={[styles.stampText, { fontSize: 88 * u, lineHeight: 140 * u }]}
        >
          أخد هديته
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Positions are by left and top, whatever the language direction.
  card: { direction: 'ltr', overflow: 'hidden' },
  scene: { ...StyleSheet.absoluteFill, direction: 'ltr', overflow: 'hidden' },
  art: { position: 'absolute' },
  photo: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
  stampRow: { position: 'absolute', alignItems: 'center' },
  stamp: {
    borderColor: colors.white,
    backgroundColor: 'rgba(190, 18, 38, 0.92)',
    transform: [{ rotate: '-9deg' }],
  },
  stampText: { color: colors.white },
});
