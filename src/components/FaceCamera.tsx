import { Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import {
  Camera,
  CameraRef,
  useCameraPermission,
} from 'react-native-vision-camera';
import FaceRecognizer, { FaceResult } from '../native/NativeFaceRecognizer';
import { colors } from '../theme';
import { Btn } from './Btn';
import { Txt } from './Txt';

export type FaceCameraRef = {
  /** Reads the face the camera sees now. Fails until the camera is ready. */
  scan: (withPhoto: boolean) => Promise<FaceResult>;
};

/** Live camera that can read faces, or the reason it can't be shown. */
export function FaceCamera({
  ref,
  position,
  active,
}: {
  ref: Ref<FaceCameraRef>;
  position: 'front' | 'back';
  active: boolean;
}) {
  const camera = useRef<CameraRef>(null);
  const permission = useCameraPermission();
  const { canRequestPermission, requestPermission } = permission;
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (canRequestPermission) {
      requestPermission();
    }
  }, [canRequestPermission, requestPermission]);

  useImperativeHandle(
    ref,
    () => ({
      scan: async withPhoto => {
        if (!FaceRecognizer || !camera.current) {
          throw new Error('Camera is not ready');
        }
        const snapshot = await camera.current.takeSnapshot();
        try {
          const path = await snapshot.saveToTemporaryFileAsync('jpg', 90);
          return await FaceRecognizer.analyze(path, withPhoto);
        } finally {
          snapshot.dispose();
        }
      },
    }),
    [],
  );

  if (!FaceRecognizer) {
    return <Message text="التعرف بالكاميرا شغال على الأندرويد بس دلوقتي" />;
  }
  if (!permission.hasPermission) {
    return (
      <Message text="اسمح للتطبيق يستخدم الكاميرا عشان يتعرف على المخدومين">
        <Btn
          title="السماح بالكاميرا"
          variant="light"
          height={48}
          fontSize={15}
          onPress={async () => {
            if (!(await requestPermission())) {
              Linking.openSettings();
            }
          }}
        />
      </Message>
    );
  }
  if (broken) {
    return (
      <Message text="الكاميرا مش راضية تفتح">
        <Btn
          title="جرب تاني"
          variant="light"
          height={48}
          fontSize={15}
          onPress={() => setBroken(false)}
        />
      </Message>
    );
  }
  return (
    <Camera
      ref={camera}
      style={StyleSheet.absoluteFill}
      device={position}
      isActive={active}
      onError={e => {
        console.warn('Camera failed', e);
        setBroken(true);
      }}
    />
  );
}

function Message({
  text,
  children,
}: {
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.message}>
      <Txt style={styles.text}>{text}</Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 32,
  },
  text: { fontSize: 16, color: colors.white, textAlign: 'center' },
});
