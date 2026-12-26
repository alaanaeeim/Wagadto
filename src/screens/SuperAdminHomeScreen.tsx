import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { Icon, IconName } from '../components/Icon';
import { Txt } from '../components/Txt';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

// What the owner will manage; each opens once its phase is built.
const MANAGE: { title: string; note: string; icon: IconName }[] = [
  {
    title: 'المراحل والفصول',
    note: 'ابتدائي، إعدادي، ثانوي وفصولهم',
    icon: 'book',
  },
  { title: 'أمناء المراحل', note: 'تعيين أمين لكل مرحلة', icon: 'shield' },
  { title: 'الخدام', note: 'حسابات الخدام وفصولهم', icon: 'people' },
];

export function SuperAdminHomeScreen({
  navigation,
}: ScreenProps<'SuperAdminHome'>) {
  const insets = useSafeAreaInsets();
  const { profile, session, signOut } = useAuth();

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}>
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
            <Txt weight="verseBold" style={styles.brand}>
              وجدته
            </Txt>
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
              <View
                key={item.title}
                style={[styles.row, i > 0 && styles.divider]}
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
                <View style={styles.soon}>
                  <Txt weight="medium" style={styles.soonText}>
                    قريبًا
                  </Txt>
                </View>
              </View>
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

          <Pressable
            accessibilityRole="button"
            onPress={signOut}
            style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
          >
            <Icon name="logout" size={20} color={colors.danger} />
            <Txt weight="semibold" style={styles.signOutText}>
              تسجيل خروج
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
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
  soon: {
    backgroundColor: colors.neutralButton,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  soonText: { fontSize: 12, color: colors.muted },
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
  signOut: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.danger,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signOutText: { fontSize: 15, color: colors.danger },
  pressed: { opacity: 0.75 },
});
