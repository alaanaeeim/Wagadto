// Colors and fonts from the design canvas "شاشات تطبيق الحضور".
export const colors = {
  teal: '#0B5D5A',
  tealDark: '#084745',
  tealDeep: '#073F3D',
  tealSoft: '#1F706C',
  tealBright: '#0F6F6B',
  gold: '#F6C766',
  goldDeep: '#D99A32',
  cream: '#FFF6DF',
  verseBg: '#FBEBC8',
  ink: '#10292B',
  muted: '#4C6365',
  onTealMuted: '#D3E6E4',
  bg: '#F2F5F5',
  white: '#FFFFFF',
  line: '#E3EAEA',
  mint: '#DDEDEB',
  neutralButton: '#E8EFEF',
  inputBorder: '#B7C8C7',
  camera: '#0C2224',
  cameraCard: '#1C3A3C',
  cameraMuted: '#B9CCCC',
  danger: '#A23B12',
  dangerBg: '#FBE3D6',
  // Clear red for sign out, so it stands out on the teal header.
  signOut: '#E04545',
  warn: '#E08A5B',
  // Behind dialogs.
  backdrop: 'rgba(7, 45, 44, 0.65)',
  outlineOnTeal: '#8FC2BE',
};

// Each weight is its own font file, so pick the family instead of fontWeight
// (fontWeight with custom fonts is unreliable on Android).
export const fonts = {
  regular: 'IBMPlexSansArabic-Regular',
  medium: 'IBMPlexSansArabic-Medium',
  semibold: 'IBMPlexSansArabic-SemiBold',
  bold: 'IBMPlexSansArabic-Bold',
  verse: 'Amiri-Regular',
  verseBold: 'Amiri-Bold',
};
