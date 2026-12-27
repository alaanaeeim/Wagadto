/**
 * وجدته (Wagadto): church attendance app.
 *
 * @format
 */

import { NavigationContainer } from '@react-navigation/native';
import { useEffect, useRef } from 'react';
import BootSplash from 'react-native-bootsplash';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/auth/AuthProvider';
import { DialogHost } from './src/components/DialogHost';
import { RootNavigator } from './src/navigation/RootNavigator';

// Keep the native splash visible at least this long (milliseconds).
const MIN_SPLASH_MS = 1500;

/** Hides the native splash once the saved login is checked. */
function SplashGate() {
  const { loading } = useAuth();
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (loading) {
      return;
    }
    const wait = Math.max(0, MIN_SPLASH_MS - (Date.now() - startedAt.current));
    const timer = setTimeout(() => BootSplash.hide({ fade: true }), wait);
    return () => clearTimeout(timer);
  }, [loading]);

  return null;
}

function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <SplashGate />
        <DialogHost>
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        </DialogHost>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;
