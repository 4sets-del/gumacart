import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, Animated, Easing, StatusBar, ActivityIndicator, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FONTS } from '../constants/theme';

// The ~1 second opening animation, shown while the session loads.
// Android's system splash before it is just the same dark green (app.json),
// so the logo appears to arrive on an empty screen:
//   0.00-0.40 s  the cart logo drives in from the left (with its speed lines)
//   0.30-0.75 s  a green ring pulses out around it
//   0.50-0.95 s  "SLSU-GumaCart" and the tagline rise in
// `onDone` fires when it has played (about 1 s); the app opens then, or when
// loading finishes if that takes longer (a small spinner appears after 1.6 s).
const { width: W } = Dimensions.get('window');
const LOGO = Math.min(W * 0.56, 240);
const native = Platform.OS !== 'web';

export default function SplashScreen({ onDone }) {
  const [drive] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));
  const [text] = useState(() => new Animated.Value(0));
  const [spinner] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(drive, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
      Animated.timing(ring, { toValue: 1, duration: 450, delay: 300, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(text, { toValue: 1, duration: 450, delay: 500, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
    ]).start();
    const done = setTimeout(() => onDone?.(), 1000);
    Animated.timing(spinner, { toValue: 1, duration: 300, delay: 1600, useNativeDriver: native }).start();
    return () => clearTimeout(done);
  }, [drive, ring, text, spinner, onDone]);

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
  const rise = (from) => ({
    opacity: text,
    transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
  });

  return (
    <LinearGradient colors={['#1A5C32', '#0B3A1C']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <View style={styles.logoWrap}>
        <Animated.View pointerEvents="none" style={[styles.ring, ringStyle]} />
        <Animated.View style={logoStyle}>
          <Image source={require('../assets/splash-emblem.png')} style={styles.logo} accessibilityLabel="GumaCart" />
        </Animated.View>
      </View>
      <Animated.Text style={[styles.title, rise(14)]}>SLSU-GumaCart</Animated.Text>
      <Animated.View style={rise(18)}>
        <Text style={styles.tagline}>Buy  •  Sell  •  Exchange  •  Donate</Text>
      </Animated.View>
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
  title: { marginTop: 18, fontSize: 30, fontFamily: FONTS.heading, color: '#F1FBEA', letterSpacing: 0.3 },
  tagline: { marginTop: 6, fontSize: 14, fontWeight: '700', color: '#9BE05A', letterSpacing: 0.4 },
  spinner: { position: 'absolute', bottom: '12%', left: 0, right: 0, alignItems: 'center' },
});
