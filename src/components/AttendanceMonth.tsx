import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { dayLabel, monthLabel } from '../lib/dates';
import { colors } from '../theme';
import { Icon } from './Icon';
import { LoadState } from './LoadState';
import { Txt } from './Txt';

type Day = { date: string; present: boolean };

/**
 * One month of a kid's attendance: an icon per meeting, oldest first. Tapping
 * an icon shows its date.
 */
export function AttendanceMonth({
  month,
  days,
  failed,
  onRetry,
  onPrevious,
  onNext,
}: {
  /** YYYY-MM */
  month: string;
  /** Null while loading. */
  days: Day[] | null;
  failed: boolean;
  onRetry: () => void;
  /** Left out when there is no month to go to. */
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const day = days?.find(d => d.date === picked);
  const came = days?.filter(d => d.present).length ?? 0;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Arrow icon="back" label="الشهر اللي فات" onPress={onPrevious} />
        <Txt weight="semibold" style={styles.month}>
          {monthLabel(month)}
        </Txt>
        <Arrow icon="next" label="الشهر اللي بعده" onPress={onNext} />
      </View>

      {!days ? (
        <LoadState failed={failed} onRetry={onRetry} />
      ) : days.length === 0 ? (
        <Txt style={styles.empty}>مفيش لقاءات في الشهر ده</Txt>
      ) : (
        <>
          <View style={styles.days}>
            {days.map(d => (
              <Pressable
                key={d.date}
                accessibilityRole="button"
                accessibilityLabel={`${dayLabel(d.date)}، ${
                  d.present ? 'حضر' : 'غاب'
                }`}
                accessibilityState={{ selected: d.date === picked }}
                onPress={() => setPicked(d.date === picked ? null : d.date)}
                style={[
                  styles.day,
                  {
                    backgroundColor: d.present ? colors.teal : colors.dangerBg,
                  },
                  d.date === picked && styles.dayPicked,
                ]}
              >
                <Icon
                  name={d.present ? 'check' : 'close'}
                  size={22}
                  strokeWidth={2.8}
                  color={d.present ? colors.white : colors.danger}
                />
              </Pressable>
            ))}
          </View>
          <View style={styles.foot}>
            {day ? (
              <Txt
                weight="semibold"
                style={{ color: day.present ? colors.teal : colors.danger }}
                accessibilityLiveRegion="polite"
              >
                {dayLabel(day.date)}
              </Txt>
            ) : (
              <View />
            )}
            <View
              style={styles.counts}
              accessibilityLabel={`حضر ${came} وغاب ${days.length - came}`}
            >
              <Icon
                name="check"
                size={16}
                strokeWidth={2.8}
                color={colors.teal}
              />
              <Txt weight="bold" style={{ color: colors.teal }}>
                {came}
              </Txt>
              <Icon
                name="close"
                size={16}
                strokeWidth={2.8}
                color={colors.danger}
              />
              <Txt weight="bold" style={{ color: colors.danger }}>
                {days.length - came}
              </Txt>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

function Arrow({
  icon,
  label,
  onPress,
}: {
  icon: 'back' | 'next';
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.arrow,
        { opacity: !onPress ? 0.35 : pressed ? 0.75 : 1 },
      ]}
    >
      <Icon name={icon} size={20} color={colors.teal} strokeWidth={2.4} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 18,
    gap: 16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  month: { fontSize: 17 },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  day: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPicked: { borderColor: colors.gold },
  foot: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  counts: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  empty: { fontSize: 14, color: colors.muted, textAlign: 'center' },
});
