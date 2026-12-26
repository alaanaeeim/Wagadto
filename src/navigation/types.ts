import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Login: undefined;
  SuperAdminHome: undefined;
  Account: undefined;
  ServantHome: undefined;
  AdminHome: undefined;
  KidDetails: undefined;
  Capture: undefined;
  Recognize: undefined;
  Unsure: undefined;
  Present: { name: string };
};

export type ScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;
