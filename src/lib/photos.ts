import {
  ImagePickerResponse,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';
import { supabase } from './supabase';
import { showDialog } from './dialog';

// Built into Hermes, but missing from React Native's types.
declare const atob: (base64: string) => string;
declare const btoa: (bytes: string) => string;

type Bucket = 'kid-photos' | 'person-photos' | 'feast-photos';

/** The bytes of a photo, ready to upload. */
export const bytesOf = (base64: string) =>
  Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer;

/** The other way: bytes as text that an image or a file can hold. */
export function base64Of(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let text = '';
  // In parts, because a call can't take this many arguments at once.
  for (let i = 0; i < bytes.length; i += 8192) {
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(text);
}

// Links are reused while valid, so the phone doesn't download every photo
// again each time a screen opens.
const LINK_SECONDS = 6 * 60 * 60;
const links = new Map<string, { url: string; until: number }>();

/** Adds a temporary link to each row's private photo. */
export async function withPhotos<T extends { photo_path: string | null }>(
  bucket: Bucket,
  rows: T[],
): Promise<(T & { photoUrl: string | null })[]> {
  const now = Date.now();
  const missing = rows
    .map(r => r.photo_path)
    .filter((p): p is string => !!p && (links.get(p)?.until ?? 0) < now);
  if (missing.length > 0) {
    // A failure here only hides the photos; the rest still shows.
    const { data } = await supabase.storage
      .from(bucket)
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

/** Uploads a new photo and removes the old one. Returns its path, or null. */
export async function savePhoto(
  bucket: 'kid-photos' | 'person-photos',
  table: 'kids' | 'profiles',
  row: { id: string; photo_path: string | null },
  base64: string,
) {
  const files = supabase.storage.from(bucket);
  // A new name each time, so no screen shows an old cached photo.
  const path = `${row.id}/${Date.now()}.jpg`;
  const upload = await files.upload(path, bytesOf(base64), {
    contentType: 'image/jpeg',
  });
  if (upload.error) {
    console.warn('Photo upload failed', upload.error);
    return null;
  }
  const link = await supabase
    .from(table)
    .update({ photo_path: path })
    .eq('id', row.id)
    .select('id')
    .single();
  if (link.error) {
    console.warn('Linking photo failed', link.error);
    await files.remove([path]);
    return null;
  }
  if (row.photo_path) {
    await files.remove([row.photo_path]);
  }
  return path;
}

// Clear enough to recognize a face, small enough for mobile data.
const PHOTO = {
  mediaType: 'photo',
  maxWidth: 900,
  maxHeight: 900,
  quality: 0.8,
  includeBase64: true,
  // iPhone photos can be HEIC; the bucket only takes JPEG.
  assetRepresentationMode: 'compatible',
} as const;

export type PickedPhoto = { uri: string; base64: string };

async function pick(
  from: 'camera' | 'library',
  onPhoto: (photo: PickedPhoto) => void,
  onProblem: (problem: string) => void,
) {
  let result: ImagePickerResponse;
  try {
    result = await (from === 'camera'
      ? launchCamera({ ...PHOTO, cameraType: 'back' })
      : launchImageLibrary({ ...PHOTO, selectionLimit: 1 }));
  } catch {
    result = { errorCode: 'others' };
  }
  if (result.didCancel) {
    return;
  }
  const asset = result.assets?.[0];
  if (asset?.uri && asset.base64) {
    onPhoto({ uri: asset.uri, base64: asset.base64 });
  } else {
    onProblem(
      result.errorCode === 'permission'
        ? 'اسمح للتطبيق يستخدم الكاميرا من إعدادات الموبايل'
        : 'مقدرناش ناخد الصورة، جرب تاني',
    );
  }
}

/** Asks for a photo from the camera or the phone's photos. */
export function askForPhoto(
  title: string,
  onPhoto: (photo: PickedPhoto) => void,
  onProblem: (problem: string) => void,
) {
  showDialog({
    title,
    icon: 'camera',
    tiles: true,
    actions: [
      {
        title: 'الكاميرا',
        icon: 'camera',
        onPress: () => pick('camera', onPhoto, onProblem),
      },
      {
        title: 'من الصور',
        icon: 'image',
        onPress: () => pick('library', onPhoto, onProblem),
      },
      { title: 'إلغاء', kind: 'cancel' },
    ],
  });
}
