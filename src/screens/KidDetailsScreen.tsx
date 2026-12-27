import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { AttendanceMonth } from '../components/AttendanceMonth';
import { BackButton } from '../components/BackButton';
import { Icon, IconName } from '../components/Icon';
import { KidPhoto } from '../components/KidPhoto';
import { LoadState } from '../components/LoadState';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import {
  addMonths,
  ageLabel,
  fullDate,
  monthOf,
  todayISO,
  toISODate,
} from '../lib/dates';
import {
  className,
  deleteKid,
  fetchKid,
  fetchMonth,
  fetchStatus,
  kidDays,
  setStatus,
} from '../lib/kids';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';
import { showDialog, showProblem } from '../lib/dialog';

export function KidDetailsScreen({
  navigation,
  route,
}: ScreenProps<'KidDetails'>) {
  const insets = useSafeAreaInsets();
  const { id } = route.params;
  const [today] = useState(todayISO);
  const [month, setMonth] = useState(() => monthOf(today));
  const load = useCallback(async () => {
    const [kid, status] = await Promise.all([
      fetchKid(id),
      fetchStatus(id, today),
    ]);
    return { kid, status };
  }, [id, today]);
  const { data, setData, failed, reload } = useLoad(load);
  // Meeting days are those of the kid's class, known once the kid is loaded.
  const classId = data?.kid.class_id;
  const loadMonth = useCallback(
    async () =>
      classId === undefined
        ? null
        : { month, rows: await fetchMonth(month, classId) },
    [month, classId],
  );
  const attendance = useLoad(loadMonth);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { profile } = useAuth();

  const call = (phone: string) => Linking.openURL(`tel:${phone}`);

  // Tapping the chosen one again clears it.
  const markToday = async (present: boolean) => {
    if (!data || saving) {
      return;
    }
    const before = data.status;
    const next = before === present ? null : present;
    const show = (status: boolean | null) =>
      setData(prev => prev && { ...prev, status });
    setSaving(true);
    show(next);
    try {
      await setStatus(id, today, next);
      attendance.reload();
    } catch (e) {
      console.warn('Saving attendance failed', e);
      show(before);
      showProblem('متسجلش');
    } finally {
      setSaving(false);
    }
  };

  if (!data) {
    return (
      <View style={styles.root}>
        <ScreenHeader title="تفاصيل المخدوم" onBack={navigation.goBack} />
        <LoadState failed={failed} onRetry={reload} />
      </View>
    );
  }

  const { kid, status } = data;

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteKid(id);
      navigation.goBack();
    } catch (e) {
      console.warn('Deleting kid failed', e);
      setDeleting(false);
      showProblem('متمسحش');
    }
  };

  const confirmDelete = () => {
    if (deleting) {
      return;
    }
    showDialog({
      title: `تمسح ${kid.full_name}؟`,
      message:
        'بياناته وصورته وكل حضوره وغيابه هيتمسحوا خالص، ومش هينفع يرجعوا.',
      icon: 'trash',
      tone: 'danger',
      actions: [
        { title: 'امسح', kind: 'danger', onPress: remove },
        { title: 'إلغاء', kind: 'cancel' },
      ],
    });
  };

  // Until the chosen month arrives, the old one's data is still here.
  const loaded = attendance.data?.month === month ? attendance.data.rows : null;
  // Today's mark comes from the buttons above, so both always agree.
  const rows =
    loaded && month === monthOf(today)
      ? [
          ...loaded.filter(r => r.kid_id !== id || r.meeting_date !== today),
          ...(status === null
            ? []
            : [{ kid_id: id, meeting_date: today, present: status }]),
        ]
      : loaded;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}>
        <View style={[styles.header, { paddingTop: 20 + insets.top }]}>
          <BackButton bg={colors.tealSoft} onPress={navigation.goBack} />
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="تعديل البيانات"
              onPress={() => navigation.navigate('KidForm', { kid })}
              style={({ pressed }) => [
                styles.headerBtn,
                pressed && styles.pressed,
              ]}
            >
              <Icon name="edit" size={21} color={colors.white} />
            </Pressable>
            {profile?.role === 'super_admin' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="حذف المخدوم"
                onPress={confirmDelete}
                style={({ pressed }) => [
                  styles.headerBtn,
                  styles.deleteBtn,
                  pressed && styles.pressed,
                ]}
              >
                {deleting ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Icon name="trash" size={21} color={colors.white} />
                )}
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={styles.body}>
          <View style={[styles.card, styles.profile]}>
            <KidPhoto
              name={kid.full_name}
              uri={kid.photoUrl}
              letterSize={40}
              style={styles.photo}
            />
            <View style={styles.profileText}>
              <Txt weight="bold" style={styles.name} accessibilityRole="header">
                {kid.full_name}
              </Txt>
              <View style={styles.tags}>
                {[
                  className(kid),
                  kid.birth_date ? ageLabel(kid.birth_date) : null,
                ].map(tag =>
                  tag ? (
                    <View key={tag} style={styles.classTag}>
                      <Txt weight="semibold" style={styles.classTagText}>
                        {tag}
                      </Txt>
                    </View>
                  ) : null,
                )}
              </View>
              {kid.birth_date ? (
                <View
                  style={styles.birth}
                  accessible
                  accessibilityLabel={`تاريخ الميلاد ${fullDate(
                    kid.birth_date,
                  )}`}
                >
                  <Icon name="cake" size={18} color={colors.goldDeep} />
                  <Txt style={styles.small}>{fullDate(kid.birth_date)}</Txt>
                </View>
              ) : null}
            </View>
          </View>

          <View style={[styles.card, styles.today]}>
            <Txt weight="semibold" style={styles.cardTitle}>
              النهارده
            </Txt>
            <View style={styles.marks}>
              <MarkButton
                title="حاضر"
                icon="check"
                color={colors.teal}
                chosen={status === true}
                onPress={() => markToday(true)}
              />
              <MarkButton
                title="غايب"
                icon="close"
                color={colors.danger}
                chosen={status === false}
                onPress={() => markToday(false)}
              />
            </View>
          </View>

          <View style={[styles.card, styles.phones]}>
            {[
              {
                icon: 'home' as const,
                label: 'تليفون الأسرة',
                phone: kid.family_phone,
                a11y: 'اتصال بالأسرة',
                strong: true,
              },
              {
                icon: 'person' as const,
                label: 'تليفون المخدوم',
                phone: kid.phone,
                a11y: 'اتصال بالمخدوم',
                strong: false,
              },
            ]
              .filter(p => p.phone)
              .map((p, i) => (
                <View
                  key={p.label}
                  style={[styles.phoneRow, i > 0 && styles.divider]}
                >
                  <View
                    style={styles.phoneInfo}
                    accessible
                    accessibilityLabel={`${p.label} ${p.phone}`}
                  >
                    <Icon name={p.icon} size={22} color={colors.teal} />
                    <Txt weight="semibold" style={styles.phone}>
                      {p.phone}
                    </Txt>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={p.a11y}
                    onPress={() => call(p.phone ?? '')}
                    style={({ pressed }) => [
                      styles.callBtn,
                      {
                        backgroundColor: p.strong ? colors.teal : colors.mint,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Icon
                      name="phone"
                      size={21}
                      color={p.strong ? colors.white : colors.teal}
                    />
                  </Pressable>
                </View>
              ))}
          </View>

          <AttendanceMonth
            month={month}
            days={rows && kidDays(kid, rows)}
            failed={attendance.failed}
            onRetry={attendance.reload}
            onPrevious={
              month > monthOf(toISODate(new Date(kid.created_at)))
                ? () => setMonth(addMonths(month, -1))
                : undefined
            }
            onNext={
              month < monthOf(today)
                ? () => setMonth(addMonths(month, 1))
                : undefined
            }
          />
        </View>
      </ScrollView>
    </View>
  );
}

function MarkButton({
  title,
  icon,
  color,
  chosen,
  onPress,
}: {
  title: string;
  icon: IconName;
  color: string;
  chosen: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected: chosen }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.mark,
        { borderColor: color, opacity: pressed ? 0.75 : 1 },
        chosen && { backgroundColor: color },
      ]}
    >
      <Icon
        name={icon}
        size={24}
        color={chosen ? colors.white : color}
        strokeWidth={2.8}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    backgroundColor: colors.teal,
    paddingHorizontal: 20,
    paddingBottom: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: { backgroundColor: colors.signOut },
  pressed: { opacity: 0.75 },
  body: { marginTop: -52, paddingHorizontal: 20, gap: 14 },
  card: { backgroundColor: colors.white, borderRadius: 22 },
  profile: { padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 },
  profileText: { gap: 8, flexShrink: 1, alignItems: 'flex-start' },
  photo: { width: 96, height: 112, borderRadius: 18 },
  name: { fontSize: 21 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  classTag: {
    backgroundColor: colors.mint,
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  classTagText: { fontSize: 13, color: colors.teal },
  small: { fontSize: 13, color: colors.muted },
  phones: { paddingVertical: 4, paddingHorizontal: 18 },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  phoneInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  birth: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  phone: { fontSize: 17, writingDirection: 'ltr' },
  callBtn: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 16 },
  today: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  marks: { flexDirection: 'row', gap: 10 },
  mark: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
