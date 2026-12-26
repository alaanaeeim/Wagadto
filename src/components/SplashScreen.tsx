import { useEffect, useRef } from 'react';
import { Animated, Platform, StatusBar, StyleSheet } from 'react-native';

const SPLASH_DURATION_MS = 1500;
const FADE_DURATION_MS = 400;

// Load the copy of the image bundled with the native app (iOS asset catalog /
// Android drawable) so it appears instantly, exactly like the launch screen.
const SPLASH_SOURCE = {
  uri: Platform.OS === 'android' ? 'splash_image' : 'SplashImage',
};

type Props = {
  /** Called when the splash starts fading out: mount the app underneath. */
  onHideStart: () => void;
  /** Called when the fade finishes: remove the splash. */
  onFinish: () => void;
};

/**
 * Full-screen splash shown on top of the app after the native launch screen,
 * so the same image stays visible for SPLASH_DURATION_MS before fading out.
 * The container is transparent: until the image draws, the identical native
 * splash behind React Native shows through, so there is no flash.
 */
export function SplashScreen({ onHideStart, onFinish }: Props) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      onHideStart();
      Animated.timing(opacity, {
        toValue: 0,
        duration: FADE_DURATION_MS,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [opacity, onHideStart, onFinish]);

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.container, { opacity }]}
    >
      <StatusBar barStyle="light-content" />
      <Animated.Image
        source={SPLASH_SOURCE}
        style={styles.image}
        fadeDuration={0}
        // Match the native launch screens: iOS crops to fill, Android stretches to fill.
        resizeMode={Platform.OS === 'android' ? 'stretch' : 'cover'}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 1000,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
