import type { IconName } from '../components/Icon';

export type DialogTone = 'info' | 'success' | 'warn' | 'danger';

export type DialogAction = {
  title: string;
  onPress?: () => void;
  kind?: 'primary' | 'danger' | 'cancel';
  icon?: IconName;
  /** Keeps the dialog open and shows this on the button once pressed. */
  done?: string;
};

export type DialogOptions = {
  title: string;
  message?: string;
  icon: IconName;
  tone?: DialogTone;
  /** Details to read or copy, in a box of their own. */
  rows?: { label: string; value: string }[];
  /** Shows the actions that have an icon as big tiles to choose from. */
  tiles?: boolean;
  /** Only "تمام" when left out. */
  actions?: DialogAction[];
  /** False: only a button closes it, not the back button or a tap outside. */
  dismissable?: boolean;
  onDismiss?: () => void;
};

let queue: DialogOptions[] = [];
let listener: (() => void) | null = null;

/** Shows a dialog over any screen; later ones wait for their turn. */
export function showDialog(options: DialogOptions) {
  queue = [...queue, options];
  listener?.();
}

/** Something didn't work; most often the connection. */
export const showProblem = (
  title: string,
  message = 'اتأكد من النت وجرب تاني',
) => showDialog({ title, message, icon: 'alert', tone: 'danger' });

// For DialogHost, which draws the first one in the queue.
export const currentDialog = () => queue[0] ?? null;
export function finishDialog() {
  queue = queue.slice(1);
  listener?.();
}
export function onDialogChange(changed: () => void) {
  listener = changed;
  return () => {
    listener = null;
  };
}
