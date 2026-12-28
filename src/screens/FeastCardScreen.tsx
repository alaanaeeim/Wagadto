import { StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { FeastScene } from '../components/feast/FeastCardView';
import type { ScreenProps } from '../navigation/types';

/** One card, big. A gift is given once, so nothing here changes it. */
export function FeastCardScreen({
  navigation,
  route,
}: ScreenProps<'FeastCard'>) {
  const insets = useSafeAreaInsets();
  const { card } = route.params;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <FeastScene value={card.value} photo={card.photoUrl} />
      <View style={[styles.top, { paddingTop: 14 + insets.top }]}>
        <BackButton bg="rgba(14, 20, 72, 0.7)" onPress={navigation.goBack} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E1448' },
  top: { paddingHorizontal: 20, flexDirection: 'row' },
});
