import Clipboard from '@react-native-clipboard/clipboard';
import type { Person } from './classes';
import { showDialog } from './dialog';
import { supabase } from './supabase';

export const passwordProblem = (password: string) =>
  password.length < 8 || password.length > 72
    ? 'كلمة السر لازم تكون 8 حروف أو أرقام على الأقل'
    : null;

export type PersonInput = Pick<
  Person,
  'full_name' | 'phone' | 'birth_date' | 'role' | 'classIds' | 'stageIds'
>;

type Answer = { problem: string } | { problem: null; id: string };

/** Runs the manage-person function on Supabase. */
async function manage<T>(body: object): Promise<Answer & Partial<T>> {
  const { data, error } = await supabase.functions.invoke('manage-person', {
    body,
  });
  if (!error) {
    return { ...data, problem: null };
  }
  // The function's own answer, when the request reached Supabase.
  const response = error.context as Partial<Response> | undefined;
  const answer = await Promise.resolve(response?.json?.()).catch(() => null);
  console.warn('manage-person failed', response?.status, answer);
  const problem = (text: string) => ({ problem: text } as Answer & Partial<T>);
  if (answer?.error === 'phone_taken') {
    return problem('الرقم ده متسجل لحد تاني');
  }
  if (response?.status === 400 || response?.status === 404) {
    return problem('جزء الحسابات على Supabase محتاج يتحدّث');
  }
  if (response?.status === 401 || response?.status === 403) {
    return problem('مدير التطبيق بس اللي يقدر يعمل كده');
  }
  return problem('مقدرناش نحفظ، اتأكد من النت وجرب تاني');
}

const details = (person: PersonInput) => ({
  full_name: person.full_name,
  phone: person.phone,
  birth_date: person.birth_date,
  role: person.role,
  class_ids: person.classIds,
  stage_ids: person.stageIds,
});

/** Creates a login account and gives back its first password. */
export const createPerson = (person: PersonInput) =>
  manage<{ password: string }>({ action: 'create', ...details(person) });

export const updatePerson = (id: string, person: PersonInput) =>
  manage({ action: 'update', id, ...details(person) });

export const resetPassword = (id: string) =>
  manage<{ password: string }>({ action: 'reset_password', id });

/** The password can't be read again later, so offer to copy it now. */
export function offerLogin(name: string, phone: string, password: string) {
  const rows = [
    { label: 'رقم التليفون', value: phone },
    { label: 'كلمة السر', value: password },
  ];
  showDialog({
    title: `حساب ${name} جاهز`,
    message: 'انسخهم وابعتهمله، وهيغيّر كلمة السر أول ما يدخل',
    icon: 'check',
    tone: 'success',
    rows,
    actions: [
      {
        title: 'نسخ',
        icon: 'copy',
        done: 'اتنسخ',
        onPress: () =>
          Clipboard.setString(
            rows.map(r => `${r.label}: ${r.value}`).join('\n'),
          ),
      },
      { title: 'تمام', kind: 'cancel' },
    ],
    // A stray tap outside must not lose the password.
    dismissable: false,
  });
}

/** Changes the signed-in user's own password. Returns the problem, or null. */
export async function changeOwnPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (!error) {
    return null;
  }
  console.warn('Changing the password failed', error.code);
  if (error.code === 'same_password') {
    return 'اختار كلمة سر مختلفة عن القديمة';
  }
  if (error.code === 'weak_password') {
    return 'كلمة السر سهلة، اختار واحدة أصعب';
  }
  if (error.code === 'reauthentication_needed') {
    return 'سجل خروج وادخل تاني، وبعدها غيّر كلمة السر';
  }
  return 'مقدرناش نحفظ، اتأكد من النت وجرب تاني';
}
