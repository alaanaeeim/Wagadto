import AsyncStorage from '@react-native-async-storage/async-storage';
import { toISODate } from './dates';
import { bytesOf, withPhotos } from './photos';
import { supabase } from './supabase';

const BUCKET = 'feast-photos';

export type FeastNote = { value: number; total: number };

export type FeastCard = {
  id: string;
  feast_id: string;
  /** 1 for the first child of the feast. */
  number: number;
  /** The gift, in pounds. */
  value: number;
  photo_path: string | null;
  /** A link to the saved photo, or the photo itself until it is uploaded. */
  photoUrl: string | null;
};

export type Feast = {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  feast_date: string;
  notes: FeastNote[];
};

export const GIFT_VALUES = [5, 10, 20];

/** Coptic Christmas, January 7: this year's until February, then the next. */
export function nextFeastDate(now = new Date()) {
  const year = now.getFullYear() + (now.getMonth() >= 2 ? 1 : 0);
  return `${year}-01-07`;
}

/** Whole days from today until a date; negative once it has passed. */
export function daysUntil(iso: string, now = new Date()) {
  const day = (s: string) => Date.parse(`${s}T00:00:00Z`) / 86400000;
  return day(iso) - day(toISODate(now));
}

/** What was given and what is left of each value. */
export function giftSummary(notes: FeastNote[], cards: FeastCard[]) {
  const rows = notes.map(note => {
    const given = cards.filter(c => c.value === note.value).length;
    return { ...note, given, left: Math.max(0, note.total - given) };
  });
  const sum = (of: (row: (typeof rows)[number]) => number) =>
    rows.reduce((all, row) => all + of(row), 0);
  return {
    rows,
    left: sum(r => r.left),
    money: sum(r => r.total * r.value),
    moneyGiven: sum(r => r.given * r.value),
  };
}

/** This season's feast with its cards, newest first; null before it is set. */
export async function fetchFeast() {
  const { data, error } = await supabase
    .from('feasts')
    .select('id, title, feast_date, notes:feast_notes(value, total)')
    .eq('feast_date', nextFeastDate())
    .maybeSingle();
  if (error) {
    throw error;
  }
  if (!data) {
    return null;
  }
  const feast = data as unknown as Feast;
  feast.notes.sort((a, b) => a.value - b.value);
  const { data: rows, error: cardsError } = await supabase
    .from('feast_cards')
    .select('id, feast_id, number, value, photo_path')
    .eq('feast_id', feast.id)
    .order('number', { ascending: false });
  if (cardsError) {
    throw cardsError;
  }
  const cards: FeastCard[] = await withPhotos(
    BUCKET,
    rows as Omit<FeastCard, 'photoUrl'>[],
  );
  const waiting = await waitingPhotos();
  return {
    feast,
    cards: cards.map(c => ({
      ...c,
      photoUrl: c.photoUrl ?? waiting.get(c.id) ?? null,
    })),
  };
}

/** Creates this season's feast, or changes how many notes there are. */
export async function saveFeast(feast: Feast | null, notes: FeastNote[]) {
  let id = feast?.id;
  if (!id) {
    const { data, error } = await supabase
      .from('feasts')
      .insert({ title: 'عيد ميلاد مجيد', feast_date: nextFeastDate() })
      .select('id')
      .single();
    if (error) {
      throw error;
    }
    id = data.id as string;
  }
  const { error } = await supabase
    .from('feast_notes')
    .upsert(notes.map(n => ({ feast_id: id, ...n })));
  if (error) {
    throw error;
  }
}

/** Faces of a gift are only kept for a week; this deletes the older ones. */
export async function forgetOldFaces() {
  const { error } = await supabase.rpc('forget_feast_faces');
  if (error) {
    console.warn('Forgetting old faces failed', error);
  }
}

export class NoGiftsLeft extends Error {}

const TIMEOUT = 12000;

/**
 * Draws a random gift. Asking again with the same `cardId` is safe: it returns
 * the same card. `already` means this child had a card before.
 */
