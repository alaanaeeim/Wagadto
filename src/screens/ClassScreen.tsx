import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { Btn } from '../components/Btn';
import { EditButton } from '../components/EditButton';
import { Icon } from '../components/Icon';
import { LoadState } from '../components/LoadState';
import { NameDialog } from '../components/NameDialog';
import { PersonRow } from '../components/PersonRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import {
  attempt,
  fetchPeople,
  fetchStages,
  placesLabel,
  remove,
  rename,
} from '../lib/classes';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

/** One class: its servants and kids, with editing and adding from inside. */
export function ClassScreen({ navigation, route }: ScreenProps<'Class'>) {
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
    const stage = stages.find(s => s.classes.some(c => c.id === id));
    const item = stage?.classes.find(c => c.id === id);
    if (!stage || !item) {
      throw new Error('Class not found');
    }
    return {
      stages,
      item,
      stageId: stage.id,
      label: `${item.name} ${stage.name}`,
      people: people.filter(
        p => p.role === 'servant' && p.classIds.includes(id),
      ),
    };
  }, [id, owner]);
  const { data, failed, reload } = useLoad(load);
  const [editing, setEditing] = useState(false);

  const save = async (name: string) => {
    const problem = await attempt(rename('classes', id, name));
    if (!problem) {
      await reload();
    }
    return problem;
  };

  const removeClass = async () => {
    const problem = await attempt(remove('classes', id));
    if (!problem) {
      navigation.goBack();
    }
    return problem;
  };

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={data?.label ?? 'الفصل'}
        onBack={navigation.goBack}
        end={
          canEdit && data ? (
            <EditButton label="تعديل الفصل" onPress={() => setEditing(true)} />
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.body}>
        {!data ? <LoadState failed={failed} onRetry={reload} /> : null}
        {data && data.item.kids > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate('Kids', {
                filter: { stageId: data.stageId, classId: id },
              })
            }
            style={({ pressed }) => [styles.kids, pressed && styles.pressed]}
          >
            <Icon name="people" size={24} color={colors.teal} />
            <Txt weight="semibold" style={styles.kidsText}>
              المخدومين
            </Txt>
            <Txt weight="bold" style={styles.count}>
              {data.item.kids}
            </Txt>
            <Icon name="next" size={20} color={colors.muted} />
          </Pressable>
        ) : null}
        {data ? (
          <View style={styles.section}>
            <Txt weight="bold" style={styles.title} accessibilityRole="header">
              الخدام
            </Txt>
            {data.item.servants.length === 0 ? (
              <Txt style={styles.small}>لسه مفيش خدام في الفصل ده</Txt>
            ) : null}
            {/* Only the owner can open a person; others see the names. */}
            {owner
              ? data.people.map(person => (
                  <PersonRow
                    key={person.id}
                    person={person}
                    places={placesLabel(person, data.stages)}
                    onPress={() => navigation.navigate('Person', { person })}
                  />
                ))
              : data.item.servants.map((name, i) => (
                  <View key={i} style={styles.kids}>
                    <Txt weight="semibold" style={styles.kidsText}>
                      {name}
                    </Txt>
                  </View>
                ))}
          </View>
        ) : null}
      </ScrollView>
      {owner && data ? (
        <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
          <Btn
            title="إضافة خادم"
            onPress={() =>
              navigation.navigate('Person', {
                newIn: { role: 'servant', id, label: data.label },
              })
            }
          />
        </View>
      ) : null}
      {editing && data ? (
        <NameDialog
          title="تعديل الفصل"
          initial={data.item.name}
          onSave={save}
          onDelete={removeClass}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 24 },
  section: { gap: 10 },
  title: { fontSize: 17 },
  small: { fontSize: 13, color: colors.muted },
  kids: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colors.white,
  },
  count: { fontSize: 18, color: colors.teal },
  kidsText: { flex: 1, fontSize: 16 },
  footer: { paddingTop: 12, paddingHorizontal: 20 },
  pressed: { opacity: 0.75 },
});
