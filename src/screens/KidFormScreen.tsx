import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import {
  ImagePickerResponse,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../components/Btn';
import { Icon } from '../components/Icon';
import { KeyboardScroll } from '../components/KeyboardScroll';
import { KidTiles } from '../components/KidTiles';
import { KidPhoto } from '../components/KidPhoto';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import { parseBirthDate, toLatinDigits } from '../lib/dates';
import { fetchFaces, findDuplicates, saveFace } from '../lib/faces';
import { fetchKids, Kid, saveKid } from '../lib/kids';
import { cleanPhone, phoneProblem } from '../lib/phone';
import FaceRecognizer from '../native/NativeFaceRecognizer';
import type { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

// Clear enough to recognize a face, small enough for mobile data.
const PHOTO = {
  mediaType: 'photo',
  maxWidth: 900,
  maxHeight: 900,
  quality: 0.8,
  includeBase64: true,
  // iPhone photos can be HEIC; the bucket only takes JPEG.
  assetRepresentationMode: 'compatible',
} as const;

/** Adds a new kid, or edits the one passed in the route. */
export function KidFormScreen({ navigation, route }: ScreenProps<'KidForm'>) {
  const insets = useSafeAreaInsets();
  const [kid, setKid] = useState<Kid | null>(route.params?.kid ?? null);
  const [name, setName] = useState(kid?.full_name ?? '');
  const [phone, setPhone] = useState(kid?.phone ?? '');
  const [familyPhone, setFamilyPhone] = useState(kid?.family_phone ?? '');
  const [y = '', m = '', d = ''] = kid?.birth_date?.split('-') ?? [];
  const [day, setDay] = useState(d);
  const [month, setMonth] = useState(m);
  const [year, setYear] = useState(y);
  const [photo, setPhoto] = useState<{ uri: string; base64: string } | null>(
    null,
  );
  const shot = route.params?.shot;
  const photoBase64 = shot?.photoBase64 ?? photo?.base64 ?? null;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Kids already registered with a face like this one; null until checked.
  const [alike, setAlike] = useState<Kid[] | null>(null);
  const kidId = kid?.id;
  const findAlike = useCallback(async () => {
    if (!shot) {
      return [];
    }
    const [faces, kids] = await Promise.all([fetchFaces(), fetchKids()]);
    return findDuplicates(shot.embedding, faces).flatMap(
      id => kids.find(k => k.id === id && id !== kidId) ?? [],
    );
  }, [shot, kidId]);

  // Runs again on coming back from a look-alike's page, where they may have
  // been deleted.
  useFocusEffect(
    useCallback(() => {
      let stale = false;
      setAlike(null);
      findAlike()
        .then(found => {
          if (!stale) {
            setAlike(found);
          }
        })
        // Saving checks again, and reports it if there is no connection.
        .catch(e => console.warn('Checking for the same face failed', e));
      return () => {
        stale = true;
      };
    }, [findAlike]),
  );

  const pick = async (from: 'camera' | 'library') => {
    let result: ImagePickerResponse;
    try {
      result = await (from === 'camera'
        ? launchCamera({ ...PHOTO, cameraType: 'back' })
        : launchImageLibrary({ ...PHOTO, selectionLimit: 1 }));
    } catch {
      result = { errorCode: 'others' };
    }
    if (result.didCancel) {
      return;
    }
    const asset = result.assets?.[0];
    if (!asset?.uri || !asset.base64) {
      setError(
        result.errorCode === 'permission'
          ? 'اسمح للتطبيق يستخدم الكاميرا من إعدادات الموبايل'
          : 'مقدرناش ناخد الصورة، جرب تاني',
      );
      return;
    }
    setError(null);
    setPhoto({ uri: asset.uri, base64: asset.base64 });
  };

  const save = async () => {
    if (busy) {
      return;
    }
    const fullName = name.trim().replace(/\s+/g, ' ');
    const ownPhone = cleanPhone(phone);
    const homePhone = cleanPhone(familyPhone);
    const hasDate = !!(day || month || year);
    const birthDate = hasDate ? parseBirthDate(day, month, year) : null;
    if (!fullName) {
      return setError('اكتب اسم المخدوم');
    }
    const homeProblem = phoneProblem(homePhone);
    if (homeProblem) {
      return setError(`رقم تليفون الأسرة: ${homeProblem}`);
    }
    const ownProblem = ownPhone ? phoneProblem(ownPhone) : null;
    if (ownProblem) {
      return setError(`رقم تليفون المخدوم: ${ownProblem}`);
    }
    if (hasDate && !birthDate) {
      return setError('تاريخ الميلاد مش صح، اكتبه يوم وشهر وسنة');
    }

    setBusy(true);
    setError(null);
    try {
      const found = alike ?? (await findAlike());
      setAlike(found);
      if (found.length > 0 && !(await confirmDifferent(found))) {
        setBusy(false);
        return;
      }
      const saved = await saveKid(
        {
          full_name: fullName,
          phone: ownPhone || null,
          family_phone: homePhone,
          birth_date: birthDate,
        },
        kid,
        photoBase64,
      );
      if (saved.photoFailed) {
        // Saving again now edits this kid instead of adding a second one.
        setKid(saved.kid);
        setError('البيانات اتحفظت بس الصورة لأ، دوس حفظ تاني');
        setBusy(false);
        return;
      }
      if (shot && !(await saveFace(saved.kid.id, shot))) {
        setKid(saved.kid);
        setError('البيانات اتحفظت بس بيانات التعرف لأ، دوس حفظ تاني');
        setBusy(false);
        return;
      }
      navigation.goBack();
    } catch (e) {
      console.warn('Saving kid failed', e);
      setError('مقدرناش نحفظ، اتأكد من النت وجرب تاني');
      setBusy(false);
    }
  };

  // Phones that can't recognize faces yet (iPhone) only save one photo.
  const pickOne = () =>
    Alert.alert('صورة المخدوم', undefined, [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'من الصور', onPress: () => pick('library') },
      { text: 'افتح الكاميرا', onPress: () => pick('camera') },
    ]);

  const choosePhoto = () => {
    setError(null);
    if (FaceRecognizer) {
      navigation.navigate('Capture');
    } else {
      pickOne();
    }
  };

  const photoUri = shot
    ? `data:image/jpeg;base64,${shot.photoBase64}`
    : photo?.uri ?? kid?.photoUrl ?? null;
  const digits = (set: (v: string) => void) => (text: string) =>
    set(toLatinDigits(text).replace(/\D/g, ''));

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScreenHeader
        title={route.params?.kid ? 'تعديل البيانات' : 'إضافة مخدوم جديد'}
        onBack={navigation.goBack}
      />
      <KeyboardScroll contentContainerStyle={styles.body}>
        <View style={styles.photoCard}>
          <KidPhoto
            name={name.trim() || '؟'}
            uri={photoUri}
            letterSize={110}
            style={styles.photo}
          />
          <Pressable
            accessibilityRole="button"
            onPress={busy ? undefined : choosePhoto}
            style={({ pressed }) => [
              styles.photoBtn,
              pressed && styles.pressed,
            ]}
          >
            <Icon name="camera" size={20} color={colors.white} />
            <Txt weight="semibold" style={styles.photoBtnText}>
              {photoUri ? 'تغيير الصورة' : 'صوّر المخدوم'}
            </Txt>
          </Pressable>
        </View>

        {alike && alike.length > 0 ? (
          <View style={styles.alike} accessibilityLiveRegion="polite">
            <Txt weight="semibold" style={styles.alikeTitle}>
              الوش ده شبه{' '}
              {alike.length === 1 ? 'مخدوم متسجل' : 'مخدومين متسجلين'}
            </Txt>
            <Txt style={styles.alikeHint}>
              لو هو نفسه، دوس على صورته وافتح صفحته بدل ما يتكرر
            </Txt>
            <KidTiles
              kids={alike}
              onPress={k => navigation.navigate('KidDetails', { id: k.id })}
            />
          </View>
        ) : null}

        <Field
          label="الاسم"
          value={name}
          onChangeText={setName}
          editable={!busy}
        />
        <Field
          label="رقم تليفون الأسرة"
          value={familyPhone}
          problem={familyPhone ? phoneProblem(familyPhone) : null}
          onChangeText={text => setFamilyPhone(cleanPhone(text))}
          keyboardType="phone-pad"
          editable={!busy}
        />
        <Field
          label="رقم تليفون المخدوم (لو عنده)"
          value={phone}
          problem={phone ? phoneProblem(phone) : null}
          onChangeText={text => setPhone(cleanPhone(text))}
          keyboardType="phone-pad"
          editable={!busy}
        />
        <View style={styles.field}>
          <Txt weight="medium">تاريخ الميلاد</Txt>
          <View style={styles.dateRow}>
            <DateInput
              label="يوم"
              value={day}
              onChangeText={digits(setDay)}
              maxLength={2}
              editable={!busy}
            />
            <DateInput
              label="شهر"
              value={month}
              onChangeText={digits(setMonth)}
              maxLength={2}
              editable={!busy}
            />
            <DateInput
              label="سنة"
              value={year}
              onChangeText={digits(setYear)}
              maxLength={4}
              editable={!busy}
            />
          </View>
        </View>
      </KeyboardScroll>

      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        {error ? (
          <Txt
            weight="medium"
            style={styles.error}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {error}
          </Txt>
        ) : null}
        <Btn
          title={busy ? undefined : 'حفظ'}
          accessibilityLabel="حفظ"
          onPress={save}
        >
          <ActivityIndicator color={colors.white} />
        </Btn>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Twins and siblings can look alike, so the servant decides. */
function confirmDifferent(alike: Kid[]) {
  return new Promise<boolean>(resolve =>
    Alert.alert(
      'الوش ده متسجل قبل كده؟',
      `شبه: ${alike.map(k => k.full_name).join('، ')}`,
      [
        {
          text: 'أيوه هو، ارجع',
          style: 'cancel',
          onPress: () => resolve(false),
        },
        { text: 'لأ، حد تاني، احفظ', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

/** `problem` shows under the input while typing. */
function Field({
  label,
  problem,
  ...input
}: { label: string; problem?: string | null } & TextInputProps) {
  return (
    <View style={styles.field}>
      <Txt weight="medium">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        autoCorrect={false}
        style={[styles.input, problem ? styles.inputWrong : null]}
        {...input}
      />
      {problem ? (
        <Txt style={styles.problem} accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
    </View>
  );
}

function DateInput({ label, ...input }: { label: string } & TextInputProps) {
  return (
    <TextInput
      accessibilityLabel={`تاريخ الميلاد، ${label}`}
      placeholder={label}
      placeholderTextColor={colors.muted}
      keyboardType="number-pad"
      style={[styles.input, styles.dateInput]}
      {...input}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 16 },
  photoCard: { borderRadius: 22, overflow: 'hidden' },
  photo: { width: '100%', aspectRatio: 1 },
  // On the photo's bottom right corner (the app is always right-to-left). The
  // card rounds the outer corner.
  photoBtn: {
    position: 'absolute',
    bottom: 0,
    start: 0,
    height: 48,
    paddingHorizontal: 18,
    borderTopEndRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.teal,
  },
  photoBtnText: { fontSize: 15, color: colors.white },
  pressed: { opacity: 0.75 },
  alike: {
    backgroundColor: colors.verseBg,
    borderRadius: 22,
    padding: 16,
    gap: 8,
  },
  alikeTitle: { fontSize: 16 },
  alikeHint: { fontSize: 13, color: colors.muted },
  field: { gap: 7 },
  input: {
    height: 52,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    borderRadius: 15,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.ink,
    textAlign: 'right',
  },
  inputWrong: { borderColor: colors.danger },
  problem: { fontSize: 13, color: colors.danger },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateInput: { flex: 1, textAlign: 'center' },
  footer: { paddingTop: 12, paddingHorizontal: 20, gap: 10 },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerBg,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    overflow: 'hidden',
  },
});
