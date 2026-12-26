import { Alert } from 'react-native';

/** For buttons whose screen isn't built yet: say so instead of doing nothing. */
export function comingSoon() {
  Alert.alert('قريبًا', 'الجزء ده لسه بيتعمل، وهيبقى جاهز في تحديث جاي.', [
    { text: 'تمام' },
  ]);
}
