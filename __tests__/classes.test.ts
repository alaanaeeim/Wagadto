import { placesLabel, Person, saveProblem, Stage } from '../src/lib/classes';
import { kidCount, servantCount } from '../src/lib/count';
import {
  Kid,
  kidSections,
  lastMeeting,
  matches,
  needFollowUp,
  NO_CLASS,
} from '../src/lib/kids';

const kid = (id: string, classId: string | null, position = 0) =>
  ({
    id,
    full_name: id,
    created_at: '2026-01-01T10:00:00Z',
    class_id: classId,
    class: classId && {
      name: classId,
      position,
      stage: { id: 's1', name: 'ابتدائي', position: 0 },
    },
  } as Kid);
const row = (kid_id: string, meeting_date: string, present = true) => ({
  kid_id,
  meeting_date,
  present,
});

test('classes that meet on different days do not count against each other', () => {
  const kids = [kid('a', 'A'), kid('a2', 'A'), kid('b', 'B')];
  const rows = [
    row('a', '2026-12-25'),
    row('a', '2026-12-18'),
    row('b', '2026-12-20'),
    row('b', '2026-12-13'),
  ];
  expect(needFollowUp(kids, rows, '2026-12-28').map(x => x.kid.id)).toEqual([
    'a2',
  ]);
  expect(lastMeeting(kids, rows)).toEqual({
    date: '2026-12-25',
    present: 1,
    total: 2,
  });
  expect(lastMeeting(kids, [])).toBeNull();
});

test('kids are grouped by stage, then class, with no class last', () => {
  const other = kid('c', 'C');
  other.class!.stage = { id: 's2', name: 'إعدادي', position: 1 };
  const kids = [kid('x', null), other, kid('b', 'B', 1), kid('a', 'A', 0)];
  expect(
    kidSections(kids).map(s => [s.stage?.name, s.stage?.count, s.key]),
  ).toEqual([
    ['ابتدائي', 2, 'A'],
    [undefined, undefined, 'B'],
    ['إعدادي', 1, 'C'],
    ['من غير فصل', 1, NO_CLASS],
  ]);
  const ids = (stageId: string | null, classId: string | null = null) =>
    kids.filter(k => matches(k, { stageId, classId })).map(k => k.id);
  expect(ids(null)).toHaveLength(4);
  expect(ids('s1')).toEqual(['b', 'a']);
  expect(ids('s1', 'A')).toEqual(['a']);
  expect(ids(NO_CLASS)).toEqual(['x']);
});

test("a person's places follow their role", () => {
  const stages = [
    { id: 's', name: 'ابتدائي', classes: [{ id: 'c', name: 'أولى' }] },
  ] as Stage[];
  const person = { role: 'servant', classIds: ['c'], stageIds: [] as string[] };
  expect(placesLabel(person as Person, stages)).toBe('أولى ابتدائي');
  expect(
    placesLabel({ ...person, role: 'stage_admin' } as Person, stages),
  ).toBeNull();
});

test('a repeated name and a class with kids are explained', () => {
  expect(saveProblem({ code: '23505' })).toContain('موجود');
  expect(saveProblem({ code: '23503' })).toContain('جواه');
});

test('servant counts read naturally in Arabic', () => {
  expect([0, 1, 2, 3, 11].map(servantCount)).toEqual([
    'مفيش خدام',
    'خادم واحد',
    'خادمين',
    '3 خدام',
    '11 خادم',
  ]);
});

test('kid counts read naturally in Arabic', () => {
  expect([0, 1, 2, 3, 11].map(kidCount)).toEqual([
    'مفيش مخدومين',
    'مخدوم واحد',
    'مخدومين اتنين',
    '3 مخدومين',
    '11 مخدوم',
  ]);
});
