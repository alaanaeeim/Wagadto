import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { comingSoon } from '../lib/comingSoon';
import { colors } from '../theme';
import { Icon, IconName } from './Icon';
import { Txt } from './Txt';

export type Tab = { label: string; icon: IconName; onPress?: () => void };

/**
 * Bottom navigation bar of the dashboards. The first tab is the current
 * screen; a tab without onPress has no screen yet and says so.
 */
export function BottomBar({ tabs }: { tabs: Tab[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: 8 + insets.bottom }]}>
      {tabs.map((tab, i) => {
        const active = i === 0;
        const color = active ? colors.teal : colors.muted;
        return (
          <Pressable
            key={tab.label}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: active }}
            onPress={active ? undefined : tab.onPress ?? comingSoon}
            style={styles.tab}
          >
            <View style={[styles.iconWrap, active && styles.iconActive]}>
              <Icon
                name={tab.icon}
                size={22}
                color={color}
                strokeWidth={active ? 2.2 : 1.8}
              />
            </View>
            <Txt
              weight={active ? 'bold' : 'medium'}
              style={[styles.label, { color }]}
            >
              {tab.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  tab: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconWrap: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActive: { backgroundColor: colors.mint },
  label: { fontSize: 12 },
});
