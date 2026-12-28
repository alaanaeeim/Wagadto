import { Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import {
  Camera,
  CameraRef,
  useCameraPermission,
} from 'react-native-vision-camera';
import { base64Of } from '../lib/photos';
import FaceRecognizer, { FaceResult } from '../native/NativeFaceRecognizer';
import { colors } from '../theme';
import { Btn } from './Btn';
import { Txt } from './Txt';

/** A part of the camera view: left, top, width and height as shares of it. */
export type Frame = [number, number, number, number];

export type FaceCameraRef = {
  /**
   * Reads the face the camera sees now, or only the one in `frame`, whose
   * photo is then the whole frame. Fails until the camera is ready.
   */
  scan: (withPhoto: boolean, frame?: Frame) => Promise<FaceResult>;
};

/** The frame in the pixels of an image. */
export const cropOf = (
  image: { width: number; height: number },
  [left, top, width, height]: Frame,
) =>
  [
    Math.round(left * image.width),
    Math.round(top * image.height),
    Math.round((left + width) * image.width),
    Math.round((top + height) * image.height),
  ] as const;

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
      scan: async (withPhoto, frame) => {
        if (!FaceRecognizer || !camera.current) {
          throw new Error('Camera is not ready');
        }
        const image = await camera.current.takeSnapshot();
        let view = image;
        try {
          if (frame) {
            view = await image.cropAsync(...cropOf(image, frame));
          }
          const path = await view.saveToTemporaryFileAsync('jpg', 95);
          const result = await FaceRecognizer.analyze(
            path,
            withPhoto && !frame,
          );
          if (withPhoto && frame) {
            // All of the frame, not only what is around the face.
            const jpeg = await view.toEncodedImageDataAsync('jpg', 95);
            result.photoBase64 = base64Of(jpeg.buffer);
          }
          return result;
        } finally {
          if (view !== image) {
            view.dispose();
          }
          image.dispose();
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
