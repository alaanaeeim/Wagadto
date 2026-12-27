import React from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer from 'react-test-renderer';
import { DialogHost } from '../src/components/DialogHost';
import { currentDialog, showDialog } from '../src/lib/dialog';

const { act } = ReactTestRenderer;

test('dialogs show one at a time, and a button closes and acts', async () => {
  jest.useFakeTimers();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 400, height: 800 },
          insets: { top: 0, bottom: 0, left: 0, right: 0 },
        }}
      >
        <DialogHost>
          <Text>الشاشة</Text>
        </DialogHost>
      </SafeAreaProvider>,
    );
  });
  const remove = jest.fn();
  const press = (title: string) =>
    act(async () => {
      tree.root
        .findAll(
          n => n.props.accessibilityLabel === title && n.props.onPress,
        )[0]
        .props.onPress();
      jest.runAllTimers();
    });
  await act(async () => {
    showDialog({
      title: 'تمسح؟',
      icon: 'trash',
      actions: [{ title: 'امسح', onPress: remove }],
    });
    showDialog({ title: 'التاني', icon: 'check' });
  });
  expect(currentDialog()?.title).toBe('تمسح؟');
  await press('امسح');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(currentDialog()?.title).toBe('التاني');
  await press('تمام');
  expect(currentDialog()).toBeNull();
  await act(async () => tree.unmount());
  jest.useRealTimers();
});
