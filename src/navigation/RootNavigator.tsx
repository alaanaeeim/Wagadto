import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthProvider';
import { AccountScreen } from '../screens/AccountScreen';
import { AdminHomeScreen } from '../screens/AdminHomeScreen';
import { AttendanceScreen } from '../screens/AttendanceScreen';
import { CaptureScreen } from '../screens/CaptureScreen';
import { ClassScreen } from '../screens/ClassScreen';
import { ClassesScreen } from '../screens/ClassesScreen';
import { FeastCameraScreen } from '../screens/FeastCameraScreen';
import { FeastCardScreen } from '../screens/FeastCardScreen';
import { FeastScreen } from '../screens/FeastScreen';
import { FeastSetupScreen } from '../screens/FeastSetupScreen';
import { KidDetailsScreen } from '../screens/KidDetailsScreen';
import { KidFormScreen } from '../screens/KidFormScreen';
import { KidsScreen } from '../screens/KidsScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { NewPasswordScreen } from '../screens/NewPasswordScreen';
import { PersonScreen } from '../screens/PersonScreen';
import { PresentScreen } from '../screens/PresentScreen';
import { RecognizeScreen } from '../screens/RecognizeScreen';
import { ServantHomeScreen } from '../screens/ServantHomeScreen';
import { StageScreen } from '../screens/StageScreen';
import { SuperAdminHomeScreen } from '../screens/SuperAdminHomeScreen';
import { UnsureScreen } from '../screens/UnsureScreen';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Signed out: only Login. Signed in: the home screen for the user's role
 * first, then the screens every role can open.
 */
export function RootNavigator() {
  const { loading, profile } = useAuth();

  // The native splash stays visible while the saved login is checked.
  if (loading) {
    return null;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!profile ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : profile.must_change_password ? (
        <Stack.Screen name="FirstPassword" component={NewPasswordScreen} />
      ) : (
        <>
          {profile.role === 'super_admin' ? (
            <>
              <Stack.Screen
                name="SuperAdminHome"
                component={SuperAdminHomeScreen}
              />
              {/* The owner can preview the other dashboards. */}
              <Stack.Screen name="ServantHome" component={ServantHomeScreen} />
              <Stack.Screen name="AdminHome" component={AdminHomeScreen} />
              <Stack.Screen name="Person" component={PersonScreen} />
            </>
          ) : profile.role === 'stage_admin' ? (
            <Stack.Screen name="AdminHome" component={AdminHomeScreen} />
          ) : (
            <Stack.Screen name="ServantHome" component={ServantHomeScreen} />
          )}
          <Stack.Screen name="Account" component={AccountScreen} />
          <Stack.Screen name="NewPassword" component={NewPasswordScreen} />
          <Stack.Screen name="Classes" component={ClassesScreen} />
          <Stack.Screen name="Stage" component={StageScreen} />
          <Stack.Screen name="Class" component={ClassScreen} />
          <Stack.Screen name="Kids" component={KidsScreen} />
          <Stack.Screen name="KidDetails" component={KidDetailsScreen} />
          <Stack.Screen name="KidForm" component={KidFormScreen} />
          <Stack.Screen name="Attendance" component={AttendanceScreen} />
          <Stack.Screen name="Capture" component={CaptureScreen} />
          <Stack.Screen name="Recognize" component={RecognizeScreen} />
          {/* Design samples; Recognize now covers both, so nothing opens them. */}
          <Stack.Screen name="Feast" component={FeastScreen} />
          <Stack.Screen name="FeastSetup" component={FeastSetupScreen} />
          <Stack.Screen name="FeastCamera" component={FeastCameraScreen} />
          <Stack.Screen name="FeastCard" component={FeastCardScreen} />
          <Stack.Screen name="Unsure" component={UnsureScreen} />
          <Stack.Screen
            name="Present"
            component={PresentScreen}
            options={{ animation: 'fade' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
