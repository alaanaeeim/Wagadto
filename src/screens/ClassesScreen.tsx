import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { Btn } from '../components/Btn';
import { Icon } from '../components/Icon';
import { LoadState } from '../components/LoadState';
import { NameDialog } from '../components/NameDialog';
import { PersonRow } from '../components/PersonRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import {
  addStage,
  addUsualStages,
  attempt,
  fetchPeople,
  fetchStages,
  placesLabel,
} from '../lib/classes';
import { servantCount } from '../lib/count';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';
import { showProblem } from '../lib/dialog';

/** Every stage the user manages; each opens with its classes and servants. */
export function ClassesScreen({ navigation }: ScreenProps<'Classes'>) {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const owner = profile?.role === 'super_admin';
  const load = useCallback(async () => {
    const [list, people] = await Promise.all([
      fetchStages(),
      owner ? fetchPeople() : [],
    ]);
    return {
      stages: list,
      lost: people.filter(
        p => p.role !== 'super_admin' && !placesLabel(p, list),
      ),
    };
  }, [owner]);
  const { data, failed, reload } = useLoad(load);
  const stages = data?.stages;
  const [adding, setAdding] = useState(false);
  const [filling, setFilling] = useState(false);

  const fill = async () => {
    if (filling) {
      return;
    }
    setFilling(true);
    const problem = await attempt(addUsualStages());
    await reload();
    setFilling(false);
    if (problem) {
      showProblem('متضافوش كلهم', problem);
    }
  };

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={owner ? 'المراحل والخدام' : 'المراحل'}
        onBack={navigation.goBack}
      />
      <ScrollView contentContainerStyle={styles.body}>
        {!stages ? <LoadState failed={failed} onRetry={reload} /> : null}
        {stages?.length === 0 ? (
          <View style={styles.empty}>
            <Txt style={styles.emptyText}>
              {owner ? 'لسه مفيش مراحل' : 'لسه مفيش مرحلة متحددة ليك'}
            </Txt>
            {owner ? (
              <Btn
                title={
                  filling ? 'بيضيف…' : 'ضيف ابتدائي وإعدادي وثانوي بفصولهم'
                }
                variant="outline"
                fontSize={15}
                onPress={fill}
              />
            ) : null}
          </View>
        ) : null}
        {stages?.map(stage => (
          <Pressable
            key={stage.id}
            accessibilityRole="button"
            onPress={() => navigation.navigate('Stage', { id: stage.id })}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.icon}>
              <Icon name="book" size={24} color={colors.teal} />
            </View>
            <View style={styles.text}>
              <Txt weight="bold" style={styles.name}>
                {stage.name}
              </Txt>
              <Txt style={styles.small}>
                {/* Someone who serves in two classes counts once. */}
                {servantCount(
                  new Set(stage.classes.flatMap(c => c.servantIds)).size,
                )}
              </Txt>
            </View>
            <Icon name="next" size={20} color={colors.muted} />
          </Pressable>
        ))}
        {/* For example, the servants of a class that was deleted. */}
        {data && data.lost.length > 0 ? (
          <View style={styles.lost}>
            <Txt weight="bold" style={styles.lostTitle}>
              محتاجين تحدد مكانهم
            </Txt>
            {data.lost.map(person => (
              <PersonRow
                key={person.id}
                person={person}
                places={null}
                onPress={() => navigation.navigate('Person', { person })}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
      {owner && stages ? (
        <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
          <Btn title="إضافة مرحلة" onPress={() => setAdding(true)} />
        </View>
      ) : null}
      {adding ? (
        <NameDialog
          title="مرحلة جديدة"
          onSave={async name => {
            const problem = await attempt(addStage(name, stages ?? []));
            await reload();
            return problem;
          }}
          onClose={() => setAdding(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 12 },
  card: {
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
  text: { flex: 1, gap: 2 },
  name: { fontSize: 18 },
  small: { fontSize: 13, color: colors.muted },
  lost: { gap: 10, marginTop: 12 },
  lostTitle: { fontSize: 16 },
  empty: { padding: 24, gap: 16 },
  emptyText: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  footer: { paddingTop: 12, paddingHorizontal: 20 },
  pressed: { opacity: 0.75 },
});
