import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, Animated, Easing, StatusBar, ActivityIndicator, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FONTS } from '../constants/theme';

// The 1 second opening animation, shown while the session loads.
// Android's system splash before it is just the same dark green (app.json),
// so the logo appears to arrive on an empty screen:
//   0.00-0.35 s  the cart logo drives in from the left (with its speed lines)
//   0.25-0.60 s  a green ring pulses out around it
//   0.35-0.60 s  the "SLSU-GumaCart" pill (white outline) pops in
//   0.55-0.90 s  Buy, Sell, Exchange, Donate appear one after another
//   0.90-1.00 s  hold, then the app opens at exactly 1 s
// The app opens at 1 s, or when loading finishes if that takes longer (a
// small spinner appears after 1.6 s).
const { width: W } = Dimensions.get('window');
const LOGO = Math.min(W * 0.56, 240);
const native = Platform.OS !== 'web';
const WORDS = ['Buy', 'Sell', 'Exchange', 'Donate'];

// `still`: the finished last frame, no animation (used for the fade-out).
export default function SplashScreen({ onDone, still = false }) {
  const start = still ? 1 : 0;
  const [drive] = useState(() => new Animated.Value(start));
  const [ring] = useState(() => new Animated.Value(start));
  const [text] = useState(() => new Animated.Value(start));
  const [spinner] = useState(() => new Animated.Value(0));
  const [words] = useState(() => WORDS.map(() => new Animated.Value(start)));

  useEffect(() => {
    if (still) return undefined;
    Animated.parallel([
      Animated.timing(drive, { toValue: 1, duration: 350, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      Animated.timing(ring, { toValue: 1, duration: 350, delay: 250, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(text, { toValue: 1, duration: 250, delay: 350, easing: Easing.out(Easing.back(1.6)), useNativeDriver: native }),
      ...words.map((w, i) => Animated.timing(w, { toValue: 1, duration: 200, delay: 550 + i * 50, easing: Easing.out(Easing.cubic), useNativeDriver: native })),
    ]).start();
    const done = setTimeout(() => onDone?.(), 1000);
    Animated.timing(spinner, { toValue: 1, duration: 300, delay: 1600, useNativeDriver: native }).start();
    return () => clearTimeout(done);
  }, [drive, ring, text, words, spinner, onDone, still]);

  const logoStyle = {
    opacity: drive.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
    transform: [
      { translateX: drive.interpolate({ inputRange: [0, 1], outputRange: [-W * 0.45, 0] }) },
      { scale: drive.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0.86, 1.03, 1] }) },
    ],
  };
  const ringStyle = {
    opacity: ring.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.7, 0] }),
    transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1.22] }) }],
  };
  const pillStyle = {
    opacity: text.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1] }),
    transform: [{ scale: text.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
  };

  return (
    <LinearGradient colors={['#1A5C32', '#0B3A1C']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <View style={styles.logoWrap}>
        <Animated.View pointerEvents="none" style={[styles.ring, ringStyle]} />
        <Animated.View style={logoStyle}>
          <Image source={require('../assets/splash-emblem.png')} style={styles.logo} accessibilityLabel="GumaCart" />
        </Animated.View>
      </View>
      <Animated.View style={[styles.pill, pillStyle]}>
        <Text style={styles.pillText}>SLSU-GumaCart</Text>
      </Animated.View>
      <View style={styles.words}>
        {WORDS.map((word, i) => (
          <React.Fragment key={word}>
            {i > 0 ? <Animated.Text style={[styles.dot, { opacity: words[i] }]}>•</Animated.Text> : null}
            <Animated.Text style={[styles.word, { opacity: words[i], transform: [{ translateY: words[i].interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>{word}</Animated.Text>
          </React.Fragment>
        ))}
      </View>
      <Animated.View style={[styles.spinner, { opacity: spinner }]}>
        <ActivityIndicator size="small" color="#9BE05A" />
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B3A1C' },
  logoWrap: { width: LOGO, height: LOGO, alignItems: 'center', justifyContent: 'center' },
  logo: { width: LOGO, height: LOGO },
  ring: { position: 'absolute', width: LOGO * 0.9, height: LOGO * 0.9, borderRadius: LOGO, borderWidth: 3, borderColor: '#9BE05A' },
  pill: { marginTop: 22, paddingHorizontal: 22, paddingVertical: 8, borderRadius: 999, borderWidth: 2.5, borderColor: '#F1FBEA' },
  words: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  word: { fontSize: 15, fontWeight: '700', color: '#9BE05A', letterSpacing: 0.4 },
  dot: { fontSize: 15, color: '#9BE05A', marginHorizontal: 8 },
  pillText: { fontSize: 24, fontFamily: FONTS.heading, color: '#F1FBEA', letterSpacing: 0.5 },
  spinner: { position: 'absolute', bottom: '12%', left: 0, right: 0, alignItems: 'center' },
});
