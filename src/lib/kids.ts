import { addMonths, toISODate, todayISO } from './dates';
import { supabase } from './supabase';

// Built into Hermes, but missing from React Native's types.
declare const atob: (base64: string) => string;

const BUCKET = 'kid-photos';
const COLUMNS =
  'id, full_name, phone, family_phone, birth_date, photo_path, created_at';

export type Kid = {
  id: string;
  full_name: string;
  phone: string | null;
  family_phone: string;
  /** YYYY-MM-DD */
  birth_date: string | null;
  photo_path: string | null;
  created_at: string;
  /** Temporary link to the private photo. */
  photoUrl: string | null;
};

export type KidInput = Pick<
  Kid,
  'full_name' | 'phone' | 'family_phone' | 'birth_date'
>;

export type AttendanceRow = {
  kid_id: string;
  meeting_date: string;
  /** False when a servant marked the kid absent. */
  present: boolean;
};

export const firstName = (kid: Kid) => kid.full_name.split(' ')[0];

// Links are reused while valid, so the phone doesn't download every photo
// again each time a screen opens.
const LINK_SECONDS = 6 * 60 * 60;
const links = new Map<string, { url: string; until: number }>();

async function withPhotos(rows: Omit<Kid, 'photoUrl'>[]): Promise<Kid[]> {
  const now = Date.now();
  const missing = rows
    .map(r => r.photo_path)
    .filter((p): p is string => !!p && (links.get(p)?.until ?? 0) < now);
  if (missing.length > 0) {
    // A failure here only hides the photos; the kids still show.
    const { data } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(missing, LINK_SECONDS);
    data?.forEach(item => {
      if (item.path && item.signedUrl) {
        links.set(item.path, {
          url: item.signedUrl,
          until: now + (LINK_SECONDS - 60 * 60) * 1000,
        });
      }
    });
  }
  return rows.map(r => ({
    ...r,
    photoUrl: (r.photo_path && links.get(r.photo_path)?.url) || null,
  }));
}

export async function fetchKids() {
  const { data, error } = await supabase
    .from('kids')
    .select(COLUMNS)
    .order('full_name');
  if (error) {
    throw error;
  }
  return withPhotos(data);
}

export async function fetchKid(id: string) {
  const { data, error } = await supabase
    .from('kids')
    .select(COLUMNS)
    .eq('id', id)
    .single();
  if (error) {
    throw error;
  }
  return (await withPhotos([data]))[0];
}

/**
 * Saves the kid, then the new photo if there is one. The kid stays saved when
 * only the photo fails, so nothing typed is lost.
 */
export async function saveKid(
  input: KidInput,
  existing: Kid | null,
  photoBase64: string | null,
): Promise<{ kid: Kid; photoFailed: boolean }> {
  const table = supabase.from('kids');
  const { data, error } = await (existing
    ? table.update(input).eq('id', existing.id)
    : table.insert(input)
  )
    .select(COLUMNS)
    .single();
  if (error) {
    throw error;
  }
  const kid: Kid = { ...data, photoUrl: existing?.photoUrl ?? null };
  if (!photoBase64) {
    return { kid, photoFailed: false };
  }
  const photo_path = await savePhoto(kid, photoBase64);
  return photo_path
    ? { kid: { ...kid, photo_path }, photoFailed: false }
    : { kid, photoFailed: true };
}

/** Uploads a new photo and removes the old one. Returns its path, or null. */
async function savePhoto(kid: Kid, base64: string) {
  // A new name each time, so no screen shows an old cached photo.
  const path = `${kid.id}/${Date.now()}.jpg`;
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const upload = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes.buffer, { contentType: 'image/jpeg' });
  if (upload.error) {
    console.warn('Photo upload failed', upload.error);
    return null;
  }
  const link = await supabase
    .from('kids')
    .update({ photo_path: path })
    .eq('id', kid.id)
    .select('id')
    .single();
  if (link.error) {
    console.warn('Linking photo failed', link.error);
    await supabase.storage.from(BUCKET).remove([path]);
    return null;
  }
  if (kid.photo_path) {
    await supabase.storage.from(BUCKET).remove([kid.photo_path]);
  }
  return path;
}

