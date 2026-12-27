import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { parseBirthDate, toLatinDigits } from '../lib/dates';
import { colors, fonts } from '../theme';
import { Txt } from './Txt';

/** A labelled input. `problem` shows under it while typing. */
export function Field({
  label,
  problem,
  ...input
}: { label: string; problem?: string | null } & TextInputProps) {
  return (
    <View style={styles.field}>
      <Txt weight="medium">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        autoCorrect={false}
        style={[
          styles.input,
          problem ? styles.wrong : null,
          input.editable === false && styles.locked,
        ]}
        {...input}
      />
      {problem ? (
        <Txt style={styles.problem} accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
    </View>
  );
}

export type DateParts = { day: string; month: string; year: string };

export function dateParts(iso: string | null | undefined): DateParts {
  const [year = '', month = '', day = ''] = iso?.split('-') ?? [];
  return { day, month, year };
}

/** YYYY-MM-DD, null when left empty, or undefined when it isn't a real date. */
export function readDate({ day, month, year }: DateParts) {
  return day || month || year
    ? parseBirthDate(day, month, year) ?? undefined
    : null;
}

const PARTS = [
  { key: 'day', label: 'يوم', length: 2 },
  { key: 'month', label: 'شهر', length: 2 },
  { key: 'year', label: 'سنة', length: 4 },
] as const;

export function BirthDateField({
  label = 'تاريخ الميلاد',
  value,
  onChange,
  editable,
}: {
  label?: string;
  value: DateParts;
  onChange: (value: DateParts) => void;
  editable: boolean;
}) {
  return (
    <View style={styles.field}>
      <Txt weight="medium">{label}</Txt>
      <View style={styles.dateRow}>
        {PARTS.map(part => (
          <TextInput
            key={part.key}
            accessibilityLabel={`تاريخ الميلاد، ${part.label}`}
            placeholder={part.label}
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            maxLength={part.length}
            editable={editable}
            value={value[part.key]}
            onChangeText={text =>
              onChange({
                ...value,
                [part.key]: toLatinDigits(text).replace(/\D/g, ''),
              })
            }
            style={[styles.input, styles.dateInput, !editable && styles.locked]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 7 },
  input: {
    height: 52,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    borderRadius: 15,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    textAlign: 'right',
  },
  // Clearly not for typing, but still easy to read.
  locked: { borderColor: colors.line, backgroundColor: colors.neutralButton },
  wrong: { borderColor: colors.danger },
  problem: { fontSize: 13, color: colors.danger },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateInput: { flex: 1, textAlign: 'center' },
});
