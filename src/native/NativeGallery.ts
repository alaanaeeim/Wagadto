import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  /** Makes a saved picture show in the phone's gallery. */
  show(path: string): Promise<void>;
}

// Android only for now, so null on iOS.
export default TurboModuleRegistry.get<Spec>('Gallery');
