// Sample data from the design, for the screens that don't read from Supabase yet.

export const admin = {
  name: 'مايكل',
  stage: 'ابتدائي',
  lastMeeting: { present: 109, total: 138 },
  needFollowUp: 11,
};

export const today = 'الجمعة 25 ديسمبر';

export const kid = {
  name: 'مينا عادل',
  firstName: 'مينا',
  className: 'تالتة ابتدائي',
};

export const session = {
  recorded: 15,
  total: 23,
  recent: ['كيرلس', 'يوستينا', 'فادي'],
  lastRecorded: 'كيرلس سامح',
};

export const classes = [
  { name: 'أولى', servant: 'مارينا', present: 20, total: 24 },
  { name: 'تانية', servant: 'أبانوب', present: 18, total: 22 },
  { name: 'تالتة', servant: 'بيشوي', present: 19, total: 23 },
  { name: 'رابعة', servant: 'سارة', present: 17, total: 25 },
  { name: 'خامسة', servant: 'جون', present: 21, total: 24 },
  { name: 'سادسة', servant: 'كارولين', present: 14, total: 20 },
];
