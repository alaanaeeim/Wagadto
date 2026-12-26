import {
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { BackButton } from '../components/BackButton';
import { BottomBar } from '../components/BottomBar';
import { Icon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { absentKids, kids, lastMeeting, servant, today } from '../data/mock';
import { comingSoon } from '../lib/comingSoon';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function ServantHomeScreen({ navigation }: ScreenProps<'ServantHome'>) {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  // The owner opens this screen as a preview, so give them a way back.
  const canGoBack = navigation.canGoBack();
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.header, { paddingTop: 20 + insets.top }]}>
          {canGoBack ? (
            <BackButton bg={colors.tealSoft} onPress={navigation.goBack} />
          ) : null}
          <View style={styles.headerText}>
            <Txt weight="bold" style={styles.hello} accessibilityRole="header">
              أهلًا يا {profile?.full_name ?? servant.name}
            </Txt>
            <Txt style={styles.sub}>
              خادم {servant.className}، {servant.kidsCount} مخدوم
            </Txt>
          </View>
          <Txt weight="verseBold" style={styles.brand}>
            وجدته
          </Txt>
        </View>

        <View style={styles.body}>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Recognize')}
            style={({ pressed }) => [
              styles.takeAttendance,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.takeText}>
              <Txt weight="bold" style={styles.takeTitle}>
                خد غياب النهارده
              </Txt>
              <Txt style={styles.takeDate}>{today}</Txt>
            </View>
            <Icon
              name="camera"
              size={34}
              color={colors.ink}
              strokeWidth={1.9}
            />
          </Pressable>

          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Txt weight="semibold" style={styles.cardTitle}>
                آخر لقاء
              </Txt>
              <Txt style={styles.small}>{lastMeeting.date}</Txt>
            </View>
            <View style={styles.bar}>
              <View
                style={[
                  styles.barPart,
                  { flex: lastMeeting.present, backgroundColor: colors.teal },
                ]}
              />
              <View
                style={[
                  styles.barPart,
                  { flex: lastMeeting.absent, backgroundColor: colors.warn },
                ]}
              />
            </View>
            <View style={styles.rowBetween}>
              <Txt
                weight="semibold"
                style={[styles.count, { color: colors.teal }]}
              >
                {lastMeeting.present} حضروا
              </Txt>
              <Txt
                weight="semibold"
                style={[styles.count, { color: colors.danger }]}
              >
                {lastMeeting.absent} غابوا
              </Txt>
            </View>
          </View>

          <View style={[styles.card, styles.followCard]}>
            <Txt weight="semibold" style={styles.cardTitle}>
              محتاجين تسأل عليهم
            </Txt>
            {absentKids.map(k => (
              <View key={k.name} style={styles.absentRow}>
                <View style={styles.absentLetter}>
                  <Txt weight="bold" style={styles.absentLetterText}>
                    {k.name[0]}
                  </Txt>
                </View>
                <View style={styles.absentText}>
                  <Txt weight="semibold" style={styles.absentName}>
                    {k.name}
                  </Txt>
                  <Txt style={styles.small}>{k.note}</Txt>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`اتصال بأهل ${k.name.split(' ')[0]}`}
                  onPress={() =>
                    k.phone ? Linking.openURL(`tel:${k.phone}`) : comingSoon()
                  }
                  style={({ pressed }) => [
                    styles.callBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Icon name="phone" size={20} color={colors.white} />
                </Pressable>
              </View>
            ))}
          </View>

          <View style={[styles.card, styles.kidsCard]}>
            <View style={styles.rowBetween}>
              <Txt weight="semibold" style={styles.cardTitle}>
                المخدومين
              </Txt>
              <Pressable
                accessibilityRole="button"
                onPress={comingSoon}
                hitSlop={12}
              >
                <Txt weight="semibold" style={styles.link}>
                  شوف الكل
                </Txt>
              </Pressable>
            </View>
            <View style={styles.kidsGrid}>
              <View style={styles.kidCell}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="إضافة مخدوم جديد"
                  onPress={() => navigation.navigate('Capture')}
                  style={({ pressed }) => [
                    styles.addKid,
                    pressed && styles.pressed,
                  ]}
                >
                  <Icon name="plus" color={colors.teal} strokeWidth={2.6} />
                </Pressable>
                <Txt
                  weight="semibold"
                  style={[styles.kidName, { color: colors.teal }]}
                >
                  إضافة
                </Txt>
              </View>
              {kids.map(name => (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  onPress={() => navigation.navigate('KidDetails')}
                  style={styles.kidCell}
                >
                  <View style={styles.kidAvatar}>
                    <Txt weight="bold" style={styles.kidLetter}>
                      {name[0]}
                    </Txt>
                  </View>
                  <Txt style={styles.kidName}>{name}</Txt>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
      <BottomBar
        tabs={[
          { label: 'الرئيسية', icon: 'home' },
          { label: 'المخدومين', icon: 'people' },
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
  scroll: { paddingBottom: 16 },
  header: {
    backgroundColor: colors.teal,
    paddingHorizontal: 20,
    paddingBottom: 68,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: { flex: 1, gap: 4 },
  hello: { fontSize: 21, color: colors.white },
  sub: { fontSize: 14, color: colors.onTealMuted },
  brand: { fontSize: 28, lineHeight: 40, color: colors.gold },
  body: { marginTop: -48, paddingHorizontal: 20, gap: 13 },
  takeAttendance: {
    height: 84,
    borderRadius: 22,
    backgroundColor: colors.gold,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  takeText: { gap: 4 },
  takeTitle: { fontSize: 19 },
  takeDate: { fontSize: 13 },
  pressed: { opacity: 0.75 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    paddingVertical: 15,
    paddingHorizontal: 18,
    gap: 11,
  },
  followCard: { paddingBottom: 6, gap: 0 },
  kidsCard: { gap: 12 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 15 },
  small: { fontSize: 13, color: colors.muted },
  bar: { flexDirection: 'row', gap: 4, height: 12 },
  barPart: { borderRadius: 6 },
  count: { fontSize: 15 },
  absentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
  },
  absentLetter: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  absentLetterText: { fontSize: 17, color: colors.danger },
  absentText: { flex: 1, gap: 3 },
  absentName: { fontSize: 15 },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: { fontSize: 14, color: colors.teal },
  kidsGrid: { flexDirection: 'row', gap: 8 },
  kidCell: { flex: 1, alignItems: 'center', gap: 6 },
  addKid: {
    width: 52,
    height: 52,
    borderRadius: 17,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kidAvatar: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kidLetter: { fontSize: 19, color: colors.teal },
  kidName: { fontSize: 13 },
});
