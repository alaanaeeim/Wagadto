import { showDialog } from './dialog';

/** For buttons whose screen isn't built yet: say so instead of doing nothing. */
export const comingSoon = () =>
  showDialog({
    title: 'قريبًا',
    message: 'الجزء ده لسه بيتعمل، وهيبقى جاهز في تحديث جاي.',
    icon: 'clock',
    tone: 'warn',
  });
