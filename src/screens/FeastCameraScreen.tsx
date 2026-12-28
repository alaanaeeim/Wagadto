import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { Btn } from '../components/Btn';
import { FaceCamera, FaceCameraRef } from '../components/FaceCamera';
import { gold, paletteOf } from '../components/feast/art';
import { doorIn, FeastScene } from '../components/feast/FeastCardView';
import { GiftReveal } from '../components/feast/GiftReveal';
import { Icon } from '../components/Icon';
import { LoadState } from '../components/LoadState';
import { Txt } from '../components/Txt';
import { showDialog, showProblem } from '../lib/dialog';
import { normalize } from '../lib/faces';
import {
  drawGift,
  FeastCard,
  fetchFeast,
  keepPhoto,
  newId,
  NoGiftsLeft,
} from '../lib/feast';
import { useLoad } from '../lib/useLoad';
import type { FaceResult } from '../native/NativeFaceRecognizer';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

type Phase =
  | { kind: 'looking'; hint: string }
  /** The box shakes while the gift is drawn. */
  | { kind: 'drawing'; id: string; shot: FaceResult }
  | {
      kind: 'card';
      id: string;
      card: FeastCard;
      already: boolean;
      shot: FaceResult;
    };

const COME = 'ظبط الوش جوه الباب وصوّر';
const NOT_READY = 'الكاميرا لسه بتفتح، صوّر تاني';

async function load() {
  const feast = await fetchFeast();
  if (!feast) {
    throw new Error('The feast is not set up');
  }
  return feast;
}

/** Why the photo has to be taken again, or null when it is a good one. */
export function poseHint(result: Pick<FaceResult, 'faces' | 'size' | 'turn'>) {
  if (result.faces === 0) {
    return 'مفيش وش باين، صوّر تاني';
  }
  // Too small or turned away, the same child would not be known next time.
  if (result.size < 0.2) {
    return 'قرّب شوية وصوّر تاني';
  }
  return Math.abs(result.turn) >= 0.35 ? 'بص للكاميرا وصوّر تاني' : null;
}

