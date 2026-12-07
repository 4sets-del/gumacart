import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { useTheme } from '../context/ThemeContext';
import { Alert } from './AppAlert';
import Sheet, { SheetOption } from './Sheet';
import { normalizeCourse, yearLabel } from '../constants/school';
import { approveCorrection, rejectCorrection } from '../utils/corrections';

const REJECT_REASONS = [
  "Not in the registrar's list",
  "Doesn't match the registrar's records",
  'Name must match the SLSU ID',
  'Duplicate or unclear request',
];

const describe = (d) => [d?.name, normalizeCourse(d?.course), d?.yearLevel != null ? yearLabel(d.yearLevel) : null].filter(Boolean).join(' · ');

// Admin Panel → Users: students' requests to correct their name, course or
// year level. The admin checks each against the registrar's list, then
// approves (applied to the profile) or rejects it with a reason.
export default function CorrectionRequests() {
  const { COLORS, styles } = useTheme(createStyles);
  const [requests, setRequests] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null);

  useEffect(() => onSnapshot(
    query(collection(db, 'corrections'), where('status', '==', 'pending')),
    (snap) => setRequests(snap.docs.map((d) => d.data())
      .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0))),
    () => setRequests([]),
  ), []);

  const approve = (r) => {
    Alert.alert('Approve correction?', `${r.userName}'s profile will change to:\n${describe(r.to)}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Approve', onPress: async () => {
        setBusyId(r.userId);
        try {
          const current = (await getDoc(doc(db, 'users', r.userId))).data();
          if (!current) throw new Error('This account no longer exists.');
          await approveCorrection(r, current);
        } catch (e) { Alert.alert('Could not approve', e.message || 'Please try again.'); }
        finally { setBusyId(null); }
      } },
    ]);
  };

  const reject = async (reason) => {
    const r = rejecting;
    setRejecting(null);
    setBusyId(r.userId);
    try { await rejectCorrection(r.userId, reason); } catch (e) { Alert.alert('Error', 'Could not reject.'); }
    finally { setBusyId(null); }
  };

  if (!requests) return null;
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Ionicons name="create" size={18} color={COLORS.primary} />
        <Text style={styles.title}>Correction requests</Text>
        <Text style={styles.count}>{requests.length}</Text>
      </View>
      {requests.length === 0 ? (
        <Text style={styles.empty}>No pending requests. Students ask here when their name, course or year level is wrong.</Text>
      ) : requests.map((r) => (
        <View key={r.userId} style={styles.card}>
          <Text style={styles.name}>{r.userName || 'Student'}</Text>
          {r.email ? <Text style={styles.email}>{r.email}</Text> : null}
          <Text style={styles.label}>Now</Text>
          <Text style={styles.value}>{describe(r.from)}</Text>
          <Text style={styles.label}>Should be</Text>
          <Text style={[styles.value, { color: COLORS.primary }]}>{describe(r.to)}</Text>
          {r.note ? <Text style={styles.note}>"{r.note}"</Text> : null}
          {busyId === r.userId ? <ActivityIndicator color={COLORS.primary} style={{ marginTop: 12 }} /> : (
            <View style={styles.row}>
              <TouchableOpacity style={[styles.btn, styles.rejectBtn]} activeOpacity={0.85} onPress={() => setRejecting(r)}>
                <Text style={[styles.btnText, { color: COLORS.error }]}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, { backgroundColor: COLORS.primary }]} activeOpacity={0.85} onPress={() => approve(r)}>
                <Text style={[styles.btnText, { color: '#fff' }]}>Approve</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}
      <Sheet
        visible={!!rejecting}
        onClose={() => setRejecting(null)}
        title="Reject correction"
        subtitle="The student is told the reason and can send a new request."
        icon="close-circle"
        tone="danger"
        footer={null}
      >
        {REJECT_REASONS.map((reason) => (
          <SheetOption key={reason} icon="alert-circle-outline" tone="danger" label={reason} onPress={() => reject(reason)} />
        ))}
      </Sheet>
    </View>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  wrap: { marginBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  count: { fontSize: 13, fontWeight: '700', color: COLORS.primary, backgroundColor: COLORS.primaryPale, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  empty: { fontSize: 13, color: COLORS.textMuted, lineHeight: 18 },
  card: { backgroundColor: COLORS.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  email: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 2 },
  label: { fontSize: 11.5, fontWeight: '700', color: COLORS.textMuted, marginTop: 10, textTransform: 'uppercase' },
  value: { fontSize: 14, color: COLORS.textPrimary, fontWeight: '600', marginTop: 2 },
  note: { fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 8 },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rejectBtn: { backgroundColor: COLORS.errorLight },
  btnText: { fontSize: 14, fontWeight: '700' },
});
