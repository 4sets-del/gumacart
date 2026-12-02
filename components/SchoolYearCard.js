import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../firebaseConfig';
import { useTheme } from '../context/ThemeContext';
import { Alert } from './AppAlert';
import { schoolYearOf } from '../constants/school';
import { RADIUS } from '../constants/theme';

// Admin Panel → Users: start a new school year (everyone moves up a year,
// 4th year → Alumni, last year's alumni are warned and deleted after 30
// days), or undo the last one. The work happens on the server
// (startSchoolYear / undoSchoolYear in functions/index.js).
const sy = (s) => (s ? s.replace('-', '–') : '—');

export default function SchoolYearCard() {
  const { COLORS, styles } = useTheme(createStyles);
  const [cfg, setCfg] = useState(null);
  const [busy, setBusy] = useState(false);
  const next = schoolYearOf();

  const load = useCallback(async () => {
    try { setCfg((await getDoc(doc(db, 'config', 'schoolYear'))).data() || {}); } catch (e) { setCfg({}); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // Already in this school year: the button waits for the next one (June).
  const done = cfg?.current === next;
  const nextStart = `June ${Number(next.slice(0, 4)) + 1}`;
  const canUndo = cfg?.last && !cfg.last.undone;

  const start = async () => {
    setBusy(true);
    try {
      const { data: p } = await httpsCallable(functions, 'startSchoolYear')({ dryRun: true });
      const c = p.counts;
      setBusy(false);
      Alert.alert(
        `Start SY ${sy(p.sy)}?`,
        `1st → 2nd: ${c['1']}\n2nd → 3rd: ${c['2']}\n3rd → 4th: ${c['3']}\n4th → Alumni: ${c['4']}\nLast year's alumni (deleted in 30 days): ${c.alumni}\nFaculty (unchanged): ${c.faculty}\n\nEveryone is notified and asked to confirm their year level. You can undo this.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Start school year', icon: 'school', onPress: async () => {
            setBusy(true);
            try {
              const { data: r } = await httpsCallable(functions, 'startSchoolYear')({});
              Alert.alert('New school year started', `SY ${sy(r.sy)}: ${r.changes} student account${r.changes === 1 ? '' : 's'} updated.`);
            } catch (e) {
              Alert.alert('Could not start', e.message || 'Please try again.');
            } finally { setBusy(false); load(); }
          } },
        ],
      );
    } catch (e) {
      setBusy(false);
      Alert.alert('Could not start', e.message || 'Please try again.');
    }
  };

  const undo = () => {
    Alert.alert(
      `Undo SY ${sy(cfg.last.sy)}?`,
      'Every student goes back to the year level they had before, and alumni deletions are cancelled.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Undo', style: 'destructive', onPress: async () => {
          setBusy(true);
          try {
            const { data: r } = await httpsCallable(functions, 'undoSchoolYear')({});
            Alert.alert('Undone', `${r.restored} account${r.restored === 1 ? '' : 's'} restored.`);
          } catch (e) {
            Alert.alert('Could not undo', e.message || 'Please try again.');
          } finally { setBusy(false); load(); }
        } },
      ],
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.icon}><Ionicons name="school" size={20} color={COLORS.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>School year</Text>
          <Text style={styles.sub}>
            {cfg === null ? 'Loading…' : cfg.current ? `Current: SY ${sy(cfg.current)}` : 'Not started yet'}
          </Text>
        </View>
        {busy ? <ActivityIndicator color={COLORS.primary} /> : null}
      </View>
      <Text style={styles.help}>
        At the start of each school year: moves every student up a year (4th year → Alumni). Alumni keep their account one more year, then are warned and deleted after 30 days.
      </Text>
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.btn, (done || busy || cfg === null) && styles.btnOff]} disabled={done || busy || cfg === null} onPress={start} activeOpacity={0.85}>
          <Ionicons name="arrow-up-circle" size={16} color="#fff" />
          <Text style={styles.btnText}>{done ? `Next: SY ${Number(next.slice(0, 4)) + 1}–${Number(next.slice(5)) + 1} (from ${nextStart})` : `Start SY ${sy(next)}`}</Text>
        </TouchableOpacity>
        {canUndo ? (
          <TouchableOpacity style={styles.undo} disabled={busy} onPress={undo} activeOpacity={0.8}>
            <Ionicons name="arrow-undo" size={15} color={COLORS.error} />
            <Text style={styles.undoText}>Undo</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: COLORS.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.primaryPale, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  sub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  help: { fontSize: 12.5, color: COLORS.textMuted, lineHeight: 18, marginTop: 10 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42, borderRadius: 12, backgroundColor: COLORS.primary },
  btnOff: { opacity: 0.5 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 42, paddingHorizontal: 14, borderRadius: 12, backgroundColor: COLORS.errorLight },
  undoText: { color: COLORS.error, fontWeight: '800', fontSize: 14 },
});
