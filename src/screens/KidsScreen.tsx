import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../components/Btn';
import { Icon } from '../components/Icon';
import { KidPhoto } from '../components/KidPhoto';
import { LoadState } from '../components/LoadState';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchInput } from '../components/SearchInput';
import { Txt } from '../components/Txt';
import { fetchStages } from '../lib/classes';
import { kidCount } from '../lib/count';
import { ageLabel } from '../lib/dates';
import {
  ALL_KIDS,
  className,
  fetchKids,
  kidSections,
  matches,
  NO_CLASS,
} from '../lib/kids';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

const NO_CLASS_LABEL = 'من غير فصل';

async function load() {
  const [kids, stages] = await Promise.all([fetchKids(), fetchStages()]);
  return { kids, stages };
}

/**
 * The stages; each opens this screen again with its classes, and each class
 * with its kids. Someone with a single stage or class starts inside it.
 * Searching looks through everything under the open stage or class.
 */
export function KidsScreen({ navigation, route }: ScreenProps<'Kids'>) {
  const insets = useSafeAreaInsets();
  const { data, failed, reload } = useLoad(load);
  const [search, setSearch] = useState('');
  const kids = data?.kids ?? [];
  const stages = data?.stages ?? [];
  const hasLost = kids.some(k => !k.class_id);

  let { stageId, classId } = route.params?.filter ?? ALL_KIDS;
  if (!stageId && stages.length === 1 && !hasLost) {
    stageId = stages[0].id;
    classId = stages[0].classes.length === 1 ? stages[0].classes[0].id : null;
  }
  const stage = stages.find(s => s.id === stageId);
  const klass = stage?.classes.find(c => c.id === classId);
  const lost = stageId === NO_CLASS;
  const inside = kids.filter(k => matches(k, { stageId, classId }));
  const wanted = search.trim();
  const shown = inside.filter(k => k.full_name.includes(wanted));

  // What to choose from here; nothing is left to choose inside a class.
  const boxes = (
    stageId
      ? (stage?.classes ?? []).map(c => ({
          name: c.name,
          filter: { stageId, classId: c.id },
        }))
      : [
          ...stages,
          ...(hasLost ? [{ id: NO_CLASS, name: NO_CLASS_LABEL }] : []),
        ].map(s => ({ name: s.name, filter: { stageId: s.id, classId: null } }))
  ).map(box => ({
    ...box,
    count: kids.filter(k => matches(k, box.filter)).length,
  }));
  const choosing = !classId && !lost;

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={
          klass && stage
            ? `${klass.name} ${stage.name}`
            : lost
            ? NO_CLASS_LABEL
            : stage?.name ?? 'المخدومين'
        }
        subtitle={data ? kidCount(inside.length) : undefined}
        onBack={navigation.goBack}
      />
      {data ? (
        <View style={styles.filters}>
          <SearchInput value={search} onChangeText={setSearch} />
        </View>
      ) : null}
      {!data ? (
        <View style={styles.flex1}>
          <LoadState failed={failed} onRetry={reload} />
        </View>
      ) : choosing && !wanted ? (
        <ScrollView contentContainerStyle={styles.stages}>
          {boxes.length === 0 ? (
            <Txt style={styles.empty}>
              {stageId ? 'لسه مفيش فصول' : 'لسه مفيش مراحل'}
            </Txt>
          ) : null}
          {boxes.map(box => (
            <Pressable
              key={box.filter.classId ?? box.filter.stageId}
              accessibilityRole="button"
              onPress={() => navigation.push('Kids', { filter: box.filter })}
              style={({ pressed }) => [styles.stage, pressed && styles.pressed]}
            >
              <View style={styles.icon}>
                <Icon
                  name={stageId ? 'people' : 'book'}
                  size={24}
                  color={colors.teal}
                />
              </View>
              <View style={styles.text}>
                <Txt weight="bold" style={styles.stageName}>
                  {box.name}
                </Txt>
                <Txt style={styles.small}>{kidCount(box.count)}</Txt>
              </View>
              <Icon name="next" size={20} color={colors.muted} />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <SectionList
          sections={kidSections(shown)}
          stickySectionHeadersEnabled={false}
          keyExtractor={k => k.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Txt style={styles.empty}>
              {wanted ? 'مفيش حد بالاسم ده' : 'لسه مفيش مخدومين هنا'}
            </Txt>
          }
          // Each class is one card: the header, its kids, then the footer.
          // Inside a class the title of the screen already names it.
          renderSectionHeader={({ section }) =>
            choosing ? (
              <View style={styles.cardTop}>
                <Txt
                  weight="bold"
                  style={styles.className}
                  accessibilityRole="header"
                >
                  {className(section.data[0]) ?? NO_CLASS_LABEL}
                </Txt>
                <Txt style={styles.small}>{kidCount(section.data.length)}</Txt>
              </View>
            ) : (
              <View style={styles.cardStart} />
            )
          }
          renderSectionFooter={() => <View style={styles.cardEnd} />}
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
              <Icon name="next" size={18} color={colors.muted} />
            </Pressable>
          )}
        />
      )}
      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        <Btn
          title="إضافة مخدوم"
          onPress={() =>
            navigation.navigate('KidForm', {
              classId: classId ?? undefined,
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex1: { flex: 1 },
  filters: { gap: 10, paddingTop: 16, paddingHorizontal: 20 },
  stages: { padding: 20, gap: 12 },
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: colors.white,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageName: { fontSize: 18 },
  list: { paddingTop: 16, paddingHorizontal: 20 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    paddingBottom: 10,
    paddingHorizontal: 16,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.white,
  },
  cardStart: {
    height: 10,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.white,
  },
  className: { fontSize: 17, color: colors.teal },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.white,
  },
  cardEnd: {
    height: 10,
    marginBottom: 14,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    backgroundColor: colors.white,
  },
  photo: { width: 52, height: 52, borderRadius: 16 },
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
