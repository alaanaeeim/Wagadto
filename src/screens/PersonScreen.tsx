import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { roleLabel } from '../auth/roles';
import { Btn } from '../components/Btn';
import { EditButton } from '../components/EditButton';
import {
  BirthDateField,
  dateParts,
  Field,
  readDate,
} from '../components/Field';
import { Icon } from '../components/Icon';
import { KeyboardScroll } from '../components/KeyboardScroll';
import { KidPhoto } from '../components/KidPhoto';
import { LoadState } from '../components/LoadState';
import {
  hasPlace,
  NO_PLACE,
  Place,
  PlacePicker,
} from '../components/PlacePicker';
import { ScreenHeader } from '../components/ScreenHeader';
import { Txt } from '../components/Txt';
import {
  createPerson,
  offerLogin,
  resetPassword,
  updatePerson,
} from '../lib/accounts';
import { fetchStages, placesLabel } from '../lib/classes';
import { cleanPhone, phoneProblem } from '../lib/phone';
import { askForPhoto, PickedPhoto, savePhoto } from '../lib/photos';
import { useLoad } from '../lib/useLoad';
import ContactPicker from '../native/NativeContactPicker';
import type { ScreenProps } from '../navigation/types';
import { colors } from '../theme';
import { showDialog } from '../lib/dialog';

/**
 * The owner edits a person, or creates an account for a new one. Opened from
 * a class or a stage, the new person serves there, with nothing to pick.
 */
