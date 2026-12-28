import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { FeastCardView } from '../src/components/feast/FeastCardView';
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

test('the photo waits for a near face that looks at the camera', () => {
  expect(poseHint({ faces: 0, size: 0, turn: 0 })).toContain('الكاميرا');
  expect(poseHint({ faces: 1, size: 0.1, turn: 0 })).toBe('قرّب شوية');
  expect(poseHint({ faces: 1, size: 0.4, turn: 0.5 })).toBe('بص للكاميرا');
  // Others waiting behind don't stop the line.
  expect(poseHint({ faces: 4, size: 0.4, turn: 0 })).toBeNull();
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
