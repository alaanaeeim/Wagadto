import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type FaceResult = {
  /** How many faces are in the photo; the rest describes the biggest one. */
  faces: number;
  /** 128 numbers that describe the face; empty when there is no face. */
  embedding: Array<number>;
  /** About 0 looking at the camera, further from 0 the more the head turns. */
  turn: number;
  /** Face width as a share of the photo width. */
  size: number;
  /** JPEG of the face and shoulders, only when asked for. */
  photoBase64: string;
};

export interface Spec extends TurboModule {
  /** Reads the photo, then deletes the file: it is only a temporary copy. */
  analyze(path: string, withPhoto: boolean): Promise<FaceResult>;
}

// Android only for now, so null on iOS.
export default TurboModuleRegistry.get<Spec>('FaceRecognizer');
