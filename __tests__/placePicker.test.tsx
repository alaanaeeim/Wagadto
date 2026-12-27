import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Chips } from '../src/components/Chips';
import { NO_PLACE, Place, PlacePicker } from '../src/components/PlacePicker';
import type { Stage } from '../src/lib/classes';

const stages = ['A', 'B'].map(id => ({
  id,
  name: id,
  classes: [{ id: `${id}1`, name: '1' }],
})) as Stage[];

test('stage first, then its classes; another stage starts over', async () => {
  let place: Place = NO_PLACE;
  function Picker() {
    const [value, setValue] = React.useState(NO_PLACE);
    place = value;
    return <PlacePicker stages={stages} value={value} onChange={setValue} />;
  }
  const { act } = ReactTestRenderer;
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(<Picker />);
  });
  const lists = () => tree.root.findAllByType(Chips);
  const press = (list: number, id: string) =>
    act(async () => lists()[list].props.onPress(id));

  expect(lists()).toHaveLength(1);
  await press(0, 'A');
  expect(lists()[1].props.options.map((o: { id: string }) => o.id)).toEqual([
    'A1',
    'whole-stage',
  ]);
  await press(1, 'A1');
  expect(place).toEqual({ role: 'servant', classIds: ['A1'], stageIds: [] });
  await press(0, 'B');
  expect(place).toEqual(NO_PLACE);
  await press(1, 'whole-stage');
  expect(place).toEqual({ role: 'stage_admin', classIds: [], stageIds: ['B'] });
  await press(1, 'B1');
  expect(place).toEqual({ role: 'servant', classIds: ['B1'], stageIds: [] });
});