export async function drawGift(request: {
  cardId: string;
  feastId: string;
  face: number[];
  /** The servant said this isn't the child who had a card. */
  different: boolean;
}): Promise<{ card: FeastCard; already: boolean }> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT);
  try {
    const { data, error } = await supabase
      .rpc('draw_gift', {
        p_card: request.cardId,
        p_feast: request.feastId,
        // Kids aren't registered yet, so every child is a guest for now.
        p_kid: null,
        p_face: request.face,
        p_different: request.different,
      })
      .abortSignal(stop.signal)
      .single();
    if (error) {
      throw error.message.includes('no_gifts_left') ? new NoGiftsLeft() : error;
    }
    const drawn = data as { card_id: string; already: boolean };
    const card = await supabase
      .from('feast_cards')
      .select('id, feast_id, number, value, photo_path')
      .eq('id', drawn.card_id)
      .abortSignal(stop.signal)
      .single();
    if (card.error) {
      throw card.error;
    }
    const [withPhoto] = await withPhotos(BUCKET, [
      card.data as Omit<FeastCard, 'photoUrl'>,
    ]);
    return { card: withPhoto, already: drawn.already };
  } finally {
    clearTimeout(timer);
  }
}

/** Deletes cards with their photos; their notes can be given again. */
export async function deleteCards(cards: FeastCard[]): Promise<void> {
  // Photos first: without its card, a photo would stay with no way to find it.
  const paths = cards.map(c => pathOf(c));
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .remove(paths.slice(i, i + 100));
    if (error) {
      throw error;
    }
  }
  await AsyncStorage.removeMany(cards.map(c => PREFIX + c.id));
  for (let i = 0; i < cards.length; i += 100) {
    const { error } = await supabase
      .from('feast_cards')
      .delete()
      .in(
        'id',
        cards.slice(i, i + 100).map(c => c.id),
      );
    if (error) {
      throw error;
    }
  }
}

// Photos wait on the phone until they are uploaded, so a bad connection or
// closing the app never loses one.
const PREFIX = 'feast-photo:';

const pathOf = (card: Pick<FeastCard, 'id' | 'feast_id'>) =>
  `${card.feast_id}/${card.id}.jpg`;

const dataUri = (base64: string) => `data:image/jpeg;base64,${base64}`;

type Waiting = { id: string; feast_id: string; base64: string };

async function waitingPhotos() {
  const keys = (await AsyncStorage.getAllKeys()).filter(k =>
    k.startsWith(PREFIX),
  );
  const photos = new Map<string, string>();
  for (const key of keys) {
    const text = await AsyncStorage.getItem(key);
    if (text) {
      const photo = JSON.parse(text) as Waiting;
      photos.set(photo.id, dataUri(photo.base64));
    }
  }
  return photos;
}

/** Keeps a card's photo on the phone, then uploads whatever is waiting. */
export async function keepPhoto(card: FeastCard, base64: string) {
  const photo: Waiting = { id: card.id, feast_id: card.feast_id, base64 };
  await AsyncStorage.setItem(PREFIX + card.id, JSON.stringify(photo));
  uploadPhotos();
}

let uploading: Promise<number> | null = null;

/** Uploads the waiting photos. Returns how many are still waiting. */
export function uploadPhotos(): Promise<number> {
  uploading ??= upload().finally(() => {
    uploading = null;
  });
  return uploading;
}

async function upload() {
  let failed = 0;
  const tried = new Set<string>();
  for (;;) {
    // Looks again each time: more photos can arrive while uploading.
    const key = (await AsyncStorage.getAllKeys()).find(
      k => k.startsWith(PREFIX) && !tried.has(k),
    );
    if (!key) {
      return failed;
    }
    tried.add(key);
    try {
      const text = await AsyncStorage.getItem(key);
      if (text) {
        await uploadOne(JSON.parse(text) as Waiting);
        await AsyncStorage.removeItem(key);
      }
    } catch (e) {
      console.warn('Uploading a card photo failed', e);
      failed++;
    }
  }
}

async function uploadOne(photo: Waiting) {
  const files = supabase.storage.from(BUCKET);
  const path = pathOf(photo);
  const { error } = await files.upload(path, bytesOf(photo.base64), {
    contentType: 'image/jpeg',
  });
  // Already there: an earlier upload arrived but its answer was lost.
  if (error && !/exists|duplicate/i.test(error.message)) {
    throw error;
  }
  const saved = await supabase
    .from('feast_cards')
    .update({ photo_path: path })
    .eq('id', photo.id)
    .select('id');
  if (saved.error) {
    throw saved.error;
  }
  if (saved.data.length === 0) {
    // The card was deleted meanwhile.
    await files.remove([path]);
  }
}

/** A random UUID, for ids chosen on the phone. */
export const newId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const n = Math.floor(Math.random() * 16);
    return (c === 'x' ? n : 8 + (n % 4)).toString(16);
  });
