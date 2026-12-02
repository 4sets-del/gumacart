import React, { useEffect, useState } from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { doc, updateDoc, deleteField } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Alert } from './AppAlert';
import Sheet from './Sheet';
import AcademicFields from './AcademicFields';
import { schoolYearOf, normalizeCourse } from '../constants/school';

// After the admin starts a new school year, every student is moved up a
// year and asked once to confirm it (irregular students can correct it).
// Alumni whose account is scheduled for deletion see it too: picking a
// year level other than Alumni keeps their account.
export default function YearConfirmSheet() {
  const { COLORS, styles } = useTheme(createStyles);
  const { userProfile } = useAuth();
  const needed = !!userProfile?.needsYearConfirm;
  const [later, setLater] = useState(false);
  const [course, setCourse] = useState(null);
  const [year, setYear] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (needed) {
      setCourse(normalizeCourse(userProfile?.course));
      setYear(userProfile?.yearLevel ?? null);
    }
  }, [needed, userProfile?.course, userProfile?.yearLevel]);

  const deleteOn = userProfile?.deletionScheduledAt?.toDate?.();
  const sy = schoolYearOf();

  const confirm = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    if (!course || !year) { Alert.alert('Almost there', 'Please choose your course and year level.'); return; }
    setSaving(true);
    try {
      const graduate = year === 'alumni';
      await updateDoc(doc(db, 'users', uid), {
        course,
        yearLevel: year,
        needsYearConfirm: false,
        // Still enrolled (or faculty): no longer alumni, account kept.
        ...(graduate
          ? (userProfile?.alumniSY ? {} : { alumniSY: sy })
          : { alumniSY: deleteField(), deletionScheduledAt: deleteField() }),
      });
      if (deleteOn && !graduate) Alert.alert('Account kept', 'Thanks! Your account will not be deleted.');
    } catch (e) {
      Alert.alert('Error', 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible={needed && !later}
      onClose={() => setLater(true)}
      title="Confirm your year level"
      subtitle={`New school year: SY ${sy.replace('-', '–')}`}
      icon="school"
      cancelText="Later"
      busy={saving}
      action={{ title: 'Confirm', icon: 'checkmark', onPress: confirm, loading: saving }}
    >
      {deleteOn ? (
        <View style={[styles.notice, { backgroundColor: COLORS.errorLight }]}>
          <Text style={[styles.noticeText, { color: COLORS.error }]}>
            You graduated last school year, so this account will be deleted on {deleteOn.toLocaleDateString()}. Still enrolled? Pick your year level below to keep it.
          </Text>
        </View>
      ) : (
        <Text style={styles.intro}>
          We moved everyone up a year for the new school year. Is this right? Repeating a year, shifting or graduated? Just pick the correct one.
        </Text>
      )}
      <AcademicFields
        course={course}
        onCourse={setCourse}
        yearLevel={year}
        onYearLevel={setYear}
        withAlumni
        labelStyle={styles.label}
      />
    </Sheet>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  intro: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 6 },
  notice: { borderRadius: 12, padding: 12, marginBottom: 6 },
  noticeText: { fontSize: 13.5, lineHeight: 19, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 12, marginBottom: 8 },
});
