// Sample data from the design, until the screens read from Supabase.

export const servant = {
  name: 'بيشوي',
  className: 'تالتة ابتدائي',
  kidsCount: 23,
};

export const admin = {
  name: 'مايكل',
  stage: 'ابتدائي',
  lastMeeting: { present: 109, total: 138 },
  needFollowUp: 11,
};

export const today = 'الجمعة 25 ديسمبر';

export const lastMeeting = { date: 'الأحد 20 ديسمبر', present: 19, absent: 4 };

export const absentKids = [
  { name: 'كيرلس سامح', note: 'غاب مرتين ورا بعض', phone: '' },
  { name: 'مريم هاني', note: 'غابت 3 مرات ورا بعض', phone: '' },
];

export const kids = ['مينا', 'يوستينا', 'فادي', 'مارينا'];

export const kid = {
  name: 'مينا عادل',
  firstName: 'مينا',
  className: 'تالتة ابتدائي',
  savedPhotos: 3,
  parentPhone: '01X XXXX XXXX',
  phone: '01X XXXX XXXX',
  // Last 6 meetings, newest first: true = present.
  attendance: [
    { date: '25/12', present: true },
    { date: '20/12', present: true },
    { date: '18/12', present: false },
    { date: '13/12', present: true },
    { date: '11/12', present: true },
    { date: '6/12', present: true },
  ],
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
