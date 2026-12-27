import {
  addMonths,
  ageLabel,
  parseBirthDate,
  toLatinDigits,
} from '../src/lib/dates';
import { Kid, kidDays, needFollowUp } from '../src/lib/kids';

const kid = (id: string, created = '2026-01-01T10:00:00Z') =>
  ({ id, full_name: id, created_at: created } as Kid);

test('birth date must be a real past date', () => {
  expect(parseBirthDate('4', '3', '2017')).toBe('2017-03-04');
  expect(parseBirthDate('31', '2', '2017')).toBeNull();
  expect(parseBirthDate('1', '1', '2999')).toBeNull();
  expect(parseBirthDate('4', '', '2017')).toBeNull();
});

test('age counts only birthdays that have passed', () => {
  const now = new Date(2026, 11, 27);
  expect(ageLabel('2017-12-27', now)).toBe('9 سنين');
  expect(ageLabel('2017-12-28', now)).toBe('8 سنين');
  expect(ageLabel('2014-01-01', now)).toBe('12 سنة');
});

test('Arabic digits become Latin digits', () => {
  expect(toLatinDigits('٠١٢٣')).toBe('0123');
});

test('follow up: two missed meetings in a row, ignoring today', () => {
  const rows = ['2026-12-27', '2026-12-20', '2026-12-13'].map(d => ({
    kid_id: 'always',
    meeting_date: d,
    present: true,
  }));
  rows.push({ kid_id: 'once', meeting_date: '2026-12-13', present: true });
  // Marked absent counts as missed.
  rows.push({ kid_id: 'never', meeting_date: '2026-12-20', present: false });
  const result = needFollowUp(
    [
      kid('always'),
      kid('once'),
      kid('never'),
      kid('new', '2026-12-19T10:00:00Z'),
    ],
    rows,
    '2026-12-27',
  );
  expect(result.map(r => [r.kid.id, r.missed])).toEqual([['never', 2]]);
});

test("a kid's days: marked, unmarked, and none before they were added", () => {
  const row = (kid_id: string, meeting_date: string, present = true) => ({
    kid_id,
    meeting_date,
    present,
  });
  const days = kidDays(kid('mina', '2026-12-10T10:00:00Z'), [
    row('fady', '2026-12-27'),
    row('mina', '2026-12-20'),
    row('fady', '2026-12-13'),
    row('mina', '2026-12-13', false),
    row('fady', '2026-12-06'),
  ]);
  expect(days).toEqual([
    { date: '2026-12-13', present: false },
    { date: '2026-12-20', present: true },
    { date: '2026-12-27', present: false },
  ]);
});

test('months roll over the year', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2027-01', -1)).toBe('2026-12');
});
