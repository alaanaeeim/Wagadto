import type { FaceResult } from '../native/NativeFaceRecognizer';
import { supabase } from './supabase';

export type Face = { kidId: string; vector: number[] };

export type Match =
  | { kind: 'match'; kidId: string }
  // Could be any of these, most alike first.
  | { kind: 'similar'; kidIds: string[] }
  | { kind: 'unknown' };

// Similarity goes from -1 to 1. Tested on 40 adults from a public face set:
// at 0.55 with a 0.1 lead nobody was recorded as someone else, and 1 stranger
// in 250 was accepted. Children look more alike, so the app also asks for two
// photos in a row and always lets the servant undo.
const SURE = 0.55;
const LEAD = 0.1;
const MAYBE = 0.4;
// How far behind the best one a kid can be and still be offered as a choice.
const CLOSE = 0.15;
const MAX_CHOICES = 6;
// Alike enough to warn that a new kid may already be registered.
const DUPLICATE = 0.5;

// Faces smaller than this share of the picture are people in the background.
const MIN_SIZE = 0.15;

/** Length 1, so multiplying two faces gives how alike they are. */
export function normalize(v: number[]) {
  const length = Math.hypot(...v) || 1;
  return v.map(x => x / length);
}

/** How alike two normalized faces are, from -1 to 1. */
export const similarity = (a: number[], b: number[]) =>
  a.reduce((sum, x, i) => sum + x * b[i], 0);

/** Every kid with how alike the face is, most alike first. */
function rank(embedding: number[], faces: Face[]) {
  const v = normalize(embedding);
  const best = new Map<string, number>();
  for (const face of faces) {
    const score = similarity(face.vector, v);
    best.set(face.kidId, Math.max(score, best.get(face.kidId) ?? -1));
  }
  return [...best]
    .map(([kidId, score]) => ({ kidId, score }))
    .sort((a, b) => b.score - a.score);
}

/** Decides who a face belongs to, or lists everyone it could be. */
export function findMatch(embedding: number[], faces: Face[]): Match {
  const [first, ...rest] = rank(embedding, faces);
  if (!first || first.score < MAYBE) {
    return { kind: 'unknown' };
  }
  if (first.score >= SURE && first.score - (rest[0]?.score ?? -1) >= LEAD) {
    return { kind: 'match', kidId: first.kidId };
  }
  const close = rest.filter(
    x => x.score >= MAYBE && first.score - x.score <= CLOSE,
  );
  return {
    kind: 'similar',
    kidIds: [first, ...close].slice(0, MAX_CHOICES).map(x => x.kidId),
  };
}

/** Registered kids who may be the same person as a new face. */
export function findDuplicates(embedding: number[], faces: Face[]) {
  return rank(embedding, faces)
    .filter(x => x.score >= DUPLICATE)
    .map(x => x.kidId);
}

/**
 * Turns a stream of camera results into decisions, so one bad photo never
 * records anyone: two sure photos in a row, or three for anything else.
 */
export class FaceTracker {
  private last = '';
  private count = 0;
  private rejected = new Set<string>();
  private answered = new Set<string>();

  push(
    result: Pick<FaceResult, 'faces' | 'size' | 'embedding'>,
    faces: Face[],
  ): Match | null {
    if (result.faces === 0 || result.size < MIN_SIZE) {
      // The person left, so the next one starts fresh.
      this.reset();
      this.rejected.clear();
      this.answered.clear();
      return null;
    }
    let match = findMatch(
      result.embedding,
      faces.filter(f => !this.rejected.has(f.kidId)),
    );
    if (match.kind === 'match' && this.rejected.size > 0) {
      // It only looks clear because someone more alike was ruled out: ask.
      match = { kind: 'similar', kidIds: [match.kidId] };
    }
    const key = match.kind === 'match' ? match.kidId : match.kind;
    this.count = key === this.last ? this.count + 1 : 1;
    this.last = key;
    if (this.count !== (match.kind === 'match' ? 2 : 3)) {
      return null;
    }
    // Same person still standing there after the servant chose.
    if (
      match.kind === 'similar' &&
      match.kidIds.every(id => this.answered.has(id))
    ) {
      return null;
    }
    return match;
  }

  /** "Not them": don't suggest these again until the person leaves. */
  reject(kidIds: string[]) {
    kidIds.forEach(id => this.rejected.add(id));
    this.reset();
  }

  /** The servant chose one of these: don't ask again until the person leaves. */
  answer(kidIds: string[]) {
    kidIds.forEach(id => this.answered.add(id));
    this.reset();
  }

  reset() {
    this.last = '';
    this.count = 0;
  }
}

/** What is wrong with a registration photo, or null when it is good. */
export function shotProblem(
  result: Pick<FaceResult, 'faces' | 'size' | 'turn'>,
) {
  if (result.faces === 0) {
    return 'مش شايف وش، قرّب وخلي الوش جوه الإطار';
  }
  if (result.faces > 1) {
    return 'في أكتر من وش، خلي المخدوم لوحده قدام الكاميرا';
  }
  if (result.size < 0.25) {
    return 'قرّب شوية من الوش';
  }
  if (Math.abs(result.turn) >= 0.2) {
    return 'خليه يبص للكاميرا على طول';
  }
  return null;
}

export async function fetchFaces(): Promise<Face[]> {
  const { data, error } = await supabase
    .from('kid_faces')
    .select('kid_id, embedding');
  if (error) {
    throw error;
  }
  return data.map(r => ({
    kidId: r.kid_id as string,
    vector: normalize(r.embedding as number[]),
  }));
}

/** Replaces the kid's face data. Returns false if it failed. */
export async function saveFace(kidId: string, shot: FaceResult) {
  const table = () => supabase.from('kid_faces');
  const saved = await table().upsert(
    {
      kid_id: kidId,
      angle: 'front',
      embedding: shot.embedding,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'kid_id,angle' },
  );
  // Kids registered earlier also have side photos; a new photo replaces them.
  const { error } = saved.error
    ? saved
    : await table().delete().eq('kid_id', kidId).neq('angle', 'front');
  if (error) {
    console.warn('Saving the face failed', error);
  }
  return !error;
}
