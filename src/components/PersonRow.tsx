import { Pressable, StyleSheet, View } from 'react-native';
import { roleLabel } from '../auth/roles';
import type { Person } from '../lib/classes';
import { colors } from '../theme';
import { Icon } from './Icon';
import { KidPhoto } from './KidPhoto';
import { Txt } from './Txt';

/** A servant or stage admin with where they serve, null if nowhere yet. */
export function PersonRow({
  person,
  places,
  onPress,
}: {
  person: Person;
  places: string | null;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {person.photoUrl ? (
        <KidPhoto
          name={person.full_name}
          uri={person.photoUrl}
          style={styles.icon}
        />
      ) : (
        <View style={styles.icon}>
          <Icon
            name={person.role === 'stage_admin' ? 'shield' : 'person'}
            size={22}
            color={colors.teal}
          />
        </View>
      )}
      <View style={styles.text}>
        <Txt weight="semibold" style={styles.name}>
          {person.full_name}
        </Txt>
        <Txt style={[styles.small, !places && styles.missing]}>
          {roleLabel[person.role]} · {places ?? 'لسه متحددش مكانه'}
        </Txt>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.white,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 16 },
  small: { fontSize: 13, color: colors.muted },
  missing: { color: colors.danger },
  pressed: { opacity: 0.75 },
});