/** Each child is framed in the church door, and gets a gift and a card. */
export function FeastCameraScreen({ navigation }: ScreenProps<'FeastCamera'>) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { data, setData, failed, reload } = useLoad(load);
  const [position, setPosition] = useState<'front' | 'back'>('back');
  const [phase, setPhase] = useState<Phase>({ kind: 'looking', hint: COME });
  // The gift whose box has opened; until then nothing gives it away.
  const [openId, setOpenId] = useState<string | null>(null);
  const camera = useRef<FaceCameraRef>(null);
  const screen = useRef<{ width: number; height: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const look = () => setPhase({ kind: 'looking', hint: COME });

  const draw = useCallback(
    async (shot: FaceResult, different: boolean, cardId = newId()) => {
      const now = dataRef.current;
      if (!now) {
        return;
      }
      setPhase({ kind: 'drawing', id: cardId, shot });
      const face = normalize(shot.embedding);
      try {
        const { card, already } = await drawGift({
          cardId,
          feastId: now.feast.id,
          face,
          different,
        });
        if (!already) {
          card.photoUrl = `data:image/jpeg;base64,${shot.photoBase64}`;
          keepPhoto(card, shot.photoBase64).catch(e => {
            console.warn('Keeping the photo failed', e);
            showProblem('الصورة متحفظتش', 'امسح الكارت وصوّره تاني');
          });
          setData(
            d =>
              d && {
                ...d,
                cards: [card, ...d.cards.filter(c => c.id !== card.id)],
              },
          );
        }
        setPhase({
          kind: 'card',
          id: cardId,
          card,
          already,
          shot,
        });
      } catch (e) {
        console.warn('Drawing a gift failed', e);
        if (e instanceof NoGiftsLeft) {
          setPhase({ kind: 'looking', hint: COME });
          showDialog({
            title: 'الهدايا خلصت',
            message: 'لو معاك فلوس تاني، زود عددها وكمل',
            icon: 'gift',
            dismissable: false,
            actions: [
              {
                title: 'زود الهدايا',
                onPress: () => navigation.navigate('FeastSetup'),
              },
              { title: 'خلاص', kind: 'cancel', onPress: navigation.goBack },
            ],
          });
          return;
        }
        showDialog({
          title: 'النت مش واصل',
          message: 'الهدية لسه متسحبتش. اتأكد من النت وجرب تاني',
          icon: 'alert',
          tone: 'warn',
          dismissable: false,
          actions: [
            {
              title: 'جرب تاني',
              // The same id, so a gift that was drawn isn't drawn twice.
              onPress: () => draw(shot, different, cardId),
            },
            {
              title: 'إلغاء',
              kind: 'cancel',
              onPress: () => setPhase({ kind: 'looking', hint: COME }),
            },
          ],
        });
      }
    },
    [navigation, setData],
  );

  /** The photo is what shows in the door, just as it was framed. */
  const shoot = async () => {
    const size = screen.current;
    if (busy || !size) {
      return;
    }
    setBusy(true);
    setPhase({ kind: 'looking', hint: 'متتحركش…' });
    try {
      const shot = await camera.current?.scan(true, doorIn(size));
      const hint = shot && poseHint(shot);
      if (shot && !hint) {
        draw(shot, false);
      } else {
        setPhase({ kind: 'looking', hint: hint ?? NOT_READY });
      }
    } catch (e) {
      console.warn('Taking the photo failed', e);
      setPhase({ kind: 'looking', hint: NOT_READY });
    } finally {
      setBusy(false);
    }
  };

  const shown = phase.kind === 'card' ? phase : null;

  return (
    <View
      style={styles.root}
      onLayout={e => {
        screen.current = e.nativeEvent.layout;
      }}
    >
      <StatusBar barStyle="light-content" />
      {phase.kind === 'looking' ? (
        <>
          <FaceCamera ref={camera} position={position} active={focused} />
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <FeastScene live value={0} photo={null} />
          </View>
        </>
      ) : null}

      {phase.kind === 'looking' ? (
        <View style={[styles.top, { paddingTop: 14 + insets.top }]}>
          <BackButton bg="rgba(14, 20, 72, 0.7)" onPress={navigation.goBack} />
          <Btn
            accessibilityLabel="قلب الكاميرا"
            onPress={() => setPosition(p => (p === 'back' ? 'front' : 'back'))}
            height={44}
            style={styles.flip}
          >
            <Icon name="flip" size={22} color={colors.white} />
          </Btn>
        </View>
      ) : null}

      {!data ? (
        <View style={styles.loading}>
          <LoadState failed={failed} onRetry={reload} />
        </View>
      ) : phase.kind === 'looking' ? (
        <View
          style={[styles.hint, { paddingBottom: 18 + insets.bottom }]}
          accessibilityLiveRegion="polite"
        >
          <Txt weight="bold" style={styles.hintText}>
            {phase.hint}
          </Txt>
          <Btn
            accessibilityLabel="صوّر"
            onPress={shoot}
            height={76}
            style={[styles.shutter, busy && styles.busy]}
          >
            <Icon name="camera" size={36} color="#4A2B05" />
          </Btn>
        </View>
      ) : (
        <GiftReveal
          key={phase.id}
          ready={!!shown}
          quiet={shown?.already}
          onOpen={() => setOpenId(phase.id)}
          before={
            <FeastScene
              value={0}
              photo={`data:image/jpeg;base64,${phase.shot.photoBase64}`}
            />
          }
          glow={paletteOf(shown?.card.value ?? 20).glow}
        >
          {shown ? (
            <FeastScene
              value={shown.card.value}
              taken={shown.already}
              photo={shown.card.photoUrl}
            />
          ) : null}
        </GiftReveal>
      )}

      {shown && openId === shown.id ? (
        <View style={[styles.panel, { paddingBottom: 18 + insets.bottom }]}>
          <Txt
            weight="bold"
            style={styles.say}
            accessibilityLiveRegion="polite"
          >
            {shown.already
              ? `انت خدت هديتك قبل كده: ${shown.card.value} جنيه`
              : `مبروك! هديتك ${shown.card.value} جنيه`}
          </Txt>
          <Btn style={styles.next} onPress={look}>
            <Txt weight="bold" style={styles.nextText}>
              اللي بعده
            </Txt>
          </Btn>
          {shown.already ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => draw(shown.shot, true)}
            >
              <Txt style={styles.different}>مش هو؟ لو طفل تاني دوس هنا</Txt>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

// Words are written on the snow.
const INK = '#1D2263';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E1448' },
  top: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    zIndex: 2,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flip: {
    width: 44,
    borderRadius: 14,
    paddingHorizontal: 0,
    backgroundColor: 'rgba(14, 20, 72, 0.7)',
  },
  loading: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    margin: 32,
    padding: 24,
    marginVertical: 'auto',
    height: 200,
    borderRadius: 24,
    backgroundColor: colors.white,
  },
  hint: {
    position: 'absolute',
    bottom: 0,
    start: 0,
    end: 0,
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
  },
  hintText: { fontSize: 20, color: INK, textAlign: 'center' },
  shutter: {
    width: 76,
    borderRadius: 24,
    paddingHorizontal: 0,
    backgroundColor: gold.main,
  },
  busy: { opacity: 0.5 },
  panel: {
    position: 'absolute',
    bottom: 0,
    start: 0,
    end: 0,
    paddingHorizontal: 20,
    gap: 10,
  },
  say: { fontSize: 21, color: INK, textAlign: 'center' },
  different: {
    fontSize: 14,
    color: '#4B5190',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  next: { backgroundColor: gold.main },
  nextText: { fontSize: 18, color: '#4A2B05' },
});