export function PersonScreen({ navigation, route }: ScreenProps<'Person'>) {
  const insets = useSafeAreaInsets();
  const { person, newIn } = route.params;
  const [name, setName] = useState(person?.full_name ?? '');
  const [phone, setPhone] = useState(person?.phone ?? '');
  const [birth, setBirth] = useState(() => dateParts(person?.birth_date));
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const current: Place = person ?? {
    ...NO_PLACE,
    ...(newIn?.role === 'servant' && { classIds: [newIn.id] }),
    ...(newIn?.role === 'stage_admin' && {
      role: newIn.role,
      stageIds: [newIn.id],
    }),
  };
  const [place, setPlace] = useState(current);
  // Someone who has a place keeps it unless the owner asks to change it.
  const [picking, setPicking] = useState(!hasPlace(current));
  const { data: stages, failed, reload } = useLoad(fetchStages);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // An existing person is only shown until the pencil is pressed.
  const [editing, setEditing] = useState(!person);
  const canType = editing && !busy;

  const cancel = () => {
    if (!person || busy) {
      return;
    }
    setName(person.full_name);
    setPhone(person.phone ?? '');
    setBirth(dateParts(person.birth_date));
    setPhoto(null);
    setPlace(current);
    setPicking(!hasPlace(current));
    setError(null);
    setEditing(false);
  };

  const pickContact = async () => {
    try {
      const contact = await ContactPicker?.pick();
      if (contact) {
        setError(null);
        setName(contact.name);
        setPhone(cleanPhone(contact.phone));
      }
    } catch (e) {
      console.warn('Picking a contact failed', e);
      setError('مقدرناش نفتح جهات الاتصال، اكتب الاسم والرقم بإيدك');
    }
  };

  const save = async () => {
    if (busy) {
      return;
    }
    const full_name = name.trim().replace(/\s+/g, ' ');
    const birth_date = readDate(birth);
    if (!full_name) {
      return setError('اكتب الاسم');
    }
    const wrongPhone = phoneProblem(phone);
    if (wrongPhone) {
      return setError(wrongPhone);
    }
    if (birth_date === undefined) {
      return setError('تاريخ الميلاد مش صح، اكتبه يوم وشهر وسنة');
    }
    if (picking && !hasPlace(place) && (!person || hasPlace(current))) {
      return setError('اختار المرحلة والفصل');
    }

    setBusy(true);
    setError(null);
    const input = {
      full_name,
      phone,
      birth_date,
      role: place.role,
      classIds: place.classIds,
      stageIds: place.stageIds,
    };
    const created = person ? null : await createPerson(input);
    const saved = created ?? (await updatePerson(person!.id, input));
    if (saved.problem !== null) {
      setError(saved.problem);
      setBusy(false);
      return;
    }
    const row = { id: saved.id, photo_path: person?.photo_path ?? null };
    const photoFailed =
      !!photo &&
      !(await savePhoto('person-photos', 'profiles', row, photo.base64));
    navigation.goBack();
    const next = () => {
      if (created?.password) {
        offerLogin(full_name, phone, created.password);
      }
    };
    if (photoFailed) {
      showDialog({
        title: 'الصورة متحفظتش',
        message: 'باقي البيانات اتحفظت. جرب الصورة تاني من صفحة الخادم.',
        icon: 'image',
        tone: 'warn',
        actions: [{ title: 'تمام', onPress: next }],
        dismissable: false,
      });
    } else {
      next();
    }
  };

  const reset = async () => {
    if (!person?.phone || busy) {
      return;
    }
    setBusy(true);
    setError(null);
    const result = await resetPassword(person.id);
    setBusy(false);
    if (result.problem === null && result.password) {
      offerLogin(person.full_name, person.phone, result.password);
    } else {
      setError(result.problem);
    }
  };

  const photoUri = photo?.uri ?? person?.photoUrl ?? null;

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScreenHeader
        title={
          person?.full_name ??
          (newIn?.role === 'stage_admin' ? 'إضافة أمين' : 'إضافة خادم')
        }
        subtitle={newIn?.label}
        onBack={navigation.goBack}
        end={
          person && !editing ? (
            <EditButton
              label="تعديل البيانات"
              onPress={() => setEditing(true)}
            />
          ) : undefined
        }
      />
      <KeyboardScroll contentContainerStyle={styles.body}>
        <View style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="صورة الخادم، اختياري"
            disabled={!canType}
            onPress={() => askForPhoto('الصورة', setPhoto, setError)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <KidPhoto
              name={name.trim() || '؟'}
              uri={photoUri}
              letterSize={38}
              style={styles.photo}
            />
            {editing ? (
              <View style={styles.camera}>
                <Icon name="camera" size={18} color={colors.white} />
              </View>
            ) : null}
          </Pressable>
          {!person && ContactPicker ? (
            <Btn
              title="اختاره من جهات الاتصال"
              variant="outline"
              fontSize={15}
              style={styles.flex1}
              onPress={busy ? undefined : pickContact}
            />
          ) : null}
        </View>

        <Field
          label="الاسم"
          editable={canType}
          value={name}
          onChangeText={setName}
        />
        <Field
          label="رقم التليفون (بيدخل بيه)"
          problem={phone ? phoneProblem(phone) : null}
          keyboardType="phone-pad"
          editable={canType}
          value={phone}
          onChangeText={text => setPhone(cleanPhone(text))}
        />
        {editing || person?.birth_date ? (
          <BirthDateField
            label={editing ? 'تاريخ الميلاد (اختياري)' : 'تاريخ الميلاد'}
            value={birth}
            onChange={setBirth}
            editable={canType}
          />
        ) : null}

        {newIn ? null : !stages ? (
          <LoadState failed={failed} onRetry={reload} />
        ) : picking && editing ? (
          <View style={styles.card}>
            <PlacePicker stages={stages} value={place} onChange={setPlace} />
            {hasPlace(current) ? (
              <Btn
                title="خليه في مكانه"
                variant="neutral"
                height={48}
                fontSize={15}
                onPress={() => {
                  setPlace(current);
                  setPicking(false);
                  setError(null);
                }}
              />
            ) : null}
          </View>
        ) : person ? (
          <View style={styles.card}>
            <View style={styles.place}>
              <View style={styles.placeIcon}>
                <Icon
                  name={person.role === 'stage_admin' ? 'shield' : 'book'}
                  size={22}
                  color={colors.teal}
                />
              </View>
              <View style={styles.flex1}>
                <Txt style={styles.small}>{roleLabel[person.role]}</Txt>
                <Txt weight="bold" style={styles.placeName}>
                  {placesLabel(person, stages) ?? 'لسه متحددش مكانه'}
                </Txt>
              </View>
            </View>
            {editing ? (
              <Btn
                title="تغيير المرحلة"
                variant="outline"
                height={48}
                fontSize={15}
                onPress={() =>
                  showDialog({
                    title: 'تغيير المرحلة؟',
                    message: `${person.full_name} دلوقتي في ${placesLabel(
                      person,
                      stages,
                    )}. عايز تنقله؟`,
                    icon: 'book',
                    tone: 'warn',
                    actions: [
                      {
                        title: 'نعم',
                        onPress: () => {
                          setPlace(NO_PLACE);
                          setPicking(true);
                        },
                      },
                      { title: 'لا', kind: 'cancel' },
                    ],
                  })
                }
              />
            ) : null}
          </View>
        ) : null}

        {editing && person?.phone ? (
          <Btn
            title="كلمة سر جديدة"
            variant="outline"
            fontSize={15}
            onPress={() =>
              showDialog({
                title: 'كلمة سر جديدة؟',
                message: `القديمة بتاعة ${person.full_name} هتبطل تشتغل، وهتنسخ الجديدة وتديهاله.`,
                icon: 'key',
                tone: 'warn',
                actions: [
                  { title: 'اعمل جديدة', onPress: reset },
                  { title: 'إلغاء', kind: 'cancel' },
                ],
              })
            }
          />
        ) : null}
      </KeyboardScroll>
      {editing ? (
        <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
          {error ? (
            <Txt style={styles.error} accessibilityRole="alert">
              {error}
            </Txt>
          ) : null}
          <View style={styles.actions}>
            <Btn
              style={styles.flex1}
              title={busy ? undefined : 'حفظ'}
              accessibilityLabel="حفظ"
              onPress={save}
            >
              <ActivityIndicator color={colors.white} />
            </Btn>
            {person ? (
              <Btn
                title="إلغاء"
                variant="neutral"
                style={styles.flex1}
                onPress={cancel}
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex1: { flex: 1 },
  body: { padding: 20, gap: 18 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  photo: { width: 96, height: 96, borderRadius: 24 },
  camera: {
    position: 'absolute',
    bottom: 0,
    start: 0,
    width: 36,
    height: 36,
    borderTopEndRadius: 14,
    borderBottomStartRadius: 24,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: 12 },
  card: {
    padding: 16,
    gap: 16,
    borderRadius: 22,
    backgroundColor: colors.white,
  },
  place: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  placeIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeName: { fontSize: 17 },
  small: { fontSize: 13, color: colors.muted },
  footer: { paddingTop: 12, paddingHorizontal: 20, gap: 10 },
  error: { color: colors.danger, textAlign: 'center' },
  pressed: { opacity: 0.75 },
});
