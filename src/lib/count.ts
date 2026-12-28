// Arabic counts change the word: خادم واحد، خادمين، 3 خدام، 11 خادم.

export const servantCount = (n: number) =>
  n === 0
    ? 'مفيش خدام'
    : n === 1
    ? 'خادم واحد'
    : n === 2
    ? 'خادمين'
    : `${n} ${n <= 10 ? 'خدام' : 'خادم'}`;

export const kidCount = (n: number) =>
  n === 0
    ? 'مفيش مخدومين'
    : n === 1
    ? 'مخدوم واحد'
    : n === 2
    ? 'مخدومين اتنين'
    : `${n} ${n <= 10 ? 'مخدومين' : 'مخدوم'}`;

export const dayCount = (n: number) =>
  n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : `${n} ${n <= 10 ? 'أيام' : 'يوم'}`;
