import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, StatusBar,
} from 'react-native';
import KeyboardScrollView from '../components/KeyboardScrollView';
import { Alert } from '../components/AppAlert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { RADIUS, FONTS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import GradientButton from '../components/GradientButton';
import { SCHOOL_DOMAIN, isSchoolEmail, passwordProblem } from '../constants/school';
import AcademicFields from '../components/AcademicFields';

export default function SignupScreen({ navigation }) {
  const { COLORS, styles } = useTheme(createStyles);
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false); // Terms and Privacy checkbox
  const [loading, setLoading] = useState(false);
  const [course, setCourse] = useState(null);
  const [yearLevel, setYearLevel] = useState(null);

  // Shown in red once they've typed a full email that isn't an SLSU one.
  const emailWrong = email.includes('@') && !isSchoolEmail(email);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const handleSignup = async () => {
    if (!name.trim() || !email || !password) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (!course) {
      Alert.alert('Course', 'Please choose your course.');
      return;
    }
    if (!yearLevel) {
      Alert.alert('Year level', 'Please choose your year level (or Faculty).');
      return;
    }
    if (!isSchoolEmail(email)) {
      Alert.alert('SLSU email required', `GumaCart is only for the SLSU community. Please sign up with your institutional email ending in @${SCHOOL_DOMAIN}.`);
      return;
    }
    if (!agreed) {
      Alert.alert('Terms and Privacy', 'Please read and agree to the Terms and Conditions and Privacy Policy first.');
      return;
    }
    if (passwordProblem(password)) {
      Alert.alert('Weak password', passwordProblem(password));
      return;
    }

    createAccount();
  };

  // Everyone is the same kind of account (students and faculty alike);
  // faculty pick "Faculty" as their year level.
  const createAccount = async () => {
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      const user = userCredential.user;
      await updateProfile(user, { displayName: name.trim() });
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid, name: name.trim(), email: email.trim().toLowerCase(),
        createdAt: serverTimestamp(),
        role: 'student',
        facultyRequest: 'none',
        course,
        yearLevel,
      });
      await sendEmailVerification(user);
      // No popup needed — the EmailVerification screen already explains this
      // and shows automatically since user.emailVerified is false.
    } catch (error) {
      let message = 'Something went wrong. Please try again.';
      if (error.code === 'auth/email-already-in-use') message = 'That email is already registered.';
      else if (error.code === 'auth/invalid-email') message = 'Please enter a valid email address.';
      Alert.alert('Sign Up Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.safe, { paddingTop: insets.top }]}>
      <StatusBar barStyle={COLORS.statusBar} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <KeyboardScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Go back" style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <View style={styles.logoSection}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.tagline}>Join the SLSU campus marketplace.</Text>
          </View>

          <View style={styles.form}>

            <AcademicFields
              course={course}
              onCourse={setCourse}
              yearLevel={yearLevel}
              onYearLevel={setYearLevel}
              labelStyle={styles.fieldLabel}
            />

            <Text style={styles.fieldLabel}>Name</Text>
            <View style={styles.inputBox}>
              <Ionicons name="person-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor={COLORS.textMuted}
                value={name}
                onChangeText={setName}
                maxLength={40}
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
              />
            </View>

            <Text style={styles.fieldLabel}>SLSU Email</Text>
            <View style={styles.inputBox}>
              <Ionicons name="mail-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                ref={emailRef}
                style={styles.input}
                placeholder={`yourname@${SCHOOL_DOMAIN}`}
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
              {isSchoolEmail(email) && <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />}
            </View>
            <View style={styles.helpRow}>
              <Ionicons name="school-outline" size={14} color={emailWrong ? COLORS.error : COLORS.textMuted} />
              <Text style={[styles.helpText, emailWrong && { color: COLORS.error }]}>
                Use your institutional email (@{SCHOOL_DOMAIN}). Personal emails aren't accepted.
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Password</Text>
            <View style={styles.inputBox}>
              <Ionicons name="lock-closed-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                ref={passwordRef}
                style={[styles.input, { flex: 1 }]}
                placeholder="8+ characters, letters and numbers"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                returnKeyType="done"
                onSubmitEditing={handleSignup}
              />
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={showPassword ? "Hide password" : "Show password"} onPress={() => setShowPassword(!showPassword)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Must be ticked before signing up (clear consent, not small print). */}
            <TouchableOpacity
              style={[styles.agreeBox, agreed && styles.agreeBoxOn]}
              activeOpacity={0.8}
              onPress={() => setAgreed((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed }}
              accessibilityLabel="I agree to the Terms and Conditions and Privacy Policy"
            >
              <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={24} color={agreed ? COLORS.primary : COLORS.textMuted} />
              <Text style={styles.agreeText}>
                I have read and agree to the{' '}
                <Text style={styles.termsLink} onPress={() => navigation.navigate('Terms')}>Terms and Conditions</Text>
                {' '}and{' '}
                <Text style={styles.termsLink} onPress={() => navigation.navigate('Privacy')}>Privacy Policy</Text>.
              </Text>
            </TouchableOpacity>

            <GradientButton title="Sign Up" icon="person-add-outline" onPress={handleSignup} loading={loading} style={{ marginTop: 18, opacity: agreed ? 1 : 0.55 }} />


            <View style={styles.loginRow}>
              <Text style={styles.loginText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}>Login</Text>
              </TouchableOpacity>
            </View>

          </View>

        </KeyboardScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  backBtn: { width: 44, height: 44, justifyContent: 'center', marginTop: 4, marginLeft: -6 },
  container: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 32 },
  logoSection: { paddingTop: 12, paddingBottom: 4 },
  title: { fontSize: 26, fontFamily: FONTS.heading, color: COLORS.textPrimary, letterSpacing: -0.5 },
  tagline: { fontSize: 14.5, color: COLORS.textSecondary, marginTop: 6 },
  form: { flex: 1 },
  fieldLabel: { fontSize: 13.5, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 8, marginTop: 16 },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.md, paddingHorizontal: 14, height: 52 },
  inputIcon: { marginRight: 10 },
  helpRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 8 },
  helpText: { flex: 1, fontSize: 12.5, lineHeight: 17, color: COLORS.textMuted },
  input: { flex: 1, fontSize: 15, color: COLORS.textPrimary, paddingVertical: 0 },
  agreeBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22, padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surfaceAlt },
  agreeBoxOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryPale },
  agreeText: { flex: 1, fontSize: 14, color: COLORS.textPrimary, lineHeight: 20 },
  termsLink: { fontSize: 14, color: COLORS.primary, fontWeight: '700', lineHeight: 20, textDecorationLine: 'underline' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  loginText: { fontSize: 14, color: COLORS.textSecondary },
  loginLink: { fontSize: 14, color: COLORS.primary, fontWeight: '700' },
});
