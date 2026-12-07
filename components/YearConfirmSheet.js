import React, { useState } from 'react';
import { Text, StyleSheet, View, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Alert } from './AppAlert';
import Sheet from './Sheet';
import CorrectionSheet from './CorrectionSheet';
import { schoolYearOf, academicLabel } from '../constants/school';
import { useMyCorrection } from '../utils/corrections';

// After the admin starts a new school year, every student is moved up a
// year and shown this once. If it's wrong (repeating, irregular, still
// enrolled after "graduating"), they request a correction, which the admin
// checks against the registrar's records. Alumni whose account is scheduled
// for deletion see it too; a pending correction keeps the account for now.
export default function YearConfirmSheet() {
  const { COLORS, styles } = useTheme(createStyles);
  const { userProfile } = useAuth();
  const request = useMyCorrection();
  const needed = !!userProfile?.needsYearConfirm;
  const [later, setLater] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const [saving, setSaving] = useState(false);

  const deleteOn = userProfile?.deletionScheduledAt?.toDate?.();
  const sy = schoolYearOf();

  const done = () => updateDoc(doc(db, 'users', auth.currentUser.uid), { needsYearConfirm: false });

  const confirm = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try { await done(); } catch (e) {
      Alert.alert('Error', 'Could not save. Please try again.');
    } finally { setSaving(false); }
  };

  return (
    <>
      <Sheet
        visible={needed && !later && !correcting}
        onClose={() => setLater(true)}
        title="Your year level"
        subtitle={`New school year: SY ${sy.replace('-', '–')}`}
        icon="school"
        cancelText="Later"
        busy={saving}
        action={{ title: "That's right", icon: 'checkmark', onPress: confirm, loading: saving }}
      >
        {deleteOn ? (
          <View style={[styles.notice, { backgroundColor: COLORS.errorLight }]}>
            <Text style={[styles.noticeText, { color: COLORS.error }]}>
              You graduated last school year, so this account will be deleted on {deleteOn.toLocaleDateString()}. Still enrolled? Request a correction below; the account is kept while the admin checks it.
            </Text>
          </View>
        ) : (
          <Text style={styles.intro}>We moved everyone up a year for the new school year. You're now:</Text>
        )}
        <View style={styles.current}>
          <Ionicons name="school" size={20} color={COLORS.primary} />
          <Text style={styles.currentText}>{academicLabel(userProfile)}</Text>
        </View>
        {request?.status === 'pending' ? (
          <Text style={styles.pending}>Your correction request is waiting for the admin.</Text>
        ) : (
          <TouchableOpacity style={styles.link} onPress={() => setCorrecting(true)} activeOpacity={0.8} accessibilityRole="button">
            <Ionicons name="create-outline" size={18} color={COLORS.primary} />
            <Text style={styles.linkText}>Not right? Request a correction</Text>
          </TouchableOpacity>
        )}
      </Sheet>
      <CorrectionSheet
        visible={correcting}
        onClose={() => setCorrecting(false)}
        onSent={() => done().catch(() => {})}
        intro="Repeating a year, irregular, or still enrolled? Tell us your correct details. The admin will check them against the registrar's records."
      />
    </>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  intro: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 6 },
  notice: { borderRadius: 12, padding: 12, marginBottom: 6 },
  noticeText: { fontSize: 13.5, lineHeight: 19, fontWeight: '600' },
  current: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.primaryPale, borderRadius: 12, padding: 14, marginTop: 8 },
  currentText: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, paddingVertical: 6 },
  linkText: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  pending: { fontSize: 13.5, color: COLORS.warning, fontWeight: '600', marginTop: 14 },
});
