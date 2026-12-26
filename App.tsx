/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import { NewAppScreen } from '@react-native/new-app-screen';
import { useCallback, useState } from 'react';
import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { SplashScreen } from './src/components/SplashScreen';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  // 'splash' = only the splash; 'fading' = app mounted under the fading splash.
  const [phase, setPhase] = useState<'splash' | 'fading' | 'done'>('splash');
  const startHide = useCallback(() => setPhase('fading'), []);
  const finishHide = useCallback(() => setPhase('done'), []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      {phase !== 'splash' && <AppContent />}
      {phase !== 'done' && (
        <SplashScreen onHideStart={startHide} onFinish={finishHide} />
      )}
    </SafeAreaProvider>
  );
}

function AppContent() {
  const safeAreaInsets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <NewAppScreen
        templateFileName="App.tsx"
        safeAreaInsets={safeAreaInsets}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;
