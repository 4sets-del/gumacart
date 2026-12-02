import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Image, StyleSheet, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GRADIENTS, FONTS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import PostTypeSheet from '../components/PostTypeSheet';
import { useWishlist } from '../utils/wishlist';
import { navigationRef } from './navigationRef';
import { IS_DESKTOP, PAGE_MAX, NAV_HEIGHT } from '../utils/layout';

// Desktop layout of the web version (see utils/layout.js). Not used on
// phones.

const TABS = [
  { name: 'Home', label: 'Home', icon: 'home' },
  { name: 'Categories', label: 'Categories', icon: 'grid' },
  { name: 'Messages', label: 'Messages', icon: 'chatbubble-ellipses' },
];

// The screen on top right now, kept in sync with navigation.
function useCurrentRouteName() {
  const [name, setName] = useState(null);
  useEffect(() => {
    const update = () => setName(navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : null);
    update();
    return navigationRef.addListener('state', update);
  }, []);
  return name;
}

// Top navigation bar: logo, search, main sections, saved, notifications,
// Post and the profile. Replaces the bottom tabs on desktop.
export function DesktopNav({ unread = 0, admin = false }) {
  const { COLORS, styles } = useTheme(createStyles);
  const { user, userProfile } = useAuth();
  const current = useCurrentRouteName();
  const savedCount = useWishlist().items.length;
  const [query, setQuery] = useState('');
  const [postSheet, setPostSheet] = useState(false);
  const go = (name, params) => navigationRef.isReady() && navigationRef.navigate(name, params);
  const goTab = (screen) => go('Main', { screen });
  const search = () => go('Search', query.trim() ? { query: query.trim() } : undefined);
  const firstName = user?.displayName?.split(' ')[0] || 'Me';

  // Admin accounts: just the Admin Panel, notifications and settings.
  if (admin) {
    return (
      <LinearGradient colors={GRADIENTS.primaryDeep} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bar}>
        <View style={styles.inner}>
          <TouchableOpacity style={styles.brand} onPress={() => go('AdminPanel')} accessibilityRole="link" accessibilityLabel="Admin Panel">
            <Image source={require('../assets/icon.png')} style={styles.logo} />
            <Text style={styles.brandText}>SLSU-GumaCart · Admin</Text>
          </TouchableOpacity>
          <View style={styles.links}>
            <TouchableOpacity style={[styles.link, current === 'AdminPanel' && styles.linkOn]} onPress={() => go('AdminPanel')} accessibilityRole="link">
              <Ionicons name="key" size={18} color="#fff" />
              <Text style={styles.linkText}>Admin Panel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => go('Notifications')} accessibilityRole="link" accessibilityLabel="Notifications">
              <Ionicons name={current === 'Notifications' ? 'notifications' : 'notifications-outline'} size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.profile, current === 'Settings' && styles.linkOn]} onPress={() => go('Settings')} accessibilityRole="link" accessibilityLabel="Settings">
              <View style={[styles.avatar, styles.avatarLetter]}><Text style={styles.avatarText}>{firstName[0]?.toUpperCase()}</Text></View>
              <Text style={styles.linkText} numberOfLines={1}>{firstName}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={GRADIENTS.primaryDeep} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bar}>
      <View style={styles.inner}>
        <TouchableOpacity style={styles.brand} onPress={() => goTab('Home')} accessibilityRole="link" accessibilityLabel="GumaCart home">
          <Image source={require('../assets/icon.png')} style={styles.logo} />
          <Text style={styles.brandText}>SLSU-GumaCart</Text>
        </TouchableOpacity>

        <View style={styles.search}>
          <Ionicons name="search" size={17} color={COLORS.primary} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            placeholder="Search products, categories or sellers"
            placeholderTextColor="#7A8A80"
            returnKeyType="search"
            accessibilityLabel="Search"
          />
        </View>

        <View style={styles.links}>
          {TABS.map((t) => {
            const on = current === t.name;
            return (
              <TouchableOpacity key={t.name} style={[styles.link, on && styles.linkOn]} onPress={() => goTab(t.name)} accessibilityRole="link">
                <Ionicons name={on ? t.icon : `${t.icon}-outline`} size={18} color="#fff" />
                <Text style={styles.linkText}>{t.label}</Text>
                {t.name === 'Messages' && unread > 0 ? (
                  <View style={styles.badge}><Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text></View>
                ) : null}
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={styles.iconBtn} onPress={() => go('Saved')} accessibilityRole="link" accessibilityLabel="Saved items">
            <Ionicons name={current === 'Saved' ? 'heart' : 'heart-outline'} size={20} color="#fff" />
            {savedCount > 0 ? <View style={styles.badge}><Text style={styles.badgeText}>{savedCount > 9 ? '9+' : savedCount}</Text></View> : null}
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => go('Notifications')} accessibilityRole="link" accessibilityLabel="Notifications">
            <Ionicons name={current === 'Notifications' ? 'notifications' : 'notifications-outline'} size={20} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setPostSheet(true)} accessibilityRole="button" accessibilityLabel="Post a listing">
            <LinearGradient colors={GRADIENTS.sunset} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.postBtn}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.postText}>Post</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.profile, current === 'Profile' && styles.linkOn]} onPress={() => goTab('Profile')} accessibilityRole="link" accessibilityLabel="Your profile">
            {userProfile?.photoURL ? (
              <Image source={{ uri: userProfile.photoURL }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarLetter]}><Text style={styles.avatarText}>{firstName[0]?.toUpperCase()}</Text></View>
            )}
            <Text style={styles.linkText} numberOfLines={1}>{firstName}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <PostTypeSheet
        visible={postSheet}
        profile={userProfile}
        onVerify={() => { setPostSheet(false); go('Verification'); }}
        onClose={() => setPostSheet(false)}
        onPick={(type) => { setPostSheet(false); go('CreateListing', { type }); }}
      />
    </LinearGradient>
  );
}

