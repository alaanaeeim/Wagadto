import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { EditButton } from '../components/EditButton';
import { Icon } from '../components/Icon';
import { LoadState } from '../components/LoadState';
import { NameDialog } from '../components/NameDialog';
import { PersonRow } from '../components/PersonRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import {
  addClass,
  attempt,
  fetchPeople,
  fetchStages,
  placesLabel,
  remove,
  rename,
} from '../lib/classes';
import { servantCount } from '../lib/count';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

/** One stage: its admins (for the owner) and its classes, which open. */
export function StageScreen({ navigation, route }: ScreenProps<'Stage'>) {
  const insets = useSafeAreaInsets();
  const { id } = route.params;
  const { profile } = useAuth();
  const owner = profile?.role === 'super_admin';
  const canEdit = owner || profile?.role === 'stage_admin';
  const load = useCallback(async () => {
    const [stages, people] = await Promise.all([
      fetchStages(),
      owner ? fetchPeople() : [],
    ]);
    const stage = stages.find(s => s.id === id);
    if (!stage) {
      throw new Error('Stage not found');
    }
    return {
      stage,
      admins: people.filter(
        p => p.role === 'stage_admin' && p.stageIds.includes(id),
      ),
    };
  }, [id, owner]);
  const { data, failed, reload } = useLoad(load);
  const [dialog, setDialog] = useState<'editStage' | 'addClass' | null>(null);
  const stage = data?.stage;

  // Saves, refreshes the screen, and returns what went wrong or null.
  const change = async (action: Promise<void>) => {
    const problem = await attempt(action);
    if (!problem) {
      await reload();
    }
    return problem;
  };

  const removeStage = async () => {
    const problem = await attempt(remove('stages', id));
    if (!problem) {
      navigation.goBack();
    }
    return problem;
  };

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={stage?.name ?? 'المرحلة'}
        onBack={navigation.goBack}
        end={
          owner && stage ? (
            <EditButton
              label="تعديل المرحلة"
              onPress={() => setDialog('editStage')}
            />
          ) : undefined
        }
      />
      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingBottom: 20 + insets.bottom },
        ]}
      >
        {!data ? <LoadState failed={failed} onRetry={reload} /> : null}

        {data && owner ? (
          <View style={styles.section}>
            <View style={styles.head}>
              <Txt
                weight="bold"
                style={styles.title}
                accessibilityRole="header"
              >
                أمين المرحلة
              </Txt>
              <AddButton
                label="إضافة أمين للمرحلة"
                onPress={() =>
                  navigation.navigate('Person', {
                    newIn: { role: 'stage_admin', id, label: data.stage.name },
                  })
                }
              />
            </View>
            {data.admins.length === 0 ? (
              <Txt style={styles.small}>لسه مفيش أمين للمرحلة دي</Txt>
            ) : null}
            {data.admins.map(person => (
              <PersonRow
                key={person.id}
                person={person}
                places={placesLabel(person, [data.stage])}
                onPress={() => navigation.navigate('Person', { person })}
              />
            ))}
          </View>
        ) : null}

        {stage ? (
          <View style={styles.section}>
            <View style={styles.head}>
              <Txt
                weight="bold"
                style={styles.title}
                accessibilityRole="header"
              >
                الفصول
              </Txt>
              {canEdit ? (
                <AddButton
                  label="إضافة فصل"
                  onPress={() => setDialog('addClass')}
                />
              ) : null}
            </View>
            {stage.classes.length === 0 ? (
              <Txt style={styles.small}>لسه مفيش فصول</Txt>
            ) : (
              <View style={styles.card}>
                {stage.classes.map((item, i) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    onPress={() =>
                      navigation.navigate('Class', { id: item.id })
                    }
                    style={({ pressed }) => [
                      styles.row,
                      i > 0 && styles.divider,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.rowText}>
                      <Txt weight="semibold" style={styles.name}>
                        {item.name}
                      </Txt>
                      {item.servants.length > 0 ? (
                        <Txt style={styles.small} numberOfLines={1}>
                          {item.servants.join('، ')}
                        </Txt>
                      ) : null}
                    </View>
                    <Txt style={styles.count}>
                      {servantCount(item.servants.length)}
                    </Txt>
                    <Icon name="next" size={18} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
      {stage && dialog === 'editStage' ? (
        <NameDialog
          title="تعديل المرحلة"
          initial={stage.name}
          onSave={name => change(rename('stages', id, name))}
          onDelete={removeStage}
          onClose={() => setDialog(null)}
        />
      ) : stage && dialog === 'addClass' ? (
        <NameDialog
          title={`فصل جديد في ${stage.name}`}
          onSave={name => change(addClass(name, stage))}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </View>
  );
}

function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
    >
      <Icon name="plus" size={20} color={colors.teal} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 24 },
  section: { gap: 10 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 17 },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    paddingVertical: 4,
    paddingHorizontal: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 15 },
  small: { fontSize: 13, color: colors.muted },
  count: { fontSize: 14, color: colors.teal },
  pressed: { opacity: 0.75 },
});
