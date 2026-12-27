// وجدته: creates and updates login accounts, for the owner only.
// Deploy in Supabase: Edge Functions → manage-person → Code, replace
// everything with this file, and deploy. Keep "Verify JWT" on.
// Needs migration 0007.
//
// It runs on Supabase because these actions need the secret key, which must
// never be inside the app. Supabase provides the keys used here by itself.
import { createClient } from 'npm:@supabase/supabase-js@2';

// People log in with their phone number, stored as <phone>@wagadto.app. Same
// as USERNAME_DOMAIN in src/auth/AuthProvider.tsx.
const toEmail = (phone: string) => `${phone}@wagadto.app`;
const PHONE = /^01[0125]\d{8}$/;

const url = Deno.env.get('SUPABASE_URL')!;
const key = (keys: string, legacy: string) =>
  JSON.parse(Deno.env.get(keys) ?? '{}').default ?? Deno.env.get(legacy)!;
const publicKey = key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
const secretKey = key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
const auth = { persistSession: false, autoRefreshToken: false };

const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status });

/** Easy to read out and type, like wgd-482-715. Changed at the first login. */
function newPassword() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  const digits = String(n).padStart(6, '0');
  return `wgd-${digits.slice(0, 3)}-${digits.slice(3)}`;
}

Deno.serve(async req => {
  if (req.method !== 'POST') {
    return reply(405, { error: 'method_not_allowed' });
  }

  // Acts as the person who called, so the database decides who they are.
  const caller = createClient(url, publicKey, {
    auth,
    global: {
      headers: { Authorization: req.headers.get('Authorization') ?? '' },
    },
  });
  const { data: isOwner, error: ownerError } = await caller.rpc(
    'is_super_admin',
  );
  if (ownerError || isOwner !== true) {
    return reply(403, { error: 'not_allowed' });
  }

  const body = await req.json().catch(() => null);
  const accounts = createClient(url, secretKey, { auth }).auth.admin;

  const goodDetails =
    typeof body?.full_name === 'string' &&
    body.full_name.trim() !== '' &&
    typeof body.phone === 'string' &&
    PHONE.test(body.phone);

  const assign = (id: string) =>
    caller.rpc('assign_person', {
      person: id,
      person_name: body.full_name,
      person_phone: body.phone,
      person_birth_date: body.birth_date ?? null,
      new_role: body.role,
      class_ids: body.class_ids ?? [],
      stage_ids: body.stage_ids ?? [],
    });
  const mustChange = (id: string) =>
    caller
      .from('profiles')
      .update({ must_change_password: true })
      .eq('id', id)
      .select('id')
      .single();
  const failed = (what: string, code?: string) => {
    console.error(what, code);
    return code === 'email_exists'
      ? reply(409, { error: 'phone_taken' })
      : reply(500, { error: 'failed' });
  };

  if (body?.action === 'create' && goodDetails) {
    const password = newPassword();
    const { data, error } = await accounts.createUser({
      email: toEmail(body.phone),
      password,
      email_confirm: true,
      user_metadata: { full_name: body.full_name },
    });
    if (error) {
      return failed('Creating the account failed', error.code);
    }
    // The database already added a profile; fill it in.
    const id = data.user.id;
    const problem = (await assign(id)).error ?? (await mustChange(id)).error;
    if (problem) {
      // Don't leave half an account behind, so the owner can just try again.
      await accounts.deleteUser(id);
      return failed('Filling the profile failed', problem.code);
    }
    return reply(200, { id, password });
  }

  // The rest changes someone who already exists, but never the owner.
  if (typeof body?.id !== 'string') {
    return reply(400, { error: 'bad_input' });
  }
  const { data: person } = await caller
    .from('profiles')
    .select('role')
    .eq('id', body.id)
    .maybeSingle();
  if (!person || person.role === 'super_admin') {
    return reply(403, { error: 'not_allowed' });
  }

  if (body.action === 'update' && goodDetails) {
    const { data, error: readError } = await accounts.getUserById(body.id);
    if (readError) {
      return failed('Reading the account failed', readError.code);
    }
    const before = data.user.email!;
    const email = toEmail(body.phone);
    if (email !== before) {
      const { error } = await accounts.updateUserById(body.id, {
        email,
        email_confirm: true,
      });
      if (error) {
        return failed('Changing the login failed', error.code);
      }
    }
    const { error } = await assign(body.id);
    if (error) {
      if (email !== before) {
        await accounts.updateUserById(body.id, {
          email: before,
          email_confirm: true,
        });
      }
      return failed('Saving the person failed', error.code);
    }
    return reply(200, { id: body.id });
  }

  if (body.action === 'reset_password') {
    const password = newPassword();
    const { error } = await accounts.updateUserById(body.id, { password });
    if (error) {
      return failed('Changing the password failed', error.code);
    }
    // After the change, because changing a password clears this mark.
    const { error: markError } = await mustChange(body.id);
    if (markError) {
      console.error('Marking the password failed', markError.code);
    }
    return reply(200, { id: body.id, password });
  }

  return reply(400, { error: 'bad_input' });
});