// A screen designed for phones, centred in a column on desktop. On phones
// the screen is returned unchanged.
export function inColumn(Screen, width) {
  if (!IS_DESKTOP) return Screen;
  function ColumnScreen(props) {
    const { COLORS } = useTheme();
    return (
      <View style={{ flex: 1, alignItems: 'center', backgroundColor: COLORS.background }}>
        <View style={{ flex: 1, width: '100%', maxWidth: width, borderLeftWidth: 1, borderRightWidth: 1, borderColor: COLORS.border, overflow: 'hidden' }}>
          <Screen {...props} />
        </View>
      </View>
    );
  }
  ColumnScreen.displayName = `InColumn(${Screen.displayName || Screen.name || 'Screen'})`;
  return ColumnScreen;
}

// Desktop: chats open in the two-pane Messages page instead of their own
// page. Used as the "Chat" screen; it hands the chat to Messages and is gone.
export function ChatInMessages({ route, navigation }) {
  useEffect(() => {
    navigation.navigate('Main', { screen: 'Messages', params: { openChat: { ...route.params } } });
  }, [navigation, route.params]);
  return null;
}

// Sign-in screens on desktop: the campus photo and tagline on the left, the
// form (the phone screens) on the right.
export function AuthFrame({ children }) {
  const { COLORS, styles } = useTheme(createStyles);
  if (!IS_DESKTOP) return children;
  return (
    <View style={styles.authRow}>
      <ImageBackground source={require('../assets/campus-wide.jpg')} style={styles.authPhoto} resizeMode="cover">
        <LinearGradient colors={['rgba(11,58,28,0)', 'rgba(11,58,28,0.25)', 'rgba(11,58,28,0.92)']} locations={[0, 0.45, 1]} style={styles.authShade}>
          <Image source={require('../assets/icon.png')} style={styles.authLogo} />
          <Text style={styles.authTitle}>SLSU-GumaCart</Text>
          <Text style={styles.authTag}>Buy · Sell · Exchange · Donate</Text>
          <Text style={styles.authText}>The campus marketplace of Southern Luzon State University – Gumaca, for students and faculty.</Text>
        </LinearGradient>
      </ImageBackground>
      <View style={[styles.authForm, { backgroundColor: COLORS.surface }]}>{children}</View>
    </View>
  );
}

const createStyles = (COLORS) => StyleSheet.create({
  bar: { height: NAV_HEIGHT, justifyContent: 'center', paddingHorizontal: 24, zIndex: 10 },
  inner: { width: '100%', maxWidth: PAGE_MAX, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 10 },
  brandText: { fontFamily: FONTS.heading, fontSize: 19, color: '#fff' },
  search: { flex: 1, maxWidth: 420, height: 40, borderRadius: 20, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: '#1F2D24', outlineStyle: 'none', height: 40 },
  links: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 38, borderRadius: 19 },
  linkOn: { backgroundColor: 'rgba(255,255,255,0.16)' },
  linkText: { color: '#fff', fontSize: 14, fontWeight: '600', maxWidth: 110 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 2, right: 0, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: COLORS.error, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  postBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 38, paddingHorizontal: 16, borderRadius: 19, marginHorizontal: 6 },
  postText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4, paddingRight: 12, height: 38, borderRadius: 19 },
  avatar: { width: 30, height: 30, borderRadius: 15 },
  avatarLetter: { backgroundColor: '#F97316', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 14 },

  authRow: { flex: 1, flexDirection: 'row' },
  authPhoto: { flex: 1 },
  authShade: { flex: 1, justifyContent: 'flex-end', padding: 56 },
  authLogo: { width: 72, height: 72, borderRadius: 18, marginBottom: 18 },
  authTitle: { fontFamily: FONTS.heading, fontSize: 40, color: '#fff' },
  authTag: { fontSize: 17, fontWeight: '700', color: '#9BE05A', marginTop: 6 },
  authText: { fontSize: 16, color: 'rgba(255,255,255,0.88)', marginTop: 14, maxWidth: 460, lineHeight: 24 },
  authForm: { width: 480, borderLeftWidth: 1, borderLeftColor: COLORS.border, overflow: 'hidden' },
});
