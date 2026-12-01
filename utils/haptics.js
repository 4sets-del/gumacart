import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Light "clicks" like turning a dial: a tick when a carousel settles on the
// next item, when choosing a chip/option, per step of a stepper or star
// rating, on pull-to-refresh and switches. Phones only (browsers can't), and
// they can be turned off in Settings → Vibration.
const KEY = 'gumacart.haptics';
let enabled = true;
AsyncStorage.getItem(KEY).then((v) => { if (v === 'off') enabled = false; }).catch(() => {});

const supported = Platform.OS !== 'web';

// The lightest click: choosing, stepping, a carousel settling.
export function tick() {
  if (supported && enabled) Haptics.selectionAsync().catch(() => {});
}

// A slightly firmer click: confirming something (pull-to-refresh, saving).
export function bump() {
  if (supported && enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function hapticsEnabled() {
  return enabled;
}

export function setHapticsEnabled(on) {
  enabled = !!on;
  AsyncStorage.setItem(KEY, on ? 'on' : 'off').catch(() => {});
  if (on) tick();
}
