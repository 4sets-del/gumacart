import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Sheet from './Sheet';
import { useTheme } from '../context/ThemeContext';
import { tick } from '../utils/haptics';

// "How many?" with − / + (1 to max). Used when marking part of a listing's
// stock as sold. `describe(qty)` returns the line under the number.
export default function QuantitySheet({ visible, onClose, title, max, initial = 1, describe, confirmText, icon = 'bag-check', allNote = true, onConfirm }) {
  const { COLORS, styles } = useTheme(createStyles);
  const top = Math.max(1, max || 1);
  const [qty, setQty] = useState(1);
  useEffect(() => { if (visible) setQty(Math.min(Math.max(1, initial), top)); }, [visible, initial, top]);
  const step = (d) => { const n = Math.min(top, Math.max(1, qty + d)); if (n !== qty) { tick(); setQty(n); } };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={`${top} in stock`}
      icon={icon}
      action={{ title: typeof confirmText === 'function' ? confirmText(qty) : confirmText, icon, onPress: () => onConfirm(qty) }}
    >
      <View style={styles.row}>
        <TouchableOpacity style={[styles.btn, qty <= 1 && styles.btnOff]} disabled={qty <= 1} onPress={() => step(-1)} accessibilityRole="button" accessibilityLabel="One less">
          <Ionicons name="remove" size={26} color={qty <= 1 ? COLORS.textMuted : COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.qty} accessibilityLabel={`${qty}`}>{qty}</Text>
        <TouchableOpacity style={[styles.btn, qty >= top && styles.btnOff]} disabled={qty >= top} onPress={() => step(1)} accessibilityRole="button" accessibilityLabel="One more">
          <Ionicons name="add" size={26} color={qty >= top ? COLORS.textMuted : COLORS.primary} />
        </TouchableOpacity>
      </View>
      {qty < top || !allNote ? null : <Text style={styles.all}>All of it: the listing will be marked done.</Text>}
      {describe ? <Text style={styles.desc}>{describe(qty)}</Text> : null}
    </Sheet>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, marginTop: 8 },
  btn: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primaryPale },
  btnOff: { backgroundColor: COLORS.surfaceAlt },
  qty: { fontSize: 40, fontWeight: '800', color: COLORS.textPrimary, minWidth: 60, textAlign: 'center' },
  all: { textAlign: 'center', fontSize: 13, color: COLORS.warning, fontWeight: '700', marginTop: 10 },
  desc: { textAlign: 'center', fontSize: 14, color: COLORS.textSecondary, marginTop: 10, lineHeight: 20 },
});