/** Deletes a kid for good, with their photos, face data and attendance. */
export async function deleteKid(id: string) {
  // Photos go first: once the kid is gone, the security rules no longer let
  // anyone reach them. The database deletes the rest along with the kid.
  const bucket = supabase.storage.from(BUCKET);
  const { data: files, error: listError } = await bucket.list(id);
  if (listError) {
    throw listError;
  }
  if (files.length > 0) {
    const { error } = await bucket.remove(files.map(f => `${id}/${f.name}`));
    if (error) {
      throw error;
    }
  }
  // Asking for the row back makes this fail if nothing was deleted.
  const { error } = await supabase
    .from('kids')
    .delete()
    .eq('id', id)
    .select('id')
    .single();
  if (error) {
    throw error;
  }
}

// Supabase returns at most this many rows at a time.
const PAGE = 1000;

/** Everyone's attendance from one date up to (not including) another. */
async function fetchBetween(from: string, before?: string) {
  const rows: AttendanceRow[] = [];
  for (;;) {
    let query = supabase
      .from('attendance')
      .select('kid_id, meeting_date, present')
      .gte('meeting_date', from);
    if (before) {
      query = query.lt('meeting_date', before);
    }
    const { data, error } = await query
      .order('meeting_date', { ascending: false })
      .order('kid_id')
      .range(rows.length, rows.length + PAGE - 1);
    if (error) {
      throw error;
    }
    rows.push(...data);
    if (data.length < PAGE) {
      return rows;
    }
  }
}

/** Attendance of the last two months, newest first. */
export function fetchAttendance() {
  const since = new Date();
  since.setDate(since.getDate() - 60);
  return fetchBetween(toISODate(since));
}

/** Attendance of one YYYY-MM month, newest first. */
export const fetchMonth = (month: string) =>
  fetchBetween(`${month}-01`, `${addMonths(month, 1)}-01`);

export async function fetchPresentIds(date: string) {
  const { data, error } = await supabase
    .from('attendance')
    .select('kid_id')
    .eq('meeting_date', date)
    .eq('present', true);
  if (error) {
    throw error;
  }
  return new Set(data.map(r => r.kid_id as string));
}

/** True: present, false: marked absent, null: not marked. */
export async function fetchStatus(kidId: string, date: string) {
  const { data, error } = await supabase
    .from('attendance')
    .select('present')
    .eq('kid_id', kidId)
    .eq('meeting_date', date)
    .maybeSingle();
  if (error) {
    throw error;
  }
  return data ? (data.present as boolean) : null;
}

/** Marks a kid present or absent on a day, or clears the mark with null. */
export async function setStatus(
  kidId: string,
  date: string,
  present: boolean | null,
) {
  const { error } =
    present === null
      ? await supabase
          .from('attendance')
          .delete()
          .eq('kid_id', kidId)
          .eq('meeting_date', date)
      : await supabase
          .from('attendance')
          .upsert(
            { kid_id: kidId, meeting_date: date, present },
            { onConflict: 'kid_id,meeting_date' },
          );
  if (error) {
    throw error;
  }
}

/** A kid's meetings since they were added, oldest first. */
export function kidDays(kid: Kid, rows: AttendanceRow[]) {
  const joined = toISODate(new Date(kid.created_at));
  const mine = new Map(
    rows.filter(r => r.kid_id === kid.id).map(r => [r.meeting_date, r.present]),
  );
  return meetingDates(rows)
    .filter(date => date >= joined || mine.has(date))
    .reverse()
    .map(date => ({ date, present: mine.get(date) ?? false }));
}

/** Days with at least one kid recorded, newest first. */
export function meetingDates(rows: AttendanceRow[]) {
  return [...new Set(rows.map(r => r.meeting_date))].sort().reverse();
}

/**
 * Kids who missed the last two meetings or more. Today is left out until the
 * kid is recorded, since attendance may still be going on.
 */
export function needFollowUp(
  kids: Kid[],
  rows: AttendanceRow[],
  today = todayISO(),
) {
  const dates = meetingDates(rows);
  const present = new Set(
    rows.filter(r => r.present).map(r => `${r.kid_id} ${r.meeting_date}`),
  );
  return kids
    .map(kid => {
      const joined = toISODate(new Date(kid.created_at));
      let missed = 0;
      for (const date of dates) {
        if (present.has(`${kid.id} ${date}`)) {
          break;
        }
        if (date !== today && date >= joined) {
          missed++;
        }
      }
      return { kid, missed };
    })
    .filter(x => x.missed >= 2)
    .sort((a, b) => b.missed - a.missed);
}
