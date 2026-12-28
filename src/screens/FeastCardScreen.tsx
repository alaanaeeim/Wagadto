import { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { CardPager } from '../components/feast/CardPager';
import { Icon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { askDeleteCard } from '../lib/askDeleteCard';
import { useSaveCards } from '../lib/useSaveCards';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

/** The cards one by one, as big as the screen. */
export function FeastCardScreen({
  navigation,
  route,
}: ScreenProps<'FeastCard'>) {
  const insets = useSafeAreaInsets();
  const [cards, setCards] = useState(route.params.cards);
  const [index, setIndex] = useState(route.params.index);
  const { saving, save } = useSaveCards();
  const card = cards[index];

  const remove = () =>
    askDeleteCard(card, () => {
      const left = cards.filter(c => c.id !== card.id);
      if (left.length === 0) {
        navigation.goBack();
        return;
      }
      setCards(left);
      setIndex(Math.min(index, left.length - 1));
    });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <CardPager cards={cards} index={index} onIndex={setIndex} />
      <View style={[styles.top, { paddingTop: 14 + insets.top }]}>
        <BackButton bg="rgba(14, 20, 72, 0.7)" onPress={navigation.goBack} />
      </View>
      <View style={[styles.bottom, { bottom: 18 + insets.bottom }]}>
        <Pressable
          accessibilityRole="button"
          disabled={!!saving}
          onPress={() => save([card])}
          style={({ pressed }) => [
            styles.action,
            (pressed || saving) && styles.busy,
          ]}
        >
          <Icon name="download" size={23} color={colors.teal} />
          <Txt weight="semibold" style={styles.save}>
            {saving ? 'بيتحمّل…' : 'تحميل'}
          </Txt>
        </Pressable>
        <View style={styles.between} />
        <Pressable
          accessibilityRole="button"
          onPress={remove}
          style={({ pressed }) => [styles.action, pressed && styles.busy]}
        >
          <Icon name="trash" size={22} color={colors.danger} />
          <Txt weight="semibold" style={styles.delete}>
            مسح
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E1448' },
  top: { paddingHorizontal: 20, flexDirection: 'row' },
  bottom: {
    position: 'absolute',
    start: 28,
    end: 28,
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: colors.white,
    shadowColor: '#0E1448',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  action: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  between: { width: 1, height: 26, backgroundColor: 'rgba(14, 20, 72, 0.12)' },
  save: { fontSize: 16, color: colors.teal },
  delete: { fontSize: 16, color: colors.danger },
  busy: { opacity: 0.45 },
});
