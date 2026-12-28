import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { BottomBar } from '../components/BottomBar';
import { Icon, IconName } from '../components/Icon';
import { SignOutButton } from '../components/SignOutButton';
import { Txt } from '../components/Txt';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

const MANAGE: {
  title: string;
  note: string;
  icon: IconName;
  screen: 'Kids' | 'Recognize' | 'Classes';
}[] = [
  {
    title: 'المخدومين',
    note: 'كل مرحلة وفصل بمخدومينه',
    icon: 'person',
    screen: 'Kids',
  },
  {
    title: 'غياب النهارده',
    note: 'بالكاميرا أو بإيدك',
    icon: 'camera',
    screen: 'Recognize',
  },
  {
    title: 'المراحل والخدام',
    note: 'كل مرحلة بفصولها وخدامها',
    icon: 'book',
    screen: 'Classes',
  },
];

export function SuperAdminHomeScreen({
  navigation,
}: ScreenProps<'SuperAdminHome'>) {
  const insets = useSafeAreaInsets();
  const { profile, session } = useAuth();

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.header, { paddingTop: 20 + insets.top }]}>
          <View style={styles.rowTop}>
            <View style={styles.gap4}>
              <Txt
                weight="bold"
                style={styles.hello}
                accessibilityRole="header"
              >
                أهلًا يا {profile?.full_name}
              </Txt>
              <Txt style={styles.sub}>{session?.user.email}</Txt>
            </View>
            <View style={styles.headerEnd}>
              <Txt weight="verseBold" style={styles.brand}>
                وجدته
              </Txt>
              <SignOutButton />
            </View>
          </View>
          <View style={styles.roleBadge}>
            <Icon name="shield" size={18} color={colors.ink} />
            <Txt weight="semibold" style={styles.roleText}>
              مدير التطبيق
            </Txt>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.card}>
            <Txt weight="semibold" style={styles.cardTitle}>
              إدارة التطبيق
            </Txt>
            {MANAGE.map((item, i) => (
              <Pressable
                key={item.screen}
                accessibilityRole="button"
                onPress={() => navigation.navigate(item.screen)}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && styles.divider,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.rowIcon}>
                  <Icon name={item.icon} size={22} color={colors.teal} />
                </View>
                <View style={styles.rowText}>
                  <Txt weight="semibold" style={styles.rowTitle}>
                    {item.title}
                  </Txt>
                  <Txt style={styles.small}>{item.note}</Txt>
                </View>
              </Pressable>
            ))}
          </View>

          <View style={styles.card}>
            <Txt weight="semibold" style={styles.cardTitle}>
              معاينة الشاشات
            </Txt>
            <Txt style={styles.small}>
              شوف التطبيق زي ما الخدام وأمناء المراحل هيشوفوه
            </Txt>
            <View style={styles.previews}>
              <PreviewButton
                title="داشبورد الخادم"
                onPress={() => navigation.navigate('ServantHome')}
              />
              <PreviewButton
                title="داشبورد أمين المرحلة"
                onPress={() => navigation.navigate('AdminHome')}
              />
            </View>
          </View>
        </View>
      </ScrollView>
      <BottomBar
        tabs={[
          { label: 'الرئيسية', icon: 'home' },
          {
            label: 'المخدومين',
            icon: 'people',
            onPress: () => navigation.navigate('Kids'),
          },
          {
            label: 'العيد',
            icon: 'gift',
            onPress: () => navigation.navigate('Feast'),
          },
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

function PreviewButton({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.preview, pressed && styles.pressed]}
    >
      <Icon name="eye" size={20} color={colors.teal} />
      <Txt weight="semibold" style={styles.previewText}>
        {title}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 24 },
  header: {
    backgroundColor: colors.teal,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 16,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  gap4: { gap: 2, flexShrink: 1 },
  hello: { fontSize: 21, color: colors.white },
  sub: { fontSize: 13, color: colors.onTealMuted },
  headerEnd: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brand: { fontSize: 28, lineHeight: 40, color: colors.gold },
  roleBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  roleText: { fontSize: 14 },
  body: { paddingTop: 16, paddingHorizontal: 20, gap: 14 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 18,
    gap: 10,
  },
  cardTitle: { fontSize: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15 },
  small: { fontSize: 13, color: colors.muted },
  previews: { gap: 10, marginTop: 4 },
  preview: {
    height: 52,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.teal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  previewText: { fontSize: 15, color: colors.teal },
  pressed: { opacity: 0.75 },
});
