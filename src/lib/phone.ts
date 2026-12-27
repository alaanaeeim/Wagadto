import { toLatinDigits } from './dates';

/**
 * Keeps only what fits an Egyptian mobile number while typing: digits, 11 at
 * most. A pasted +20 or 0020 number becomes a local one.
 */
export function cleanPhone(text: string) {
  return toLatinDigits(text)
    .replace(/\D/g, '')
    .replace(/^(00)?20(?=1)/, '0')
    .slice(0, 11);
}

/** What is wrong with the number, or null when it is good. */
export function phoneProblem(phone: string) {
  return /^01[0125]\d{8}$/.test(phone)
    ? null
    : 'الرقم لازم يبدأ بـ 010 أو 011 أو 012 أو 015 ويكون 11 رقم';
}
