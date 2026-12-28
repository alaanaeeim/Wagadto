import { useCallback, useRef, useState } from 'react';
import { showDialog, showProblem } from './dialog';
import type { FeastCard } from './feast';
import { CannotSave, SAVED_IN, saveCards } from './saveCards';

const cardCount = (n: number) =>
  n === 1
    ? 'كارت واحد'
    : n === 2
    ? 'كارتين'
    : n <= 10
    ? `${n} كروت`
    : `${n} كارت`;

/** Saves cards in the gallery and says how it went. One run at a time. */
export function useSaveCards() {
  const [saving, setSaving] = useState<{
    ids: Set<string>;
    done: number;
  } | null>(null);
  const running = useRef(false);

  const save = useCallback(async function run(cards: FeastCard[]) {
    if (running.current || cards.length === 0) {
      return;
    }
    running.current = true;
    const ids = new Set(cards.map(c => c.id));
    setSaving({ ids, done: 0 });
    let failed: FeastCard[];
    try {
      failed = await saveCards(cards, done => setSaving({ ids, done }));
    } catch (e) {
      console.warn('Saving cards failed', e);
      showProblem(
        'الكروت متحملتش',
        e instanceof CannotSave
          ? 'التحميل شغال على الأندرويد بس، ومحتاج تسمح للتطبيق يحفظ صور'
          : 'جرب تاني',
      );
      return;
    } finally {
      running.current = false;
      setSaving(null);
    }
    const saved = cards.length - failed.length;
    if (failed.length === 0) {
      showDialog({
        title: saved === 1 ? 'الكارت اتحمل' : 'الكروت اتحملت',
        message: `${cardCount(saved)} ${SAVED_IN}، بمقاس الطباعة 10×15`,
        icon: 'check',
        actions: [{ title: 'تمام' }],
      });
    } else {
      showDialog({
        title:
          saved === 0 ? 'التحميل منفعش' : `اتحمل ${saved} من ${cards.length}`,
        message: `فاضل ${cardCount(failed.length)}. اتأكد من النت وجرب تاني`,
        icon: 'alert',
        tone: 'warn',
        actions: [
          { title: 'حمّل الباقي', onPress: () => run(failed) },
          { title: 'بعدين', kind: 'cancel' },
        ],
      });
    }
  }, []);

  return { saving, save };
}
