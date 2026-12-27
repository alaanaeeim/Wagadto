import {
  Face,
  FaceTracker,
  findDuplicates,
  findMatch,
  shotProblem,
} from '../src/lib/faces';

const mina: Face = { kidId: 'mina', vector: [1, 0, 0] };
const fady: Face = { kidId: 'fady', vector: [0, 1, 0] };
const all = [mina, fady];
const seen = (embedding: number[]) => ({ faces: 1, size: 0.4, embedding });
const nobody = { faces: 0, size: 0, embedding: [] };

test('matches only a clear winner', () => {
  expect(findMatch([5, 0, 0], all)).toEqual({ kind: 'match', kidId: 'mina' });
  // Looks like both kids: offer both, most alike first.
  expect(findMatch([1, 0.95, 0], all)).toEqual({
    kind: 'similar',
    kidIds: ['mina', 'fady'],
  });
  expect(findMatch([0, 0, 1], all)).toEqual({ kind: 'unknown' });
  expect(findMatch([1, 0, 0], [])).toEqual({ kind: 'unknown' });
});

test('records after two sure photos in a row, and only once', () => {
  const t = new FaceTracker();
  expect(t.push(seen([1, 0, 0]), all)).toBeNull();
  expect(t.push(seen([0, 1, 0]), all)).toBeNull();
  expect(t.push(seen([1, 0, 0]), all)).toBeNull();
  expect(t.push(seen([1, 0, 0]), all)).toMatchObject({ kidId: 'mina' });
  expect(t.push(seen([1, 0, 0]), all)).toBeNull();
});

test('a rejected kid is not suggested again until the person leaves', () => {
  const t = new FaceTracker();
  t.reject(['mina']);
  expect(t.push(seen([1, 0, 0]), all)).toBeNull();
  expect(t.push(seen([1, 0, 0]), all)).toBeNull();
  expect(t.push(seen([1, 0, 0]), all)).toEqual({ kind: 'unknown' });
  t.push(nobody, all);
  t.push(seen([1, 0, 0]), all);
  expect(t.push(seen([1, 0, 0]), all)).toMatchObject({ kidId: 'mina' });
});

test('registration needs one close face looking at the camera', () => {
  const shot = (turn: number, faces = 1, size = 0.5) => ({ turn, faces, size });
  expect(shotProblem(shot(0))).toBeNull();
  expect(shotProblem(shot(0.5))).not.toBeNull();
  expect(shotProblem(shot(0, 0))).not.toBeNull();
  expect(shotProblem(shot(0, 2))).not.toBeNull();
  expect(shotProblem(shot(0, 1, 0.1))).not.toBeNull();
});

test('the same face registered three times offers all three', () => {
  const copies = ['a', 'b', 'c'].map(kidId => ({ kidId, vector: [1, 0, 0] }));
  const faces = [...copies, fady];
  expect(findMatch([1, 0, 0], faces)).toEqual({
    kind: 'similar',
    kidIds: ['a', 'b', 'c'],
  });
  expect(findDuplicates([1, 0, 0], faces)).toEqual(['a', 'b', 'c']);
  expect(findDuplicates([0, 0, 1], faces)).toEqual([]);

  const t = new FaceTracker();
  const look = () => t.push(seen([1, 0, 0]), faces);
  look();
  look();
  expect(look()).toMatchObject({ kidIds: ['a', 'b', 'c'] });
  // Answered: no more questions while the same person stands there.
  t.answer(['a', 'b', 'c']);
  expect([look(), look(), look(), look()]).toEqual([null, null, null, null]);
  t.push(nobody, faces);
  look();
  look();
  expect(look()).toMatchObject({ kind: 'similar' });
});

test('ruling out the best one asks about the next instead of recording', () => {
  const t = new FaceTracker();
  const twins = [mina, { kidId: 'twin', vector: [0.8, 0.6, 0] }];
  t.reject(['mina']);
  const look = () => t.push(seen([1, 0, 0]), twins);
  expect([look(), look(), look()]).toEqual([
    null,
    null,
    { kind: 'similar', kidIds: ['twin'] },
  ]);
});
