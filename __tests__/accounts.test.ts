import Clipboard from '@react-native-clipboard/clipboard';
import { toEmail } from '../src/auth/AuthProvider';
import { dateParts, readDate } from '../src/components/Field';
import { createPerson, offerLogin, passwordProblem } from '../src/lib/accounts';
import { currentDialog } from '../src/lib/dialog';
import { supabase } from '../src/lib/supabase';

const person = {
  full_name: 'مارينا عادل',
  phone: '01012345678',
  birth_date: null,
  role: 'servant' as const,
  classIds: ['c'],
  stageIds: [],
};

const answer = (result: object) =>
  Object.assign(supabase, {
    functions: { invoke: jest.fn().mockResolvedValue(result) },
  });
const refuse = (status: number, body: object) =>
  answer({
    data: null,
    error: { context: { status, json: async () => body } },
  });

test('login: a phone however it is typed, an email, or an old username', () => {
  const phone = '01012345678@wagadto.app';
  ['01012345678', '٠١٠١٢٣٤٥٦٧٨', '+20 101 234 5678', '010-1234-5678'].forEach(
    x => expect(toEmail(x)).toBe(phone),
  );
  expect(toEmail(' Owner@Mail.com ')).toBe('owner@mail.com');
  expect(toEmail('marina2')).toBe('marina2@wagadto.app');
});

test('creating a person gives the first password, or the reason', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  answer({ data: { id: 'p', password: 'wgd-123-456' }, error: null });
  expect(await createPerson(person)).toEqual({
    problem: null,
    id: 'p',
    password: 'wgd-123-456',
  });
  refuse(409, { error: 'phone_taken' });
  expect((await createPerson(person)).problem).toContain('متسجل');
});

test('the login can be copied, and is not lost by a stray tap', () => {
  offerLogin(person.full_name, person.phone, 'wgd-123-456');
  const dialog = currentDialog();
  expect(dialog?.dismissable).toBe(false);
  dialog?.actions?.find(a => a.title === 'نسخ')?.onPress?.();
  expect(Clipboard.setString).toHaveBeenCalledWith(
    'رقم التليفون: 01012345678\nكلمة السر: wgd-123-456',
  );
});

test('passwords have 8 characters, and an empty date is allowed', () => {
  expect(passwordProblem('1234567')).not.toBeNull();
  expect(passwordProblem('12345678')).toBeNull();
  expect(readDate(dateParts(null))).toBeNull();
  expect(readDate(dateParts('1990-02-01'))).toBe('1990-02-01');
  expect(readDate({ day: '31', month: '2', year: '1990' })).toBeUndefined();
});
