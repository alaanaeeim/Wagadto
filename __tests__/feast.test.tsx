import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { cropOf, Frame } from '../src/components/FaceCamera';
import { pageAfter } from '../src/components/feast/CardPager';
import { doorIn, FeastCardView } from '../src/components/feast/FeastCardView';
import { GiftReveal } from '../src/components/feast/GiftReveal';
import {
  daysUntil,
  drawGift,
  FeastCard,
  giftSummary,
  keepPhoto,
  newId,
  nextFeastDate,
  NoGiftsLeft,
  uploadPhotos,
} from '../src/lib/feast';
import { askDeleteCard } from '../src/lib/askDeleteCard';
import * as dialog from '../src/lib/dialog';
import { base64Of, bytesOf } from '../src/lib/photos';
import { coverOf } from '../src/lib/saveCards';
import { supabase } from '../src/lib/supabase';
import { poseHint } from '../src/screens/FeastCameraScreen';

const card = (id: string, value: number): FeastCard => ({
  id,
  feast_id: 'f',
  number: 1,
  value,
  photo_path: null,
  photoUrl: null,
});

test('the feast is January 7, this season', () => {
  expect(nextFeastDate(new Date(2026, 11, 28))).toBe('2027-01-07');
  expect(nextFeastDate(new Date(2027, 0, 9))).toBe('2027-01-07');
  expect(nextFeastDate(new Date(2027, 2, 1))).toBe('2028-01-07');
  expect(daysUntil('2027-01-07', new Date(2026, 11, 28, 23))).toBe(10);
  expect(daysUntil('2027-01-07', new Date(2027, 0, 7, 1))).toBe(0);
});

test('gifts and money left are counted per value', () => {
  const notes = [
    { value: 5, total: 2 },
    { value: 20, total: 3 },
  ];
  const sum = giftSummary(notes, [card('a', 5), card('b', 20), card('c', 5)]);
  expect(sum.rows.map(r => r.left)).toEqual([0, 2]);
  expect(sum).toMatchObject({ left: 2, money: 70, moneyGiven: 30 });
});

test('a photo is taken again only when the face is not clear', () => {
  expect(poseHint({ faces: 0, size: 0, turn: 0 })).toContain('مفيش وش');
  expect(poseHint({ faces: 1, size: 0.1, turn: 0 })).toContain('قرّب');
  expect(poseHint({ faces: 1, size: 0.4, turn: 0.5 })).toContain('بص');
  expect(poseHint({ faces: 2, size: 0.4, turn: 0 })).toBeNull();
});

test.each([
  [360, 640],
  [412, 915],
  [800, 1280],
])('the door is on the screen and keeps its shape (%i×%i)', (w, h) => {
  const [left, top, width, height] = doorIn({ width: w, height: h });
  expect(left + width / 2).toBeCloseTo(0.5, 2);
  expect(top).toBeGreaterThan(0);
  expect(top + height).toBeLessThan(0.85);
  expect((width * w) / (height * h)).toBeCloseTo(736 / 886, 3);
});

test('photo bytes survive the way to base64 and back', () => {
  const bytes = Uint8Array.from({ length: 20000 }, (_, i) => i % 256);
  expect(new Uint8Array(bytesOf(base64Of(bytes.buffer)))).toEqual(bytes);
});

test('ids are valid and different', () => {
  expect(newId()).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(newId()).not.toBe(newId());
});

test('running out of gifts is told apart from a bad connection', async () => {
  const answer = (message: string) => {
    const query = {
      abortSignal: () => query,
      single: async () => ({ data: null, error: new Error(message) }),
    };
    (supabase as any).rpc = () => query;
    return drawGift({ cardId: 'a', feastId: 'f', face: [], different: false });
  };
  await expect(answer('no_gifts_left')).rejects.toBeInstanceOf(NoGiftsLeft);
  await expect(answer('Network')).rejects.not.toBeInstanceOf(NoGiftsLeft);
});

test('a photo stays on the phone until it is uploaded', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  let online = false;
  const saved: string[] = [];
  (supabase as any).storage = {
    from: () => ({
      upload: async (path: string) => {
        if (online) {
          saved.push(path);
        }
        return { error: online ? null : new Error('offline') };
      },
    }),
  };
  const update = { eq: () => update, select: async () => ({ data: [{}] }) };
  (supabase.from as jest.Mock).mockReturnValue({ update: () => update });

  await keepPhoto(card('a', 5), 'AAAA');
  expect(await uploadPhotos()).toBe(1);
  online = true;
  expect(await uploadPhotos()).toBe(0);
  expect(saved).toEqual(['f/a.jpg']);
  // Nothing is left to upload again.
  await uploadPhotos();
  expect(saved).toHaveLength(1);
  warn.mockRestore();
});

test.each([false, true])(
  'the gift stays a surprise until the box has shaken (quiet: %s)',
  async quiet => {
    jest.useFakeTimers();
    const opened = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    const render = (ready: boolean) => (
      <GiftReveal
        ready={ready}
        quiet={ready && quiet}
        glow="#fff"
        before={null}
        onOpen={opened}
      >
        <FeastCardView width={200} value={20} photo={null} />
      </GiftReveal>
    );
    const pass = (ms: number) =>
      ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(ms);
      });
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(render(false));
    });
    expect(tree.root.findAllByType(FeastCardView)).toHaveLength(0);
    await ReactTestRenderer.act(async () => tree.update(render(true)));
    await pass(1000);
    expect(opened).not.toHaveBeenCalled();
    await pass(400);
    await pass(3000);
    expect(opened).toHaveBeenCalledTimes(1);
    expect(tree.root.findAllByType(FeastCardView)).toHaveLength(1);
    await ReactTestRenderer.act(async () => tree.unmount());
    jest.useRealTimers();
  },
);

test('a card is deleted only after saying yes', () => {
  const show = jest.spyOn(dialog, 'showDialog').mockImplementation(() => {});
  const gone = jest.fn();
  askDeleteCard({ id: 'c1', feast_id: 'f1', value: 10 } as FeastCard, gone);
  expect(show).toHaveBeenCalledTimes(1);
  expect(show.mock.calls[0][0].message).toContain('10 جنيه');
  expect(gone).not.toHaveBeenCalled();
  show.mockRestore();
});

test('a photo keeps its shape in the saved card', () => {
  for (const [w, h] of [
    [600, 600],
    [736, 886],
    [400, 900],
  ]) {
    const [left, top, right, bottom] = coverOf(w, h);
    expect((right - left) / (bottom - top)).toBeCloseTo(736 / 886, 2);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(w);
    expect(bottom).toBeLessThanOrEqual(h);
  }
});

test('swiping goes one card at a time and stops at the ends', () => {
  const after = (index: number, dx: number, vx = 0) =>
    pageAfter(index, 3, dx, vx, 400);
  expect(after(0, 200)).toBe(1);
  expect(after(1, -200)).toBe(0);
  expect(after(1, 40)).toBe(1);
  expect(after(1, 40, 0.8)).toBe(2);
  expect(after(0, -300)).toBe(0);
  expect(after(2, 300)).toBe(2);
});

test('the photo is cut exactly where the door is', () => {
  const frame: Frame = [0.25, 0.5, 0.5, 0.25];
  expect(cropOf({ width: 400, height: 800 }, frame)).toEqual([
    100, 400, 300, 600,
  ]);
});
