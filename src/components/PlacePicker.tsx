import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Person, Stage } from '../lib/classes';
import { colors } from '../theme';
import { Chips } from './Chips';
import { Txt } from './Txt';

export type Place = Pick<Person, 'role' | 'classIds' | 'stageIds'>;

export const NO_PLACE: Place = { role: 'servant', classIds: [], stageIds: [] };

export const hasPlace = (place: Place) =>
  (place.role === 'stage_admin' ? place.stageIds : place.classIds).length > 0;

const WHOLE_STAGE = 'whole-stage';

/** One question at a time: which stage, then which of its classes. */
export function PlacePicker({
  stages,
  value,
  onChange,
}: {
  stages: Stage[];
  value: Place;
  onChange: (place: Place) => void;
}) {
  const [stageId, setStageId] = useState<string | null>(null);
  const stage = stages.find(s => s.id === stageId);

  const choose = (id: string) => {
    if (id === WHOLE_STAGE) {
      onChange({ role: 'stage_admin', classIds: [], stageIds: [stageId!] });
      return;
    }
    const { classIds } = value;
    onChange({
      ...NO_PLACE,
      classIds: classIds.includes(id)
        ? classIds.filter(x => x !== id)
        : [...classIds, id],
    });
  };

  return (
    <View style={styles.steps}>
      <View style={styles.step}>
        <Txt weight="semibold" style={styles.question}>
          انهي مرحلة؟
        </Txt>
        {stages.length === 0 ? (
          <Txt style={styles.hint}>ضيف المراحل الأول عشان تختار منهم</Txt>
        ) : null}
        <Chips
          options={stages.map(s => ({ id: s.id, label: s.name }))}
          chosen={stageId ? [stageId] : []}
          onPress={id => {
            if (id !== stageId) {
              setStageId(id);
              onChange(NO_PLACE);
            }
          }}
        />
      </View>
      {stage ? (
        <View style={styles.step}>
          <Txt weight="semibold" style={styles.question}>
            انهي فصل في {stage.name}؟
          </Txt>
          <Chips
            options={[
              ...stage.classes.map(c => ({ id: c.id, label: c.name })),
              { id: WHOLE_STAGE, label: 'أمين المرحلة كلها' },
            ]}
            chosen={
              value.role === 'stage_admin' ? [WHOLE_STAGE] : value.classIds
            }
            onPress={choose}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { gap: 18 },
  step: { gap: 10 },
  question: { fontSize: 16 },
  hint: { fontSize: 13, color: colors.muted },
});
