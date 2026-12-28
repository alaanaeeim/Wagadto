import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Person } from '../lib/classes';
import type { FeastCard } from '../lib/feast';
import type { Kid, KidFilter } from '../lib/kids';
import type { FaceResult } from '../native/NativeFaceRecognizer';

export type RootStackParamList = {
  Login: undefined;
  SuperAdminHome: undefined;
  Account: undefined;
  /** The only screen until the first password is changed. */
  FirstPassword: undefined;
  NewPassword: undefined;
  ServantHome: undefined;
  AdminHome: undefined;
  Classes: undefined;

  /** With a person: edit them. Without: create one for a class or stage. */
  Person: {
    person?: Person;
    newIn?: { role: 'servant' | 'stage_admin'; id: string; label: string };
  };
  Class: { id: string };
  Stage: { id: string };
  /** Without a filter: the stages to choose from. */
  Kids: { filter: KidFilter } | undefined;
  KidDetails: { id: string };
  /**
   * With a kid: edit it. Without: add a new one, in the class if given.
   * Capture returns the shot.
   */
  KidForm: { kid?: Kid; classId?: string; shot?: FaceResult } | undefined;
  Attendance: undefined;
  /** Takes a photo of a face and returns it to KidForm. */
  Capture: undefined;
  Recognize: undefined;
  /** Feast gifts: the notes, the cards, and giving them by camera. */
  Feast: undefined;
  FeastSetup: undefined;
  FeastCamera: undefined;
  FeastCard: { cards: FeastCard[]; index: number };
  Unsure: undefined;
  Present: { name: string };
};

export type ScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;
