const DAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];
const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const pad = (n: number) => String(n).padStart(2, '0');

/** Phone's local date as YYYY-MM-DD (toISOString would use UTC). */
export function toISODate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayISO = () => toISODate(new Date());

function parts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

/** "الجمعة 25 ديسمبر" */
export function dayLabel(iso: string) {
  const { y, m, d } = parts(iso);
  return `${DAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]}`;
}

/** Month of a date, as YYYY-MM. */
export const monthOf = (iso: string) => iso.slice(0, 7);

/** The month `by` months after (or before, if negative) a YYYY-MM month. */
export function addMonths(month: string, by: number) {
  const [y, m] = month.split('-').map(Number);
  return monthOf(toISODate(new Date(y, m - 1 + by, 1)));
}

/** "ديسمبر 2026" from YYYY-MM */
export function monthLabel(month: string) {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "4 مارس 2017" */
export function fullDate(iso: string) {
  const { y, m, d } = parts(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "9 سنين" */
export function ageLabel(iso: string, now = new Date()) {
  const { y, m, d } = parts(iso);
  const hadBirthday =
    now.getMonth() + 1 > m || (now.getMonth() + 1 === m && now.getDate() >= d);
  const age = now.getFullYear() - y - (hadBirthday ? 0 : 1);
  if (age < 1) {
    return 'أقل من سنة';
  }
  if (age === 1) {
    return 'سنة';
  }
  if (age === 2) {
    return 'سنتين';
  }
  return `${age} ${age <= 10 ? 'سنين' : 'سنة'}`;
}

/** Arabic keyboards can type ٠١٢ or ۰۱۲: store plain 012. */
export function toLatinDigits(text: string) {
  return text
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x06f0));
}

/** YYYY-MM-DD, or null if it isn't a real date in the past. */
export function parseBirthDate(day: string, month: string, year: string) {
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month)) {
    return null;
  }
  if (!/^\d{4}$/.test(year) || Number(year) < 1920) {
    return null;
  }
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  const iso = `${year}-${pad(Number(month))}-${pad(Number(day))}`;
  // 31/2 rolls over to March, so it no longer matches what was typed.
  return toISODate(date) === iso && iso <= todayISO() ? iso : null;
}
