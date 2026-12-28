import { Image as RNImage, PermissionsAndroid, Platform } from 'react-native';
import { Image, Images } from 'react-native-nitro-image';
import { CARD, CARDS, DOOR } from '../components/feast/FeastCardView';
import Gallery from '../native/NativeGallery';
import type { FeastCard } from './feast';
import { bytesOf } from './photos';

// An album of its own in the phone's gallery.
const ALBUM = '/storage/emulated/0/Pictures/Wagadto';
const JPEG_QUALITY = 95;

const decode = (buffer: ArrayBuffer) =>
  // Only the bytes are read; the size and format come from inside them.
  Images.loadFromEncodedImageDataAsync({
    buffer,
    width: 0,
    height: 0,
    imageFormat: 'jpg',
  });

function download(url: string) {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', url);
    request.responseType = 'arraybuffer';
    request.timeout = 25000;
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve(request.response as ArrayBuffer)
        : reject(new Error(`Download failed: ${request.status}`));
    request.onerror = () => reject(new Error('Download failed'));
    request.ontimeout = () => reject(new Error('Download timed out'));
    request.send();
  });
}

export function loadPhoto(uri: string) {
  const inline = uri.startsWith('data:');
  return inline
    ? decode(bytesOf(uri.slice(uri.indexOf(',') + 1)))
    : download(uri).then(decode);
}

export async function loadArt(value: number) {
  const uri = RNImage.resolveAssetSource(CARDS[value] ?? CARDS[20])?.uri;
  if (!uri) {
    throw new Error('The card art is missing');
  }
  // From Metro while developing, and from inside the app once it is built.
  return uri.startsWith('http')
    ? download(uri).then(decode)
    : Images.loadFromResourcesAsync(uri);
}

/** Runs `work` and frees the image, which holds megabytes, right after. */
async function using<T>(image: Image, work: (image: Image) => Promise<T>) {
  try {
    return await work(image);
  } finally {
    image.dispose();
  }
}

type Box = { left: number; top: number; width: number; height: number };

function drawInto(base: Image, image: Image, box: Box) {
  // nitro-image 0.15 on Android takes the right and bottom edges where it
  // asks for a width and height. Check this when updating it.
  const edges = Platform.OS === 'android';
  return base.renderIntoAsync(
    image,
    box.left,
    box.top,
    box.width + (edges ? box.left : 0),
    box.height + (edges ? box.top : 0),
  );
}

/** The part of a photo that shows in the door, as on the screen. */
export function coverOf(width: number, height: number) {
  const scale = Math.max(DOOR.width / width, DOOR.height / height);
  const w = Math.min(width, Math.round(DOOR.width / scale));
  const h = Math.min(height, Math.round(DOOR.height / scale));
  const x = Math.floor((width - w) / 2);
  const y = Math.floor((height - h) / 2);
  return [x, y, x + w, y + h] as const;
}

/** The card as one picture, 1200 × 1800: 10 × 15 cm in print. */
export async function drawCard(photo: Image, art: Image): Promise<Image> {
  const blank = await Images.createBlankImageAsync(
    CARD.width,
    CARD.height,
    true,
    { r: 255, g: 255, b: 255, a: 255 },
  );
  const withPhoto = await using(blank, base =>
    photo
      .cropAsync(...coverOf(photo.width, photo.height))
      .then(cropped => using(cropped, c => drawInto(base, c, DOOR))),
  );
  return using(withPhoto, base =>
    drawInto(base, art, { left: 0, top: 0, ...CARD }),
  );
}

async function mayWrite() {
  if (Platform.OS !== 'android') {
    return false;
  }
  // Newer phones let an app add its own pictures without asking.
  if (Platform.Version >= 30) {
    return true;
  }
  const answer = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
  );
  return answer === PermissionsAndroid.RESULTS.GRANTED;
}

/** Where to find the saved cards. */
export const SAVED_IN = Gallery
  ? 'في معرض الصور، في ألبوم Wagadto'
  : 'في تطبيق الملفات، جوه Pictures وبعدها Wagadto';

export class CannotSave extends Error {}

/**
 * Saves the cards in the gallery, one after the other, and returns those that
 * could not be saved. Saving a card again replaces its picture.
 */
export async function saveCards(
  cards: FeastCard[],
  onProgress: (done: number) => void = () => {},
): Promise<FeastCard[]> {
  if (!(await mayWrite())) {
    throw new CannotSave();
  }
  const art = new Map<number, Image>();
  const failed: FeastCard[] = [];
  try {
    for (const [i, card] of cards.entries()) {
      try {
        if (!card.photoUrl) {
          throw new Error('The photo is not uploaded yet');
        }
        const church = art.get(card.value) ?? (await loadArt(card.value));
        art.set(card.value, church);
        const picture = await using(await loadPhoto(card.photoUrl), photo =>
          drawCard(photo, church),
        );
        await using(picture, p => save(p, card));
      } catch (e) {
        console.warn('Saving a card failed', e);
        failed.push(card);
      }
      onProgress(i + 1);
    }
  } finally {
    art.forEach(image => image.dispose());
  }
  return failed;
}

async function save(picture: Image, card: FeastCard) {
  const name = `${ALBUM}/card-${card.value}-${card.id.slice(0, 8)}`;
  let path = `${name}.jpg`;
  try {
    await picture.saveToFileAsync(path, 'jpg', JPEG_QUALITY);
  } catch {
    // A picture left by an earlier install of the app can't be replaced.
    path = `${name}-${Date.now()}.jpg`;
    await picture.saveToFileAsync(path, 'jpg', JPEG_QUALITY);
  }
  await Gallery?.show(path);
}
