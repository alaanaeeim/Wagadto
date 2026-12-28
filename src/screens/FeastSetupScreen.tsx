import { useState } from 'react';
import {
  KeyboardAvoidingView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../components/Btn';
import { gold, paletteOf } from '../components/feast/art';
import { KeyboardScroll } from '../components/KeyboardScroll';
import { LoadState } from '../components/LoadState';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import { attempt } from '../lib/classes';
import { toLatinDigits } from '../lib/dates';
import { showDialog, showProblem } from '../lib/dialog';
import {
  daysUntil,
  deleteCards,
  fetchFeast,
  GIFT_VALUES,
  giftSummary,
  saveFeast,
} from '../lib/feast';
import { useLoad } from '../lib/useLoad';
import type { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

const load = async () => ({ current: await fetchFeast() });

/** How many banknotes of each value there are; gifts are drawn from them. */
export function FeastSetupScreen({ navigation }: ScreenProps<'FeastSetup'>) {
  const insets = useSafeAreaInsets();
  const { data, failed, reload } = useLoad(load);
  const feast = data?.current?.feast ?? null;
  const cards = data?.current?.cards ?? [];
  // Only what was typed; the rest shows what is saved.
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const given = giftSummary(feast?.notes ?? [], cards).rows;

  const rows = GIFT_VALUES.map(value => {
    const saved = feast?.notes.find(n => n.value === value)?.total;
    const text = typed[value] ?? String(saved ?? (feast ? 0 : 100));
    const total = Number(text);
    const used = given.find(r => r.value === value)?.given ?? 0;
    return { value, text, total, used, wrong: total < used };
  });
  const count = rows.reduce((sum, r) => sum + r.total, 0);
  const money = rows.reduce((sum, r) => sum + r.total * r.value, 0);

  const save = async () => {
    if (busy) {
      return;
    }
    if (count === 0 || rows.some(r => r.wrong)) {
      showProblem('راجع الأعداد', 'فيه عدد أقل من اللي اتوزع، أو كله صفر');
      return;
    }
    setBusy(true);
    const problem = await attempt(
      saveFeast(
        feast,
        rows.map(({ value, total }) => ({ value, total })),
      ),
    );
    setBusy(false);
    if (problem) {
      showProblem('متحفظش', problem);
    } else {
      navigation.goBack();
    }
  };

  const clear = () =>
    showDialog({
      title: 'تمسح كروت التجربة؟',
      message: `${cards.length} كارت بصورهم هيتمسحوا خالص، والهدايا ترجع كاملة`,
      icon: 'trash',
      tone: 'danger',
      actions: [
        {
          title: 'امسحهم كلهم',
          kind: 'danger',
          onPress: async () => {
            const problem = await attempt(deleteCards(cards));
            await reload();
            if (problem) {
              showProblem('متمسحوش كلهم', problem);
            }
          },
        },
        { title: 'رجوع', kind: 'cancel' },
      ],
    });

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScreenHeader title="هدايا العيد" onBack={navigation.goBack} />
      {!data ? (
        <LoadState failed={failed} onRetry={reload} />
      ) : (
        <>
          <KeyboardScroll contentContainerStyle={styles.body}>
            <Txt weight="bold" style={styles.title}>
              معاك كام ورقة من كل فئة؟
            </Txt>
            {rows.map(row => (
              <View key={row.value} style={styles.row}>
                <View
                  style={[
                    styles.note,
                    { backgroundColor: paletteOf(row.value).mid },
                  ]}
                >
                  <Txt weight="bold" style={styles.value}>
                    {row.value}
                  </Txt>
                  <Txt style={styles.pounds}>جنيه</Txt>
                </View>
                <View style={styles.flex1}>
                  <TextInput
                    accessibilityLabel={`عدد ورق الـ ${row.value} جنيه`}
                    keyboardType="number-pad"
                    maxLength={4}
                    selectTextOnFocus
                    value={row.text}
                    onChangeText={text =>
                      setTyped(t => ({
                        ...t,
                        [row.value]: toLatinDigits(text).replace(/\D/g, ''),
                      }))
                    }
                    style={[styles.input, row.wrong && styles.wrong]}
                  />
                  {row.wrong ? (
                    <Txt style={styles.problem}>
                      {`اتوزع منهم ${row.used} خلاص`}
                    </Txt>
                  ) : null}
                </View>
              </View>
            ))}
            <View style={styles.sum}>
              <Txt weight="bold" style={styles.sumText}>
                {`${count} هدية`}
              </Txt>
              <Txt weight="bold" style={styles.sumText}>
                {`${money} جنيه`}
              </Txt>
            </View>
            {feast && cards.length > 0 && daysUntil(feast.feast_date) > 0 ? (
              <Btn
                title={`امسح كروت التجربة (${cards.length})`}
                variant="danger"
                fontSize={15}
                onPress={clear}
              />
            ) : null}
          </KeyboardScroll>
          <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
            <Btn title={busy ? 'بيحفظ…' : 'حفظ'} onPress={save} />
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex1: { flex: 1, gap: 4 },
  body: { padding: 20, gap: 14 },
  title: { fontSize: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 22,
    backgroundColor: colors.white,
  },
  note: {
    width: 104,
    height: 62,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: gold.main,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  value: { fontSize: 25, color: gold.light },
  pounds: { fontSize: 13, color: gold.light },
  input: {
    height: 56,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    borderRadius: 16,
    fontFamily: fonts.bold,
    fontSize: 21,
    color: colors.ink,
    textAlign: 'center',
  },
  wrong: { borderColor: colors.danger },
  problem: { fontSize: 13, color: colors.danger, textAlign: 'center' },
  sum: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 18,
    backgroundColor: colors.verseBg,
  },
  sumText: { fontSize: 18 },
  footer: { paddingTop: 12, paddingHorizontal: 20 },
});
