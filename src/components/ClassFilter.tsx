import { StyleSheet, View } from 'react-native';
import { ALL_KIDS, Kid, KidFilter, kidSections } from '../lib/kids';
import { Chips } from './Chips';

const ALL = 'all';

/**
 * Chooses a stage, then one of its classes. Each step is hidden when there is
 * nothing to choose between.
 */
export function ClassFilter({
  kids,
  value,
  onChange,
}: {
  kids: Kid[];
  value: KidFilter;
  onChange: (filter: KidFilter) => void;
}) {
  const sections = kidSections(kids);
  const stages = sections.flatMap(s =>
    s.stage ? { id: s.stageId, label: s.stage.name } : [],
  );
  const stageId = stages.length === 1 ? stages[0].id : value.stageId;
  const classes = sections.flatMap(s =>
    s.stageId === stageId && s.className
      ? { id: s.key, label: s.className }
      : [],
  );
  if (stages.length < 2 && classes.length < 2) {
    return null;
  }
  return (
    <View style={styles.steps}>
      {stages.length > 1 ? (
        <Chips
          options={[{ id: ALL, label: 'الكل' }, ...stages]}
          chosen={[value.stageId ?? ALL]}
          onPress={id =>
            onChange(id === ALL ? ALL_KIDS : { stageId: id, classId: null })
          }
        />
      ) : null}
      {classes.length > 1 ? (
        <Chips
          options={[{ id: ALL, label: 'كل الفصول' }, ...classes]}
          chosen={[value.classId ?? ALL]}
          onPress={id =>
            onChange({ ...value, classId: id === ALL ? null : id })
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ steps: { gap: 10 } });
