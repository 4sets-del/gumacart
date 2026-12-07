import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Alert } from './AppAlert';
import Sheet, { FormField, SheetSection } from './Sheet';
import AcademicFields from './AcademicFields';
import { normalizeCourse, yearLabel } from '../constants/school';
import { useMyCorrection, sendCorrection, withdrawCorrection } from '../utils/corrections';

// Students can't change their name, course or year level themselves (the
// admins set them from the registrar's lists); they ask for a correction
// here. Opened from Settings → Edit Profile and from the new-school-year
// prompt. While a request is pending it shows it, with a way to withdraw it.
export default function CorrectionSheet({ visible, onClose, onSent, intro }) {
  const { COLORS, styles } = useTheme(createStyles);
  const { userProfile } = useAuth();
  const request = useMyCorrection();
  const pending = request?.status === 'pending';
  const [name, setName] = useState('');
  const [course, setCourse] = useState(null);
  const [year, setYear] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(userProfile?.name || '');
    setCourse(normalizeCourse(userProfile?.course));
    setYear(userProfile?.yearLevel ?? null);
    setNote('');
  }, [visible, userProfile?.name, userProfile?.course, userProfile?.yearLevel]);

  const send = async () => {
    if (!name.trim()) { Alert.alert('Name', 'Please enter your full name.'); return; }
    if (!course || !year) { Alert.alert('Almost there', 'Please choose your course and year level.'); return; }
    const same = name.trim() === (userProfile?.name || '')
      && course === normalizeCourse(userProfile?.course) && year === userProfile?.yearLevel;
    if (same) { Alert.alert('Nothing changed', 'Change your name, course or year level to what it should be.'); return; }
    setBusy(true);
    try {
      await sendCorrection(userProfile, { name, course, yearLevel: year, note });
      Alert.alert('Request sent', "The admin will check it against the registrar's records. You'll be notified.");
      onSent?.();
      onClose();
    } catch (e) {
      Alert.alert('Error', 'Could not send your request. Please try again.');
    } finally { setBusy(false); }
  };

  const withdraw = () => {
    Alert.alert('Withdraw request?', 'Your details stay as they are now.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Withdraw', style: 'destructive', onPress: () => withdrawCorrection().catch(() => {}) },
    ]);
  };

  const describe = (d) => [d?.name, normalizeCourse(d?.course), d?.yearLevel != null ? yearLabel(d.yearLevel) : null].filter(Boolean).join(' · ');

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Request a correction"
      subtitle="Name, course or year level"
      icon="create"
      busy={busy}
      cancelText={pending ? 'Close' : 'Cancel'}
      action={pending ? null : { title: 'Send Request', icon: 'send', onPress: send, loading: busy }}
      footer={pending ? null : undefined}
    >
      {pending ? (
        <View>
          <View style={[styles.notice, { backgroundColor: COLORS.warningLight }]}>
            <Ionicons name="time" size={18} color={COLORS.warning} />
            <Text style={[styles.noticeText, { color: COLORS.warning }]}>Waiting for the admin to check it against the registrar's records.</Text>
          </View>
          <Text style={styles.label}>You asked to change</Text>
          <Text style={styles.value}>{describe(request.from)}</Text>
          <Text style={styles.label}>to</Text>
          <Text style={[styles.value, { color: COLORS.primary }]}>{describe(request.to)}</Text>
          {request.note ? <Text style={styles.note}>"{request.note}"</Text> : null}
          <TouchableOpacity style={styles.withdraw} onPress={withdraw} activeOpacity={0.8} accessibilityRole="button">
            <Text style={styles.withdrawText}>Withdraw request</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          <Text style={styles.intro}>
            {intro || "Your name, course and year level are set by the admins from the registrar's records. If something is wrong, for example you're repeating a year or are irregular, tell us what it should be."}
          </Text>
          {request?.status === 'rejected' ? (
            <View style={[styles.notice, { backgroundColor: COLORS.errorLight }]}>
              <Ionicons name="alert-circle" size={18} color={COLORS.error} />
              <Text style={[styles.noticeText, { color: COLORS.error }]}>Your last request wasn't approved: {request.reason || "it didn't match the registrar's records"}.</Text>
            </View>
          ) : null}
          <SheetSection title="What it should be" />
          <FormField label="Full name" icon="person-outline" value={name} onChangeText={setName} placeholder="As on your SLSU ID" maxLength={40} />
          <AcademicFields course={course} onCourse={setCourse} yearLevel={year} onYearLevel={setYear} withAlumni={userProfile?.yearLevel === 'alumni'} labelStyle={styles.label} />
          <FormField label="Note for the admin (optional)" icon="chatbox-ellipses-outline" value={note} onChangeText={setNote} placeholder="e.g. Repeating 2nd year" maxLength={150} multiline />
        </View>
      )}
    </Sheet>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  intro: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 12, marginBottom: 8 },
  value: { fontSize: 15, color: COLORS.textPrimary, fontWeight: '600' },
  note: { fontSize: 13.5, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 10 },
  notice: { flexDirection: 'row', gap: 8, alignItems: 'center', borderRadius: 12, padding: 12, marginBottom: 6 },
  noticeText: { flex: 1, fontSize: 13.5, lineHeight: 19, fontWeight: '600' },
  withdraw: { marginTop: 18, alignSelf: 'flex-start', paddingVertical: 8 },
  withdrawText: { color: COLORS.error, fontWeight: '700', fontSize: 14 },
});
