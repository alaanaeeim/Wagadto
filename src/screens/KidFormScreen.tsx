import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../components/Btn';
import { Chips } from '../components/Chips';
import {
  BirthDateField,
  dateParts,
  Field,
  readDate,
} from '../components/Field';
import { Icon } from '../components/Icon';
import { KeyboardScroll } from '../components/KeyboardScroll';
import { KidTiles } from '../components/KidTiles';
import { KidPhoto } from '../components/KidPhoto';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import { fetchStages } from '../lib/classes';
import { fetchFaces, findDuplicates, saveFace } from '../lib/faces';
import { fetchKids, Kid, saveKid } from '../lib/kids';
import { cleanPhone, phoneProblem } from '../lib/phone';
import { askForPhoto, PickedPhoto } from '../lib/photos';
import { useLoad } from '../lib/useLoad';
import FaceRecognizer from '../native/NativeFaceRecognizer';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';
import { showDialog } from '../lib/dialog';

/** Adds a new kid, or edits the one passed in the route. */
export function KidFormScreen({ navigation, route }: ScreenProps<'KidForm'>) {
  const insets = useSafeAreaInsets();
  const [kid, setKid] = useState<Kid | null>(route.params?.kid ?? null);
  const [name, setName] = useState(kid?.full_name ?? '');
  const [phone, setPhone] = useState(kid?.phone ?? '');
  const [familyPhone, setFamilyPhone] = useState(kid?.family_phone ?? '');
  const [birth, setBirth] = useState(() => dateParts(kid?.birth_date));
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const shot = route.params?.shot;
  const photoBase64 = shot?.photoBase64 ?? photo?.base64 ?? null;
  const { data: stages, reload: reloadStages } = useLoad(fetchStages);
  const classes = stages?.flatMap(s => s.classes) ?? [];
  const [picked, setPicked] = useState(route.params?.classId ?? null);
  // A servant of one class doesn't have to pick it for every new kid.
  const classId =
    picked ??
    kid?.class_id ??
    (!kid && classes.length === 1 ? classes[0].id : null);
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

  const save = async () => {
    if (busy) {
      return;
    }
    const fullName = name.trim().replace(/\s+/g, ' ');
    const ownPhone = cleanPhone(phone);
    const homePhone = cleanPhone(familyPhone);
    const birthDate = readDate(birth);
    if (!fullName) {
      return setError('اكتب اسم المخدوم');
    }
    if (!stages) {
      reloadStages();
      return setError('الفصول لسه بتحمّل، اتأكد من النت ودوس حفظ تاني');
    }
    // Without a class, the other servants wouldn't see this kid.
    if (classes.length > 0 && !classId) {
      return setError('اختار فصل المخدوم');
    }
    const homeProblem = phoneProblem(homePhone);
    if (homeProblem) {
      return setError(`رقم تليفون الأسرة: ${homeProblem}`);
    }
    const ownProblem = ownPhone ? phoneProblem(ownPhone) : null;
    if (ownProblem) {
      return setError(`رقم تليفون المخدوم: ${ownProblem}`);
    }
    if (birthDate === undefined) {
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
          class_id: classId,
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
    askForPhoto(
      'صورة المخدوم',
      result => {
        setError(null);
        setPhoto(result);
      },
      setError,
    );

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
        {classes.length > 0 ? (
          <View style={styles.field}>
            <Txt weight="medium">الفصل</Txt>
            {stages
              ?.filter(s => s.classes.length > 0)
              .map(s => (
                <View key={s.id} style={styles.stage}>
                  <Txt style={styles.stageName}>{s.name}</Txt>
                  <Chips
                    options={s.classes.map(c => ({ id: c.id, label: c.name }))}
                    chosen={classId ? [classId] : []}
                    onPress={busy ? undefined : setPicked}
                  />
                </View>
              ))}
          </View>
        ) : null}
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
        <BirthDateField value={birth} onChange={setBirth} editable={!busy} />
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
    showDialog({
      title: 'الوش ده متسجل قبل كده؟',
      message: `شبه: ${alike.map(k => k.full_name).join('، ')}`,
      icon: 'people',
      tone: 'warn',
      actions: [
        { title: 'أيوه هو، ارجع', onPress: () => resolve(false) },
        {
          title: 'لأ، حد تاني، احفظ',
          kind: 'cancel',
          onPress: () => resolve(true),
        },
      ],
      onDismiss: () => resolve(false),
    }),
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
  stage: { gap: 6 },
  stageName: { fontSize: 13, color: colors.muted },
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
