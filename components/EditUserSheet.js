import React, { useEffect, useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Alert } from './AppAlert';
import Sheet, { FormField } from './Sheet';
import AcademicFields from './AcademicFields';
import { normalizeCourse } from '../constants/school';
import { applyAcademicDetails } from '../utils/corrections';

// Admin Panel → Users → Edit: set a person's name, course and year level
// (e.g. from the registrar's list of repeaters and irregular students).
// `user` is the profile being edited; onSaved gets the new values.
export default function EditUserSheet({ user, onClose, onSaved }) {
  const { styles } = useTheme(createStyles);
  const [name, setName] = useState('');
  const [course, setCourse] = useState(null);
  const [year, setYear] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setCourse(normalizeCourse(user.course));
    setYear(user.yearLevel ?? (user.role === 'faculty' ? 'faculty' : null));
  }, [user]);

  const save = async () => {
    if (!name.trim()) { Alert.alert('Name', 'Please enter the full name.'); return; }
    if (!course || !year) { Alert.alert('Almost there', 'Please choose the course and year level.'); return; }
    setSaving(true);
    try {
      await applyAcademicDetails(user.id, user, { name, course, yearLevel: year });
      onSaved?.({ name: name.trim(), course, yearLevel: year });
      onClose();
    } catch (e) { Alert.alert('Error', 'Could not save. Please try again.'); }
    finally { setSaving(false); }
  };

  return (
    <Sheet
      visible={!!user}
      onClose={onClose}
      title="Edit user"
      subtitle={user?.email}
      icon="create"
      busy={saving}
      action={{ title: 'Save', icon: 'checkmark', onPress: save, loading: saving }}
    >
      <Text style={styles.intro}>Use the registrar's records. The student is shown the new details right away.</Text>
      <FormField label="Full name" icon="person-outline" value={name} onChangeText={setName} placeholder="As on the SLSU ID" maxLength={40} />
      <AcademicFields course={course} onCourse={setCourse} yearLevel={year} onYearLevel={setYear} withAlumni labelStyle={styles.label} />
    </Sheet>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  intro: { fontSize: 13.5, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 12, marginBottom: 8 },
});
