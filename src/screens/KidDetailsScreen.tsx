import {
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KidPortrait } from '../components/Art';
import { BackButton } from '../components/BackButton';
import { Btn } from '../components/Btn';
import { Icon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { kid } from '../data/mock';
import { comingSoon } from '../lib/comingSoon';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function KidDetailsScreen({ navigation }: ScreenProps<'KidDetails'>) {
  const insets = useSafeAreaInsets();
  const attended = kid.attendance.filter(d => d.present).length;
  const call = (phone: string) =>
    Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.header, { paddingTop: 20 + insets.top }]}>
          <BackButton bg={colors.tealSoft} onPress={navigation.goBack} />
          <Txt weight="semibold" style={styles.headerTitle}>
            تفاصيل المخدوم
          </Txt>
          <Btn
            title="تعديل"
            height={44}
            fontSize={14}
            weight="medium"
            style={styles.editBtn}
            onPress={comingSoon}
          />
        </View>

        <View style={styles.body}>
          <View style={[styles.card, styles.profile]}>
            <KidPortrait />
            <View style={styles.profileText}>
              <Txt weight="bold" style={styles.name} accessibilityRole="header">
                {kid.name}
              </Txt>
              <View style={styles.classTag}>
                <Txt weight="semibold" style={styles.classTagText}>
                  {kid.className}
                </Txt>
              </View>
              <Txt style={styles.small}>
                {kid.savedPhotos} صور محفوظة للتعرف
              </Txt>
            </View>
          </View>

          <View style={[styles.card, styles.phones]}>
            {[
              {
                label: 'تليفون ولي الأمر (الأم)',
                phone: kid.parentPhone,
                a11y: 'اتصال بولي الأمر',
                strong: true,
              },
              {
                label: 'تليفون المخدوم',
                phone: kid.phone,
                a11y: 'اتصال بالمخدوم',
                strong: false,
              },
            ].map((p, i) => (
              <View
                key={p.label}
                style={[styles.phoneRow, i === 0 && styles.divider]}
              >
                <View style={styles.gap4}>
                  <Txt style={styles.small}>{p.label}</Txt>
                  <Txt weight="semibold" style={styles.phone}>
                    {p.phone}
                  </Txt>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={p.a11y}
                  onPress={() => call(p.phone)}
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

          <View style={[styles.card, styles.history]}>
            <View style={styles.rowBetween}>
              <Txt weight="semibold" style={styles.cardTitle}>
                آخر {kid.attendance.length} لقاءات
              </Txt>
              <Txt style={styles.muted14}>
                حضر {attended} من {kid.attendance.length}
              </Txt>
            </View>
            <View style={styles.days}>
              {kid.attendance.map(d => (
                <View key={d.date} style={styles.day}>
                  <View
                    accessibilityLabel={d.present ? 'حضر' : 'غاب'}
                    style={[
                      styles.dayBox,
                      {
                        backgroundColor: d.present
                          ? colors.teal
                          : colors.dangerBg,
                      },
                    ]}
                  >
                    <Icon
                      name={d.present ? 'check' : 'close'}
                      size={20}
                      strokeWidth={2.8}
                      color={d.present ? colors.white : colors.danger}
                    />
                  </View>
                  <Txt style={styles.dayDate}>{d.date}</Txt>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 28 + insets.bottom }]}>
        <Btn
          title="تسجيل حضور"
          style={styles.flex1}
          onPress={() =>
            navigation.navigate('Present', { name: kid.firstName })
          }
        />
        <Btn
          title="تجديد الصور"
          variant="outline"
          style={styles.flex1}
          onPress={() => navigation.navigate('Capture')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 8 },
  header: {
    backgroundColor: colors.teal,
    paddingHorizontal: 20,
    paddingBottom: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 17, color: colors.white },
  editBtn: { backgroundColor: colors.tealSoft, borderRadius: 14 },
  body: { marginTop: -52, paddingHorizontal: 20, gap: 14 },
  card: { backgroundColor: colors.white, borderRadius: 22 },
  profile: { padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 },
  profileText: { gap: 8, flexShrink: 1, alignItems: 'flex-start' },
  name: { fontSize: 21 },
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
  divider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  gap4: { gap: 4, alignItems: 'flex-start' },
  phone: { fontSize: 17, writingDirection: 'ltr' },
  callBtn: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  history: { padding: 18, gap: 16 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 16 },
  muted14: { fontSize: 14, color: colors.muted },
  days: { flexDirection: 'row', gap: 8 },
  day: { flex: 1, alignItems: 'center', gap: 7 },
  dayBox: {
    alignSelf: 'stretch',
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayDate: { fontSize: 12, color: colors.muted },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    paddingHorizontal: 20,
    backgroundColor: colors.bg,
  },
  flex1: { flex: 1 },
});
