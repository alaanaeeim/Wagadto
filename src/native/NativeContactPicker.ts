import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type Contact = { name: string; phone: string };

export interface Spec extends TurboModule {
  /** Opens the phone's own contact list. Null if nobody was chosen. */
  pick(): Promise<Contact | null>;
}

// Android only for now, so null on iOS.
export default TurboModuleRegistry.get<Spec>('ContactPicker');
