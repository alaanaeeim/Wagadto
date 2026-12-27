import { cleanPhone, phoneProblem } from '../src/lib/phone';

test('accepts 11 digits starting with 010, 011, 012 or 015', () => {
  ['010', '011', '012', '015'].forEach(start =>
    expect(phoneProblem(`${start}12345678`)).toBeNull(),
  );
  ['01312345678', '02212345678', '0101234567', '010123456789', ''].forEach(p =>
    expect(phoneProblem(p)).not.toBeNull(),
  );
});

test('cleans the number while typing', () => {
  expect(cleanPhone('٠١٠ ١٢٣٤-٥٦٧٨')).toBe('01012345678');
  expect(cleanPhone('+20 101 234 5678')).toBe('01012345678');
  expect(cleanPhone('010123456789')).toBe('01012345678');
});
