import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { DialogTone } from '../lib/dialog';
import { colors } from '../theme';
import { Icon, IconName } from './Icon';
import { Txt } from './Txt';

const look: Record<DialogTone, { bg: string; fg: string }> = {
  info: { bg: colors.teal, fg: colors.white },
  success: { bg: colors.teal, fg: colors.gold },
  warn: { bg: colors.gold, fg: colors.ink },
  danger: { bg: colors.signOut, fg: colors.white },
};

/** The look every dialog shares: an icon on the top edge, then the title. */
export function DialogCard({
  icon,
  tone = 'info',
  title,
  message,
  children,
}: {
  icon: IconName;
  tone?: DialogTone;
  title: string;
  message?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.card} accessibilityViewIsModal>
        <View style={styles.texts}>
          <Txt weight="bold" style={styles.title} accessibilityRole="header">
            {title}
          </Txt>
          {message ? <Txt style={styles.message}>{message}</Txt> : null}
        </View>
        {children}
      </View>
      <View style={styles.badge}>
        <View style={[styles.icon, { backgroundColor: look[tone].bg }]}>
          <Icon name={icon} size={30} color={look[tone].fg} strokeWidth={2.2} />
        </View>
      </View>
    </View>
  );
}

const BADGE = 76;

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    paddingTop: BADGE / 2,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 28,
    paddingTop: BADGE / 2 + 14,
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 20,
  },
  badge: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: BADGE,
    height: BADGE,
    padding: 6,
    borderRadius: 26,
    backgroundColor: colors.white,
  },
  icon: {
    flex: 1,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { gap: 6, paddingHorizontal: 4 },
  title: { fontSize: 20, textAlign: 'center' },
  message: { fontSize: 15, color: colors.muted, textAlign: 'center' },
});
