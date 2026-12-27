import { byPosition } from './classes';
import { addMonths, toISODate, todayISO } from './dates';
import { savePhoto, withPhotos } from './photos';
import { supabase } from './supabase';

const BUCKET = 'kid-photos';

const COLUMNS =
  'id, full_name, phone, family_phone, birth_date, photo_path, created_at, class_id, class:classes(name, position, stage:stages(id, name, position))';

type Place = { name: string; position: number };

export type Kid = {
  id: string;
  full_name: string;
  phone: string | null;
  family_phone: string;
  /** YYYY-MM-DD */
  birth_date: string | null;
  photo_path: string | null;
  created_at: string;
  class_id: string | null;
  class: (Place & { stage: Place & { id: string } }) | null;
  /** Temporary link to the private photo. */
  photoUrl: string | null;
};

export type KidInput = Pick<
  Kid,
  'full_name' | 'phone' | 'family_phone' | 'birth_date' | 'class_id'
>;

// The client can't tell that a kid has one class, not a list of them.
type KidRow = Omit<Kid, 'photoUrl'>;

export type AttendanceRow = {
  kid_id: string;
  meeting_date: string;
  /** False when a servant marked the kid absent. */
  present: boolean;
};

export const firstName = (kid: Kid) => kid.full_name.split(' ')[0];

/** "تالتة ابتدائي", or null for a kid without a class. */
export const className = (kid: Kid) =>
  kid.class ? `${kid.class.name} ${kid.class.stage.name}` : null;

/** Stands for the kids who have no class. */
export const NO_CLASS = 'none';

/** Which kids a list shows; null means all of them. */
export type KidFilter = { stageId: string | null; classId: string | null };
export const ALL_KIDS: KidFilter = { stageId: null, classId: null };

const stageOf = (kid: Kid) => kid.class?.stage.id ?? NO_CLASS;

export const matches = (kid: Kid, { stageId, classId }: KidFilter) =>
  (stageId === null || stageOf(kid) === stageId) &&
  (classId === null || kid.class_id === classId);

export type KidSection = {
  key: string;
  stageId: string;
  /** Only on the first class of a stage, to start it with a title. */
  stage: { name: string; count: number } | null;
  className: string | null;
  data: Kid[];
};

/** The kids of each class, by stage; those without a class come last. */
export function kidSections(kids: Kid[]): KidSection[] {
  const groups = new Map<string, Kid[]>();
  for (const kid of kids) {
    const id = kid.class_id ?? NO_CLASS;
    const group = groups.get(id) ?? [];
    group.push(kid);
    groups.set(id, group);
  }
  const sorted = [...groups].sort(([, [a]], [, [b]]) =>
    a.class && b.class
      ? byPosition(a.class.stage, b.class.stage) || byPosition(a.class, b.class)
      : Number(!a.class) - Number(!b.class),
  );
  return sorted.map(([key, data], i) => {
    const stageId = stageOf(data[0]);
    const first = i === 0 || stageOf(sorted[i - 1][1][0]) !== stageId;
    return {
      key,
      stageId,
      stage: first
        ? {
            name: data[0].class?.stage.name ?? 'من غير فصل',
            count: kids.filter(k => stageOf(k) === stageId).length,
          }
        : null,
      className: data[0].class?.name ?? null,
      data,
    };
  });
}

export async function fetchKids() {
  const { data, error } = await supabase
    .from('kids')
    .select(COLUMNS)
    .order('full_name');
  if (error) {
    throw error;
  }
  return withPhotos(BUCKET, data as unknown as KidRow[]);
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
  return (await withPhotos(BUCKET, [data as unknown as KidRow]))[0];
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
  const kid: Kid = {
    ...(data as unknown as KidRow),
    photoUrl: existing?.photoUrl ?? null,
  };
  if (!photoBase64) {
    return { kid, photoFailed: false };
  }
  const photo_path = await savePhoto(BUCKET, 'kids', kid, photoBase64);
  return photo_path
    ? { kid: { ...kid, photo_path }, photoFailed: false }
    : { kid, photoFailed: true };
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

/**
 * Attendance from one date up to (not including) another: of everyone, or of
 * one class (null: the kids without a class).
 */
async function fetchBetween(
  from: string,
  before?: string,
  classId?: string | null,
) {
  const rows: AttendanceRow[] = [];
  for (;;) {
    let query = supabase
      .from('attendance')
      .select('kid_id, meeting_date, present, kids!inner(class_id)')
      .gte('meeting_date', from);
    if (before) {
      query = query.lt('meeting_date', before);
    }
    if (classId !== undefined) {
      query =
        classId === null
          ? query.is('kids.class_id', null)
          : query.eq('kids.class_id', classId);
    }
    const { data, error } = await query
      .order('meeting_date', { ascending: false })
      .order('kid_id')
      .range(rows.length, rows.length + PAGE - 1);
    if (error) {
      throw error;
    }
    rows.push(
      ...data.map(({ kid_id, meeting_date, present }) => ({
        kid_id,
        meeting_date,
        present,
      })),
    );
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

/** Attendance of a class in one YYYY-MM month, newest first. */
export const fetchMonth = (month: string, classId: string | null) =>
  fetchBetween(`${month}-01`, `${addMonths(month, 1)}-01`, classId);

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

/** A kid's meetings since they were added, oldest first, from their class's rows. */
export function kidDays(kid: Kid, rows: AttendanceRow[]) {
  const joined = joinedOn(kid);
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

const joinedOn = (kid: Kid) => toISODate(new Date(kid.created_at));

/** The kids and the attendance of each class; classes meet on their own days. */
function byClass(kids: Kid[], rows: AttendanceRow[]) {
  const groups = new Map<string, { kids: Kid[]; rows: AttendanceRow[] }>();
  const groupOf = new Map<string, { kids: Kid[]; rows: AttendanceRow[] }>();
  for (const kid of kids) {
    const id = kid.class_id ?? NO_CLASS;
    const group = groups.get(id) ?? { kids: [], rows: [] };
    groups.set(id, group);
    group.kids.push(kid);
    groupOf.set(kid.id, group);
  }
  rows.forEach(r => groupOf.get(r.kid_id)?.rows.push(r));
  return [...groups.values()];
}

/** The newest meeting, counting only the classes that met that day. */
export function lastMeeting(kids: Kid[], rows: AttendanceRow[]) {
  const date = meetingDates(rows)[0];
  if (!date) {
    return null;
  }
  const marks = new Map(
    rows.filter(r => r.meeting_date === date).map(r => [r.kid_id, r.present]),
  );
  const expected = byClass(kids, rows)
    .filter(group => group.kids.some(k => marks.has(k.id)))
    .flatMap(group => group.kids)
    .filter(k => marks.has(k.id) || joinedOn(k) <= date);
  const present = expected.filter(k => marks.get(k.id)).length;
  return { date, present, total: expected.length };
}

/**
 * Kids who missed the last two meetings of their class or more. Today is left
 * out until the kid is recorded, since attendance may still be going on.
 */
export function needFollowUp(
  kids: Kid[],
  rows: AttendanceRow[],
  today = todayISO(),
) {
  return byClass(kids, rows)
    .flatMap(group => {
      const dates = meetingDates(group.rows);
      const present = new Set(
        group.rows
          .filter(r => r.present)
          .map(r => `${r.kid_id} ${r.meeting_date}`),
      );
      return group.kids.map(kid => {
        const joined = joinedOn(kid);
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
      });
    })
    .filter(x => x.missed >= 2)
    .sort((a, b) => b.missed - a.missed);
}
