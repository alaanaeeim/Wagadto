import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { toLatinDigits } from '../lib/dates';
import { cleanPhone } from '../lib/phone';
import { supabase } from '../lib/supabase';

export type Role = 'super_admin' | 'stage_admin' | 'servant';

export type Profile = {
  id: string;
  full_name: string;
  role: Role;
  phone?: string | null;
  /** True until they replace the password that was sent to them. */
  must_change_password?: boolean;
};

type AuthState = {
  /** True until the saved session (and its profile) has been checked. */
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  /** Returns an Arabic error message, or null on success. */
  signIn: (login: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

// People log in with their phone number (stored in Supabase as
// <phone>@wagadto.app); the owner logs in with their email. Usernames are for
// accounts made before phone login. Same domain in the manage-person function.
const USERNAME_DOMAIN = 'wagadto.app';

export function toEmail(login: string) {
  const value = login.trim().toLowerCase();
  // However it was typed: Arabic digits, spaces, +20.
  if (/^[\d\s+()-]+$/.test(toLatinDigits(value))) {
    return `${cleanPhone(value)}@${USERNAME_DOMAIN}`;
  }
  return value.includes('@') ? value : `${value}@${USERNAME_DOMAIN}`;
}

async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return error ? null : (data as Profile);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    let active = true;

    const apply = async (next: Session | null) => {
      const nextProfile = next ? await fetchProfile(next.user.id) : null;
      if (!active) {
        return;
      }
      setSession(next);
      setProfile(nextProfile);
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data }) => apply(data.session));

    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // Token refreshes keep the same user: no need to reload the profile.
      if (
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'USER_UPDATED'
      ) {
        // Run outside the callback, as Supabase recommends, to avoid a deadlock.
        setTimeout(() => apply(next), 0);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (login: string, password: string) => {
    if (!login.trim() || !password) {
      return 'اكتب رقم التليفون وكلمة السر';
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: toEmail(login),
      password,
    });
    if (error) {
      if (error.code === 'invalid_credentials') {
        return 'رقم التليفون أو كلمة السر غلط';
      }
      if (error.code === 'email_not_confirmed') {
        return 'الحساب ده لسه متفعّلش، كلم مدير التطبيق';
      }
      return 'حصلت مشكلة في الاتصال، جرب تاني';
    }
    const p = await fetchProfile(data.user.id);
    if (!p) {
      await supabase.auth.signOut();
      return 'الحساب ده ملوش صلاحية على التطبيق، كلم مدير التطبيق';
    }
    return null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ loading, session, profile, signIn, signOut }),
    [loading, session, profile, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
