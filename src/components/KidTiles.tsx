import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Kid } from '../lib/kids';
import { colors } from '../theme';
import { Icon } from './Icon';
import { KidPhoto } from './KidPhoto';
import { Txt } from './Txt';

/** A row of kids to pick from, with their photos and full names. */
export function KidTiles({
  kids,
  present,
  onPress,
}: {
  kids: Kid[];
  /** Kids already recorded today get a check mark. */
  present?: Set<string>;
  onPress: (kid: Kid) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}
    >
      {kids.map(kid => {
        const here = present?.has(kid.id) ?? false;
        return (
          <Pressable
            key={kid.id}
            accessibilityRole="button"
            accessibilityLabel={
              here ? `${kid.full_name}، متسجل حاضر` : kid.full_name
            }
            onPress={() => onPress(kid)}
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          >
            <View>
              <KidPhoto
                name={kid.full_name}
                uri={kid.photoUrl}
                letterSize={32}
                style={styles.photo}
              />
              {here ? (
                <View style={styles.badge}>
                  <Icon
                    name="check"
                    size={14}
                    color={colors.white}
                    strokeWidth={3}
                  />
                </View>
              ) : null}
            </View>
            <Txt weight="semibold" style={styles.name} numberOfLines={2}>
              {kid.full_name}
            </Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10 },
  tile: {
    width: 112,
    padding: 8,
    gap: 6,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  photo: { width: 88, height: 88, borderRadius: 14 },
  badge: {
    position: 'absolute',
    top: 4,
    end: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 13, textAlign: 'center' },
  pressed: { opacity: 0.75 },
});
