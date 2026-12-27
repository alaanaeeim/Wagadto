import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { TextInput } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { EditButton } from '../src/components/EditButton';
import { AdminHomeScreen } from '../src/screens/AdminHomeScreen';
import { ClassScreen } from '../src/screens/ClassScreen';
import { ClassesScreen } from '../src/screens/ClassesScreen';
import { KidFormScreen } from '../src/screens/KidFormScreen';
import { KidsScreen } from '../src/screens/KidsScreen';
import { PersonScreen } from '../src/screens/PersonScreen';
import { StageScreen } from '../src/screens/StageScreen';

jest.mock('../src/auth/AuthProvider', () => ({
  useAuth: () => ({
    profile: { id: 'me', full_name: 'المدير', role: 'super_admin' },
  }),
}));

const mockRows: Record<string, unknown[]> = {
  stages: [
    {
      id: 's',
      name: 'ابتدائي',
      position: 0,
      classes: [
        {
          id: 'c',
          name: 'تالتة',
          position: 2,
          kids: [{ count: 1 }],
          class_servants: [
            { profile_id: 'p', profiles: { full_name: 'مارينا' } },
          ],
        },
      ],
    },
  ],
  kids: [
    {
      id: 'k',
      full_name: 'مينا عادل',
      created_at: '2026-01-01T10:00:00Z',
      photo_path: null,
      birth_date: null,
      class_id: 'c',
      class: {
        name: 'تالتة',
        position: 2,
        stage: { id: 's', name: 'ابتدائي', position: 0 },
      },
    },
  ],
  attendance: [{ kid_id: 'k', meeting_date: '2026-12-25', present: true }],
  profiles: [
    {
      id: 'p',
      full_name: 'مارينا',
      role: 'servant',
      class_servants: [{ class_id: 'c' }],
      stage_admins: [],
    },
  ],
  kid_faces: [],
};

// Every query ends with the table's sample rows, whatever filters it has.
jest.mock('../src/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      const query: object = new Proxy(
        {},
        {
          get: (_, key) =>
            key === 'then'
              ? (done: (r: object) => void) =>
                  done({ data: mockRows[table], error: null })
              : () => query,
        },
      );
      return query;
    },
  },
}));

const Stack = createNativeStackNavigator();

type Node = ReturnType<ReactTestRenderer.ReactTestRenderer['toJSON']> | string;

/** Only the words on screen, joined without gaps. */
function words(node: Node): string {
  if (node === null || typeof node === 'string') {
    return node ?? '';
  }
  return Array.isArray(node)
    ? node.map(words).join('')
    : (node.children ?? []).map(words).join('');
}

async function open(screen: React.ComponentType<any>, params?: object) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Test" component={screen} initialParams={params} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
  return tree;
}

async function textOf(screen: React.ComponentType<any>, params?: object) {
  const tree = await open(screen, params);
  const text = words(tree.toJSON());
  await ReactTestRenderer.act(async () => tree.unmount());
  return text;
}

test('a stage opens its classes, and a class its servants', async () => {
  expect(await textOf(ClassesScreen)).toContain('ابتدائيخادم واحد');
  const text = await textOf(StageScreen, { id: 's' });
  ['تالتة', 'خادم واحد', 'أمين المرحلة'].forEach(x =>
    expect(text).toContain(x),
  );
  expect(text).not.toContain('إضافة خادم');
  const inside = await textOf(ClassScreen, { id: 'c' });
  ['تالتة ابتدائي', 'مارينا', 'المخدومين1', 'إضافة خادم'].forEach(x =>
    expect(inside).toContain(x),
  );
});

test('a person is locked until the pencil is pressed', async () => {
  const person = {
    id: 'p',
    full_name: 'مارينا',
    phone: '01012345678',
    role: 'servant',
    classIds: ['c'],
    stageIds: [],
  };
  const inputs = (tree: ReactTestRenderer.ReactTestRenderer) =>
    tree.root.findAllByType(TextInput).map(i => i.props.editable);
  const tree = await open(PersonScreen, { person });
  let text = words(tree.toJSON());
  expect(text).toContain('تالتة ابتدائي');
  ['حفظ', 'تغيير المرحلة', 'كلمة سر جديدة'].forEach(x =>
    expect(text).not.toContain(x),
  );
  expect(inputs(tree)).toEqual([false, false]);

  await ReactTestRenderer.act(async () =>
    tree.root.findByType(EditButton).props.onPress(),
  );
  text = words(tree.toJSON());
  ['حفظ', 'إلغاء', 'تغيير المرحلة'].forEach(x => expect(text).toContain(x));
  expect(text).not.toContain('انهي مرحلة');
  expect(inputs(tree).every(Boolean)).toBe(true);
  await ReactTestRenderer.act(async () => tree.unmount());
});

test('a servant added inside a class has no class to pick', async () => {
  const text = await textOf(PersonScreen, {
    newIn: { role: 'servant', id: 'c', label: 'تالتة ابتدائي' },
  });
  expect(text).not.toContain('الدور');
  ['رقم التليفون', 'اختياري', 'تالتة ابتدائي'].forEach(x =>
    expect(text).toContain(x),
  );
});

test('the stage dashboard shows the last meeting', async () => {
  expect(await textOf(AdminHomeScreen)).toContain('1 من 1');
});

test('kids open by stage then class, and a stage can be searched', async () => {
  // With one class there is nothing to choose, so it opens right away.
  expect(await textOf(KidsScreen)).toContain('مينا عادل');

  const more = { id: 's2', name: 'إعدادي', position: 1, classes: [] };
  mockRows.stages.push(more);
  const tree = await open(KidsScreen);
  const top = words(tree.toJSON());
  expect(top).toContain('ابتدائيمخدوم واحد');
  expect(top).toContain('إعداديمفيش مخدومين');
  expect(top).not.toContain('مينا عادل');
  await ReactTestRenderer.act(async () => tree.unmount());

  const filter = { stageId: 's', classId: null };
  const stage = await open(KidsScreen, { filter });
  expect(words(stage.toJSON())).toContain('تالتةمخدوم واحد');
  expect(words(stage.toJSON())).not.toContain('مينا عادل');
  const type = (text: string) =>
    ReactTestRenderer.act(async () =>
      stage.root.findByType(TextInput).props.onChangeText(text),
    );
  await type('مينا');
  expect(words(stage.toJSON())).toContain('مينا عادل');
  await type('بيشوي');
  expect(words(stage.toJSON())).toContain('مفيش حد بالاسم ده');
  await ReactTestRenderer.act(async () => stage.unmount());

  const empty = { stageId: 's2', classId: null };
  expect(await textOf(KidsScreen, { filter: empty })).toContain(
    'لسه مفيش فصول',
  );
  const inClass = await textOf(KidsScreen, {
    filter: { stageId: 's', classId: 'c' },
  });
  expect(inClass).toContain('تالتة ابتدائي');
  expect(inClass).toContain('مينا عادل');
  mockRows.stages.pop();
});

test('the kid form offers the classes', async () => {
  expect(await textOf(KidFormScreen)).toContain('تالتة');
});
