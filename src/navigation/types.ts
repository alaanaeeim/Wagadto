import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Kid } from '../lib/kids';
import type { FaceResult } from '../native/NativeFaceRecognizer';

export type RootStackParamList = {
  Login: undefined;
  SuperAdminHome: undefined;
  Account: undefined;
  ServantHome: undefined;
  AdminHome: undefined;
  Kids: undefined;
  KidDetails: { id: string };
  /** With a kid: edit it. Without: add a new one. Capture returns the shot. */
  KidForm: { kid?: Kid; shot?: FaceResult } | undefined;
  Attendance: undefined;
  /** Takes a photo of a face and returns it to KidForm. */
  Capture: undefined;
  Recognize: undefined;
  Unsure: undefined;
  Present: { name: string };
};

export type ScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;
