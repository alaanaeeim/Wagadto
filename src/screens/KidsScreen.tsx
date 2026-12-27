import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../components/Btn';
import { KidPhoto } from '../components/KidPhoto';
import { LoadState } from '../components/LoadState';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchInput } from '../components/SearchInput';
import { Txt } from '../components/Txt';
import { ageLabel } from '../lib/dates';
import { fetchKids } from '../lib/kids';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function KidsScreen({ navigation }: ScreenProps<'Kids'>) {
  const insets = useSafeAreaInsets();
  const { data: kids, failed, reload } = useLoad(fetchKids);
  const [search, setSearch] = useState('');
  const shown = kids?.filter(k => k.full_name.includes(search.trim()));

  return (
    <View style={styles.root}>
      <ScreenHeader
        title="المخدومين"
        subtitle={kids ? `${kids.length} مخدوم` : undefined}
        onBack={navigation.goBack}
      />
      {shown ? (
        <FlatList
          data={shown}
          keyExtractor={k => k.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <SearchInput value={search} onChangeText={setSearch} />
          }
          ListEmptyComponent={
            <Txt style={styles.empty}>
              {search.trim() ? 'مفيش حد بالاسم ده' : 'لسه مفيش مخدومين متسجلين'}
            </Txt>
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('KidDetails', { id: item.id })}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <KidPhoto
                name={item.full_name}
                uri={item.photoUrl}
                style={styles.photo}
              />
              <View style={styles.text}>
                <Txt weight="semibold" style={styles.name}>
                  {item.full_name}
                </Txt>
                {item.birth_date ? (
                  <Txt style={styles.small}>{ageLabel(item.birth_date)}</Txt>
                ) : null}
              </View>
            </Pressable>
          )}
        />
      ) : (
        <View style={styles.flex1}>
          <LoadState failed={failed} onRetry={reload} />
        </View>
      )}
      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        <Btn
          title="إضافة مخدوم"
          onPress={() => navigation.navigate('KidForm')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex1: { flex: 1 },
  list: { padding: 20, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 20,
    backgroundColor: colors.white,
  },
  photo: { width: 60, height: 60, borderRadius: 18 },
  text: { flex: 1, gap: 2, alignItems: 'flex-start' },
  name: { fontSize: 16 },
  small: { fontSize: 13, color: colors.muted },
  empty: {
    padding: 24,
    fontSize: 15,
    color: colors.muted,
    textAlign: 'center',
  },
  footer: { paddingTop: 12, paddingHorizontal: 20 },
  pressed: { opacity: 0.75 },
});
