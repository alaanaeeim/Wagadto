import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { BackButton } from '../components/BackButton';
import { BottomBar } from '../components/BottomBar';
import { Btn } from '../components/Btn';
import { LoadState } from '../components/LoadState';
import { Txt } from '../components/Txt';
import { fetchStages } from '../lib/classes';
import { dayLabel } from '../lib/dates';
import {
  fetchAttendance,
  fetchKids,
  lastMeeting,
  needFollowUp,
} from '../lib/kids';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

async function loadHome() {
  const [stages, kids, attendance] = await Promise.all([
    fetchStages(),
    fetchKids(),
    fetchAttendance(),
  ]);
  return {
    stages: stages.map(s => s.name).join('، '),
    kids: kids.length,
    last: lastMeeting(kids, attendance),
    followUp: needFollowUp(kids, attendance).length,
    classes: stages.flatMap(stage =>
      stage.classes.map(c => {
        const own = kids.filter(k => k.class_id === c.id);
        const ids = new Set(own.map(k => k.id));
        return {
          id: c.id,
          // The stage only matters when there is more than one.
          name: stages.length > 1 ? `${c.name} ${stage.name}` : c.name,
          servants: c.servants.join('، '),
          kids: own.length,
          last: lastMeeting(
            own,
            attendance.filter(r => ids.has(r.kid_id)),
          ),
        };
      }),
    ),
  };
}

export function AdminHomeScreen({ navigation }: ScreenProps<'AdminHome'>) {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { data, failed, reload } = useLoad(loadHome);
  // The owner opens this screen as a preview, so give them a way back.
  const canGoBack = navigation.canGoBack();
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.header, { paddingTop: 20 + insets.top }]}>
        <View style={styles.rowTop}>
          {canGoBack ? (
            <BackButton bg={colors.tealSoft} onPress={navigation.goBack} />
          ) : null}
          <View style={styles.headerText}>
            <Txt weight="bold" style={styles.hello} accessibilityRole="header">
              أهلًا يا {profile?.full_name}
            </Txt>
            {data ? (
              <Txt style={styles.sub}>
                {data.stages
                  ? `أمين مرحلة ${data.stages}`
                  : 'لسه مفيش مرحلة متحددة ليك'}
              </Txt>
            ) : null}
          </View>
          <Txt weight="verseBold" style={styles.brand}>
            وجدته
          </Txt>
        </View>
        {data ? (
          <View style={styles.rowBottom}>
            <View style={styles.gap2}>
              <Txt style={styles.sub}>
                {data.last
                  ? `حضور آخر لقاء، ${dayLabel(data.last.date)}`
                  : 'المخدومين'}
              </Txt>
              <Txt weight="bold" style={styles.big}>
                {data.last
                  ? `${data.last.present} من ${data.last.total}`
                  : data.kids}
              </Txt>
            </View>
            {data.followUp > 0 ? (
              <View style={styles.pill}>
                <Txt weight="semibold" style={styles.pillText}>
                  {data.followUp} محتاجين افتقاد
                </Txt>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {!data ? <LoadState failed={failed} onRetry={reload} /> : null}
        {data ? (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Txt weight="semibold" style={styles.cardTitle}>
                الفصول
              </Txt>
              <Txt style={styles.small}>حضور آخر لقاء</Txt>
            </View>
            {data.classes.length === 0 ? (
              <Txt style={styles.empty}>لسه مفيش فصول</Txt>
            ) : null}
            {data.classes.map(c => {
              const share = c.last ? c.last.present / c.last.total : 0;
              const low = !!c.last && share < 0.75;
              return (
                <View key={c.id} style={styles.classRow}>
                  <View style={styles.classHead}>
                    <Txt weight="semibold" style={styles.className}>
                      {c.name} <Txt style={styles.small}>{c.servants}</Txt>
                    </Txt>
                    <Txt
                      weight="semibold"
                      style={[
                        styles.classCount,
                        low && { color: colors.danger },
                      ]}
                    >
                      {c.last
                        ? `${c.last.present} من ${c.last.total}`
                        : `${c.kids} مخدوم`}
                    </Txt>
                  </View>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${Math.round(100 * share)}%`,
                          backgroundColor: low ? colors.warn : colors.teal,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
        <View style={styles.actions}>
          <Btn
            title="المخدومين"
            fontSize={15}
            style={styles.flex1}
            onPress={() => navigation.navigate('Kids')}
          />
          <Btn
            title="الفصول"
            variant="outline"
            fontSize={15}
            style={styles.flex1}
            onPress={() => navigation.navigate('Classes')}
          />
        </View>
      </ScrollView>
      <BottomBar
        tabs={[
          { label: 'الرئيسية', icon: 'home' },
          {
            label: 'الفصول',
            icon: 'book',
            onPress: () => navigation.navigate('Classes'),
          },
          {
            label: 'المخدومين',
            icon: 'people',
            onPress: () => navigation.navigate('Kids'),
          },
          { label: 'التقارير', icon: 'chart' },
          {
            label: 'حسابي',
            icon: 'person',
            onPress: () => navigation.navigate('Account'),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    backgroundColor: colors.teal,
    paddingHorizontal: 20,
    paddingBottom: 22,
    gap: 18,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  headerText: { flex: 1, gap: 4 },
  gap2: { gap: 2 },
  hello: { fontSize: 21, color: colors.white },
  sub: { fontSize: 14, color: colors.onTealMuted },
  brand: { fontSize: 28, lineHeight: 40, color: colors.gold },
  big: { fontSize: 30, color: colors.white },
  pill: {
    backgroundColor: colors.tealDark,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  pillText: { fontSize: 14, color: colors.white },
  body: { paddingTop: 16, paddingHorizontal: 20, paddingBottom: 16, gap: 14 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    paddingTop: 16,
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingBottom: 6,
  },
  cardTitle: { fontSize: 16 },
  small: { fontSize: 13, color: colors.muted },
  classRow: { paddingVertical: 9, gap: 8 },
  classHead: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  className: { fontSize: 15, flexShrink: 1 },
  empty: { paddingVertical: 12, color: colors.muted },
  classCount: { fontSize: 14 },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.line,
    overflow: 'hidden',
  },
  fill: { height: 8, borderRadius: 4 },
  actions: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
