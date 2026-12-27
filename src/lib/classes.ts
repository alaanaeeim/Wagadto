import type { Role } from '../auth/AuthProvider';
import { withPhotos } from './photos';
import { supabase } from './supabase';

export type SchoolClass = {
  id: string;
  name: string;
  position: number;
  kids: number;
  servants: string[];
  servantIds: string[];
};

export type Stage = {
  id: string;
  name: string;
  position: number;
  classes: SchoolClass[];
};

export type Person = {
  id: string;
  full_name: string;
  /** What they log in with; null for accounts made before phone login. */
  phone: string | null;
  /** YYYY-MM-DD */
  birth_date: string | null;
  photo_path: string | null;
  /** Temporary link to the private photo. */
  photoUrl: string | null;
  role: Role;
  classIds: string[];
  stageIds: string[];
};

type Placed = { name: string; position: number };

/** The order they were added in, then by name. */
export const byPosition = (a: Placed, b: Placed) =>
  a.position - b.position || a.name.localeCompare(b.name, 'ar');

type StageRow = Omit<Stage, 'classes'> & {
  classes: (Placed & {
    id: string;
    kids: { count: number }[];
    class_servants: {
      profile_id: string;
      profiles: { full_name: string } | null;
    }[];
  })[];
};

/** The stages and classes the user works in; the owner gets all of them. */
export async function fetchStages(): Promise<Stage[]> {
  const { data, error } = await supabase
    .from('stages')
    .select(
      'id, name, position, classes(id, name, position, kids(count), class_servants(profile_id, profiles(full_name)))',
    );
  if (error) {
    throw error;
  }
  return (data as unknown as StageRow[])
    .map(stage => ({
      ...stage,
      classes: stage.classes
        .map(({ id, name, position, kids, class_servants }) => ({
          id,
          name,
          position,
          kids: kids[0]?.count ?? 0,
          servantIds: class_servants.map(s => s.profile_id),
          servants: class_servants.flatMap(s => s.profiles?.full_name ?? []),
        }))
        .sort(byPosition),
    }))
    .sort(byPosition);
}

const nextPosition = (items: Placed[]) =>
  Math.max(-1, ...items.map(x => x.position)) + 1;

export async function addStage(name: string, stages: Stage[]) {
  const { error } = await supabase
    .from('stages')
    .insert({ name, position: nextPosition(stages) });
  if (error) {
    throw error;
  }
}

export async function addClass(name: string, stage: Stage) {
  const { error } = await supabase.from('classes').insert({
    name,
    stage_id: stage.id,
    position: nextPosition(stage.classes),
  });
  if (error) {
    throw error;
  }
}

type Table = 'stages' | 'classes';

// Asking for the row back makes these fail if nothing was changed.
export async function rename(table: Table, id: string, name: string) {
  const { error } = await supabase
    .from(table)
    .update({ name })
    .eq('id', id)
    .select('id')
    .single();
  if (error) {
    throw error;
  }
}

export async function remove(table: Table, id: string) {
  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', id)
    .select('id')
    .single();
  if (error) {
    throw error;
  }
}

const USUAL = [
  {
    name: 'ابتدائي',
    classes: ['أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة'],
  },
  { name: 'إعدادي', classes: ['أولى', 'تانية', 'تالتة'] },
  { name: 'ثانوي', classes: ['أولى', 'تانية', 'تالتة'] },
];

/** Adds the usual school stages with their classes, to an empty list. */
export async function addUsualStages() {
  const { data, error } = await supabase
    .from('stages')
    .insert(USUAL.map(({ name }, position) => ({ name, position })))
    .select('id, name');
  if (error) {
    throw error;
  }
  const { error: classError } = await supabase.from('classes').insert(
    USUAL.flatMap(stage =>
      stage.classes.map((name, position) => ({
        name,
        position,
        stage_id: data.find(s => s.name === stage.name)?.id,
      })),
    ),
  );
  if (classError) {
    throw classError;
  }
}

/** What to tell the user when saving a stage or class failed. */
export function saveProblem(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  if (code === '23505') {
    return 'الاسم ده موجود قبل كده';
  }
  if (code === '23503') {
    return 'لسه فيه بيانات جواه، انقلها أو امسحها الأول';
  }
  return 'اتأكد من النت وجرب تاني';
}

/** Waits for a change. Returns what went wrong, or null. */
export async function attempt(change: Promise<void>) {
  try {
    await change;
    return null;
  } catch (e) {
    console.warn('Saving failed', e);
    return saveProblem(e);
  }
}

type PersonRow = Omit<Person, 'photoUrl' | 'classIds' | 'stageIds'> & {
  class_servants: { class_id: string }[];
  stage_admins: { stage_id: string }[];
};

/** Every account in the app. Only the owner can read them all. */
export async function fetchPeople(): Promise<Person[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, full_name, phone, birth_date, photo_path, role, class_servants(class_id), stage_admins(stage_id)',
    )
    .order('full_name');
  if (error) {
    throw error;
  }
  return withPhotos(
    'person-photos',
    (data as unknown as PersonRow[]).map(
      ({ class_servants, stage_admins, ...person }) => ({
        ...person,
        classIds: class_servants.map(x => x.class_id),
        stageIds: stage_admins.map(x => x.stage_id),
      }),
    ),
  );
}

/** "تالتة ابتدائي، رابعة ابتدائي", or null when they have no place yet. */
export function placesLabel(person: Person, stages: Stage[]) {
  const names =
    person.role === 'stage_admin'
      ? stages.filter(s => person.stageIds.includes(s.id)).map(s => s.name)
      : stages.flatMap(s =>
          s.classes
            .filter(c => person.classIds.includes(c.id))
            .map(c => `${c.name} ${s.name}`),
        );
  return names.length > 0 ? names.join('، ') : null;
}
