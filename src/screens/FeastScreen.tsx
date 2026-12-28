import { useCallback } from 'react';
import {
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { Btn } from '../components/Btn';
import { gold, NightSky, paletteOf, Star } from '../components/feast/art';
import { FeastCardView } from '../components/feast/FeastCardView';
import { Icon } from '../components/Icon';
import { LoadState } from '../components/LoadState';
import { Txt } from '../components/Txt';
import { dayCount } from '../lib/count';
import {
  daysUntil,
  fetchFeast,
  forgetOldFaces,
  giftSummary,
  nextFeastDate,
  uploadPhotos,
} from '../lib/feast';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

const COLUMNS = 3;

function countdown(date: string) {
  const days = daysUntil(date);
  return days > 1
    ? `فاضل ${dayCount(days)} على العيد`
    : days === 1
    ? 'بكره العيد!'
    : days === 0
    ? 'النهارده العيد!'
    : 'كل سنة وإنتم طيبين';
}

/** The feast: how many gifts are left, the button to start, and the cards. */
export function FeastScreen({ navigation }: ScreenProps<'Feast'>) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const load = useCallback(async () => {
    forgetOldFaces();
    // Null inside, since a feast that isn't set up yet is not a failure.
    return { current: await fetchFeast() };
  }, []);
  const { data, failed, reload } = useLoad(load);
  const feast = data?.current?.feast;
  const cards = data?.current?.cards ?? [];
  const gifts = feast ? giftSummary(feast.notes, cards) : null;
  const waiting = cards.filter(c => !c.photo_path && c.photoUrl).length;
  const cell = (width - 40 - (COLUMNS - 1) * 10) / COLUMNS;

  const header = (
    <View style={styles.header}>
      <View style={[styles.hero, { paddingTop: 14 + insets.top }]}>
        <View style={StyleSheet.absoluteFill}>
          <NightSky />
        </View>
        <View style={styles.heroTop}>
          <BackButton bg="rgba(14, 20, 72, 0.7)" onPress={navigation.goBack} />
          {feast ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="تعديل عدد الهدايا"
              onPress={() => navigation.navigate('FeastSetup')}
              style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
            >
              <Icon name="edit" color={colors.white} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.star}>
          <Star size={120} />
        </View>
        <Txt weight="verseBold" style={styles.title} accessibilityRole="header">
          {feast?.title ?? 'عيد ميلاد مجيد'}
        </Txt>
        <Txt weight="semibold" style={styles.days}>
          {countdown(feast?.feast_date ?? nextFeastDate())}
        </Txt>
        {data ? (
          <Btn
            style={styles.start}
            height={62}
            onPress={() =>
              navigation.navigate(feast ? 'FeastCamera' : 'FeastSetup')
            }
          >
            <View style={styles.startRow}>
              <Icon name={feast ? 'camera' : 'gift'} size={24} color={INK} />
              <Txt weight="bold" style={styles.startText}>
                {feast ? 'ابدأ توزيع الهدايا' : 'جهّز الهدايا'}
              </Txt>
            </View>
          </Btn>
        ) : null}
      </View>

      {!data ? <LoadState failed={failed} onRetry={reload} /> : null}

      {gifts ? (
        <View style={styles.box}>
          <View style={styles.totals}>
            <Total label="خدوا هديتهم" value={`${cards.length}`} />
            <View style={styles.line} />
            <Total label="هدية فاضلة" value={`${gifts.left}`} />
            <View style={styles.line} />
            <Total
              label={`من ${gifts.money} جنيه`}
              value={`${gifts.moneyGiven}`}
            />
          </View>
          {gifts.rows.map(row => (
            <View key={row.value} style={styles.note}>
              <View
                style={[
                  styles.value,
                  { backgroundColor: paletteOf(row.value).mid },
                ]}
              >
                <Txt weight="bold" style={styles.valueText}>
                  {row.value}
                </Txt>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      backgroundColor: paletteOf(row.value).mid,
                      width: `${row.total ? (row.left / row.total) * 100 : 0}%`,
                    },
                  ]}
                />
              </View>
              <Txt style={styles.noteLeft}>{`فاضل ${row.left}`}</Txt>
            </View>
          ))}
        </View>
      ) : null}

      {waiting > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={async () => {
            await uploadPhotos();
            reload();
          }}
          style={({ pressed }) => [styles.waiting, pressed && styles.pressed]}
        >
          <Icon name="alert" size={20} color={colors.danger} />
          <Txt weight="medium" style={styles.waitingText}>
            {`${waiting} صورة لسه على الموبايل. دوس هنا نرفعها`}
          </Txt>
        </Pressable>
      ) : null}

      {feast ? (
        <Txt weight="bold" style={styles.section} accessibilityRole="header">
          الكروت
        </Txt>
      ) : null}
    </View>
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <FlatList
        data={cards}
        numColumns={COLUMNS}
        keyExtractor={c => c.id}
        initialNumToRender={9}
        windowSize={5}
        columnWrapperStyle={styles.row}
        contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          feast ? (
            <Txt style={styles.empty}>أول كارت هيظهر هنا</Txt>
          ) : data ? (
            <Txt style={styles.empty}>
              كل طفل يقف قدام الكاميرا، ياخد هدية مفاجأة وكارت بصورته
            </Txt>
          ) : undefined
        }
        renderItem={({ item }) =>
          feast ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('FeastCard', { card: item })}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <FeastCardView
                width={cell}
                value={item.value}
                photo={item.photoUrl}
              />
            </Pressable>
          ) : null
        }
      />
    </View>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.total}>
      <Txt weight="bold" style={styles.totalValue}>
        {value}
      </Txt>
      <Txt style={styles.small}>{label}</Txt>
    </View>
  );
}

const INK = '#4A2B05';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { gap: 16, marginBottom: 12 },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 26,
    alignItems: 'center',
    overflow: 'hidden',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  heroTop: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  edit: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(14, 20, 72, 0.7)',
  },
  star: { marginTop: -26 },
  title: { fontSize: 38, color: gold.light, marginTop: -12 },
  days: { fontSize: 17, color: colors.white },
  start: {
    alignSelf: 'stretch',
    marginTop: 22,
    borderRadius: 20,
    backgroundColor: gold.main,
  },
  startRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  startText: { fontSize: 19, color: INK },
  box: {
    marginHorizontal: 20,
    padding: 18,
    gap: 14,
    borderRadius: 22,
    backgroundColor: colors.white,
  },
  totals: { flexDirection: 'row', alignItems: 'center' },
  total: { flex: 1, alignItems: 'center' },
  totalValue: { fontSize: 25, color: colors.teal },
  line: { width: 1, height: 38, backgroundColor: colors.line },
  small: { fontSize: 13, color: colors.muted },
  note: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  value: {
    width: 44,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: { fontSize: 16, color: gold.light },
  track: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: colors.neutralButton,
  },
  fill: { height: 10, borderRadius: 5 },
  noteLeft: { minWidth: 64, fontSize: 14, color: colors.muted },
  waiting: {
    marginHorizontal: 20,
    padding: 14,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.dangerBg,
  },
  waitingText: { flex: 1, color: colors.danger },
  section: { marginHorizontal: 20, fontSize: 18 },
  row: { gap: 10, paddingHorizontal: 20, marginBottom: 10 },
  empty: {
    padding: 24,
    fontSize: 15,
    color: colors.muted,
    textAlign: 'center',
  },
  pressed: { opacity: 0.75 },
});
