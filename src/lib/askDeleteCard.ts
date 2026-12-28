import { attempt } from './classes';
import { showDialog, showProblem } from './dialog';
import { deleteCards, FeastCard } from './feast';

/** Asks first, then deletes one card; `onDeleted` runs once it is gone. */
export const askDeleteCard = (card: FeastCard, onDeleted: () => void) =>
  showDialog({
    title: 'تمسح الكارت ده؟',
    message: `الكارت والصورة هيتمسحوا خالص، والـ ${card.value} جنيه ترجع مع الهدايا، والطفل يقدر ياخد هدية تاني`,
    icon: 'trash',
    tone: 'danger',
    actions: [
      {
        title: 'امسح الكارت',
        kind: 'danger',
        onPress: async () => {
          const problem = await attempt(deleteCards([card]));
          if (problem) {
            showProblem('الكارت متمسحش', problem);
          } else {
            onDeleted();
          }
        },
      },
      { title: 'رجوع', kind: 'cancel' },
    ],
  });
