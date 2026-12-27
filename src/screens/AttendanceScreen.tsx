import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../components/Btn';
import { ClassFilter } from '../components/ClassFilter';
import { Icon } from '../components/Icon';
import { KidPhoto } from '../components/KidPhoto';
import { LoadState } from '../components/LoadState';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchInput } from '../components/SearchInput';
import { Txt } from '../components/Txt';
import { dayLabel, todayISO } from '../lib/dates';
import {
  ALL_KIDS,
  fetchKids,
  fetchPresentIds,
  matches,
  setStatus,
} from '../lib/kids';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';
import { showProblem } from '../lib/dialog';

/**
 * Today's attendance: compare each kid with the saved photo and tap it to
 * record them present. Tapping again undoes it.
 */
export function AttendanceScreen({ navigation }: ScreenProps<'Attendance'>) {
  const insets = useSafeAreaInsets();
  // Fixed when the screen opens, so a meeting past midnight stays one day.
  const [date] = useState(todayISO);
  const load = useCallback(async () => {
    const [kids, present] = await Promise.all([
      fetchKids(),
      fetchPresentIds(date),
    ]);
    return { kids, present };
  }, [date]);
  const { data, setData, failed, reload } = useLoad(load);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(ALL_KIDS);
  const saving = useRef(new Set<string>());

  const mark = (id: string, present: boolean) =>
    setData(prev => {
      if (!prev) {
        return prev;
      }
      const next = new Set(prev.present);
      if (present) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return { ...prev, present: next };
    });

  const toggle = async (id: string, present: boolean) => {
    if (saving.current.has(id)) {
      return;
    }
    saving.current.add(id);
    mark(id, present);
    try {
      await setStatus(id, date, present || null);
    } catch (e) {
      console.warn('Saving attendance failed', e);
      mark(id, !present);
      showProblem('متسجلش');
    } finally {
      saving.current.delete(id);
    }
  };

  // The badge counts the chosen class, whatever is typed in the search.
  const group = data?.kids.filter(k => matches(k, filter)) ?? [];
  const shown = group.filter(k => k.full_name.includes(search.trim()));
  const recorded = group.filter(k => data?.present.has(k.id)).length;

  return (
    <View style={styles.root}>
      <ScreenHeader
        title="غياب النهارده"
        subtitle={dayLabel(date)}
        onBack={navigation.goBack}
        end={
          data ? (
            <View
              style={styles.badge}
              accessibilityLabel={`حضر ${recorded} من ${group.length}`}
            >
              <Txt weight="bold">
                {`\u2066${recorded} / ${group.length}\u2069`}
              </Txt>
            </View>
          ) : undefined
        }
      />
      {data ? (
        <FlatList
          data={shown}
          extraData={data.present}
          numColumns={2}
          keyExtractor={k => k.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          columnWrapperStyle={styles.columns}
          ListHeaderComponent={
            <View style={styles.filters}>
              <SearchInput value={search} onChangeText={setSearch} />
              <ClassFilter
                kids={data.kids}
                value={filter}
                onChange={setFilter}
              />
            </View>
          }
          ListEmptyComponent={
            <Txt style={styles.empty}>
              {data.kids.length > 0
                ? 'مفيش حد بالاسم ده'
                : 'ضيف المخدومين الأول عشان تاخد الغياب'}
            </Txt>
          }
          renderItem={({ item }) => {
            const present = data.present.has(item.id);
            return (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={item.full_name}
                accessibilityState={{ checked: present }}
                onPress={() => toggle(item.id, !present)}
                style={({ pressed }) => [
                  styles.tile,
                  present && styles.tilePresent,
                  pressed && styles.pressed,
                ]}
              >
                <KidPhoto
                  name={item.full_name}
                  uri={item.photoUrl}
                  letterSize={48}
                  style={styles.photo}
                />
                <Txt weight="semibold" style={styles.name} numberOfLines={2}>
                  {item.full_name}
                </Txt>
                <View style={styles.status}>
                  {present ? (
                    <Icon
                      name="check"
                      size={18}
                      color={colors.teal}
                      strokeWidth={2.8}
                    />
                  ) : null}
                  <Txt
                    weight={present ? 'semibold' : 'regular'}
                    style={[
                      styles.statusText,
                      present && { color: colors.teal },
                    ]}
                  >
                    {present ? 'حاضر' : 'دوس لو حاضر'}
                  </Txt>
                </View>
              </Pressable>
            );
          }}
        />
      ) : (
        <View style={styles.flex1}>
          <LoadState failed={failed} onRetry={reload} />
        </View>
      )}
      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        <Btn title="إنهاء الغياب" onPress={navigation.goBack} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex1: { flex: 1 },
  badge: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.gold,
    justifyContent: 'center',
  },
  list: { padding: 20, gap: 12 },
  filters: { gap: 12 },
  columns: { gap: 12 },
  tile: {
    flex: 1,
    // Keeps a lone tile in the last row at half width.
    maxWidth: '48.5%',
    padding: 10,
    gap: 6,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: colors.white,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  tilePresent: { borderColor: colors.teal, backgroundColor: colors.mint },
  photo: { width: '100%', aspectRatio: 1, borderRadius: 15 },
  name: { fontSize: 15, textAlign: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusText: { fontSize: 13, color: colors.muted },
  empty: {
    padding: 24,
    fontSize: 15,
    color: colors.muted,
    textAlign: 'center',
  },
  footer: { paddingTop: 12, paddingHorizontal: 20 },
  pressed: { opacity: 0.75 },
});
