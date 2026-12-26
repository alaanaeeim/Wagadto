import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { BackButton } from '../components/BackButton';
import { BottomBar } from '../components/BottomBar';
import { Btn } from '../components/Btn';
import { Txt } from '../components/Txt';
import { admin, classes } from '../data/mock';
import { comingSoon } from '../lib/comingSoon';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function AdminHomeScreen({ navigation }: ScreenProps<'AdminHome'>) {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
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
              أهلًا يا {profile?.full_name ?? admin.name}
            </Txt>
            <Txt style={styles.sub}>أمين مرحلة {admin.stage}</Txt>
          </View>
          <Txt weight="verseBold" style={styles.brand}>
            وجدته
          </Txt>
        </View>
        <View style={styles.rowBottom}>
          <View style={styles.gap2}>
            <Txt style={styles.sub}>حضور آخر لقاء</Txt>
            <Txt weight="bold" style={styles.big}>
              {admin.lastMeeting.present} من {admin.lastMeeting.total}
            </Txt>
          </View>
          <View style={styles.pill}>
            <Txt weight="semibold" style={styles.pillText}>
              {admin.needFollowUp} محتاجين افتقاد
            </Txt>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Txt weight="semibold" style={styles.cardTitle}>
              الفصول
            </Txt>
            <Txt style={styles.small}>حضروا من العدد كله</Txt>
          </View>
          {classes.map(c => {
            const low = c.present / c.total < 0.75;
            return (
              <View key={c.name} style={styles.classRow}>
                <View style={styles.classHead}>
                  <Txt weight="semibold" style={styles.className}>
                    {c.name} <Txt style={styles.small}>{c.servant}</Txt>
                  </Txt>
                  <Txt
                    weight="semibold"
                    style={[styles.classCount, low && { color: colors.danger }]}
                  >
                    {c.present} من {c.total}
                  </Txt>
                </View>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${Math.round((100 * c.present) / c.total)}%`,
                        backgroundColor: low ? colors.warn : colors.teal,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
        <View style={styles.actions}>
          <Btn
            title="إضافة خادم"
            fontSize={15}
            style={styles.flex1}
            onPress={comingSoon}
          />
          <Btn
            title="إضافة فصل"
            variant="outline"
            fontSize={15}
            style={styles.flex1}
            onPress={comingSoon}
          />
        </View>
      </ScrollView>
      <BottomBar
        tabs={[
          { label: 'الرئيسية', icon: 'home' },
          { label: 'الفصول', icon: 'book' },
          { label: 'الخدام', icon: 'people' },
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
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  className: { fontSize: 15 },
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
