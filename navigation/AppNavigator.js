import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, Platform, Animated } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme, useNavigation, getPathFromState } from '@react-navigation/native';
import { navigationRef } from './navigationRef';
import YearConfirmSheet from '../components/YearConfirmSheet';
import { DesktopNav, inColumn, AuthFrame, ChatInMessages } from './DesktopShell';
import { IS_DESKTOP, COLUMN_WIDTH } from '../utils/layout';
import { createStackNavigator, TransitionPresets, CardStyleInterpolators } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tick } from '../utils/haptics';
import * as Linking from 'expo-linking';
import { SHARE_LINK_BASE } from '../constants/listings';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';

import { useAuth } from '../context/AuthContext';
import { GRADIENTS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

// ── Built screens ──
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SettingsScreen from '../screens/SettingsScreen';
import TermsScreen from '../screens/TermsScreen';
import AboutScreen from '../screens/AboutScreen';
import MessagesScreen from '../screens/MessagesScreen';
import CreateListingScreen from '../screens/CreateListingScreen';
import ChatScreen from '../screens/ChatScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import VerificationScreen from '../screens/VerificationScreen';
import AdminPanelScreen from '../screens/AdminPanelScreen';
import SellerProfileScreen from '../screens/SellerProfileScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SearchScreen from '../screens/SearchScreen';
import EmailVerificationScreen from '../screens/EmailVerificationScreen';
import BannedScreen from '../screens/BannedScreen';
import SplashScreen from '../screens/SplashScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import CategoriesScreen from '../screens/CategoriesScreen';
import MyListingsScreen from '../screens/MyListingsScreen';
import SavedScreen from '../screens/SavedScreen';
import PrivacyScreen from '../screens/PrivacyScreen';
import PostTypeSheet from '../components/PostTypeSheet';
import { tabBarRef } from '../utils/tourTargets';
import { usePresenceHeartbeat } from '../utils/presence';
import SchoolEmailRequiredScreen from '../screens/SchoolEmailRequiredScreen';
import { addNotificationResponseListener } from '../utils/notifications';
import { auth, db } from '../firebaseConfig';

const Stack = createStackNavigator();

// Shared links open the listing directly, e.g.
// https://gumacartfinal.web.app/listing/abc123 or gumacart://listing/abc123
// (in Expo Go the link uses Expo's own exp:// prefix instead).
const LINKING = {
  prefixes: [Linking.createURL('/'), 'gumacart://', SHARE_LINK_BASE],
  config: {
    screens: {
      // On the web, /listing/<id> is the share page (listingPage function), so
      // the web app shows listings at /item/<id> instead.
      ProductDetail: Platform.OS === 'web' ? 'item/:id' : 'listing/:id',
    },
  },
  // Web address bar: listings are opened with the whole listing as a
  // parameter; show just its id (/item/<id>) so the address can be reloaded
  // and shared.
  getPathFromState(state, options) {
    const slim = (s) => s && {
      ...s,
      routes: s.routes.map((r) => ({
        ...r,
        params: r.name === 'ProductDetail' && r.params?.product ? { id: r.params.product.id } : r.params,
        state: slim(r.state),
      })),
    };
    return getPathFromState(slim(state), options);
  },
};

// Keep the previous screen rendered underneath the current one. Otherwise
// Android hides it to save memory and, on going back, shows the empty window
// for a frame before it reappears (a brief white flash).
// Screen transitions: the new screen slides in from the right while the one
// behind slides a little left and dims (iPhone/Messenger feel), and you can
// swipe from the left edge to go back. On computers (web) a quick fade, which
// suits a wide screen better. The screen behind always keeps its background,
// so there's never a black flash.
const SLIDE = IS_DESKTOP
  ? { cardStyleInterpolator: CardStyleInterpolators.forFadeFromCenter, gestureEnabled: false, animation: 'default' }
  : { ...TransitionPresets.SlideFromRightIOS, gestureEnabled: true, gestureResponseDistance: 60, animation: 'default' };
// (animation: 'default' also turns transitions on in browsers, where React
// Navigation leaves them off unless asked.)
// Forms (Create Listing, Search) come up from the bottom like a sheet.
const FROM_BOTTOM = IS_DESKTOP ? SLIDE : { ...TransitionPresets.ModalSlideFromBottomIOS, gestureEnabled: false, animation: 'default' };

const STACK_OPTIONS = {
  ...SLIDE,
  headerShown: false, detachPreviousScreen: false,
  // Web: each screen scrolls inside itself, like on phones. Without this,
  // React Navigation makes the whole browser page scroll on mobile browsers,
  // which the app's layout doesn't allow, so nothing scrolled. (Its header
  // isn't shown anyway.)
  ...(Platform.OS === 'web' ? { headerMode: 'float' } : {}),
};

// Desktop (web on a computer): screens designed for phones sit in a centred
// column; Home, listings and Messages have their own wide layouts. On phones
// these are the screens themselves.
const DESKTOP = {
  ProductDetail: inColumn(ProductDetailScreen, 1100),
  Categories: inColumn(CategoriesScreen, 900),
  Profile: inColumn(ProfileScreen, 760),
  Chat: IS_DESKTOP ? ChatInMessages : ChatScreen,
  SellerProfile: inColumn(SellerProfileScreen, 760),
  Notifications: inColumn(NotificationsScreen, COLUMN_WIDTH),
  Settings: inColumn(SettingsScreen, COLUMN_WIDTH),
  MyListings: inColumn(MyListingsScreen, 760),
  Saved: inColumn(SavedScreen, 760),
  About: inColumn(AboutScreen, 760),
  Terms: inColumn(TermsScreen, 760),
  Privacy: inColumn(PrivacyScreen, 760),
  AdminPanel: inColumn(AdminPanelScreen, 900),
  CreateListing: inColumn(CreateListingScreen, 720),
  Search: inColumn(SearchScreen, 900),
  Verification: inColumn(VerificationScreen, COLUMN_WIDTH),
};

const makeTabStyles = (COLORS) => ({
  iconWrap: { width: 46, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  iconWrapActive: { backgroundColor: COLORS.primaryPale },
  sellBtn: {
    width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: -22,
    borderWidth: 4, borderColor: COLORS.surface, elevation: 6,
    shadowColor: '#F97316', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
});
const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home:       ['home', 'home-outline'],
  Categories: ['grid', 'grid-outline'],
  Post:       ['add-circle', 'add-circle-outline'],
  Messages:   ['chatbubble-ellipses', 'chatbubble-ellipses-outline'],
  Profile:    ['person', 'person-outline'],
};

// "Post" isn't a real tab: it opens a sheet to pick the kind of listing (sell,
// looking for, barter, donate), then the CreateListing form on top of the tabs.
function PostPlaceholder() {
  return null;
}

function useUnreadConversationCount() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const q = query(collection(db, 'conversations'), where('participants', 'array-contains', uid));
    return onSnapshot(
      q,
      (snap) => setCount(snap.docs.filter((d) => (d.data().unreadCount?.[uid] || 0) > 0).length),
      () => {},
    );
  }, []);
  return count;
}

function MainTabs() {
  const { COLORS, styles: tabStyles } = useTheme(makeTabStyles);
  const unread = useUnreadConversationCount();
  const navigation = useNavigation();
  const [postSheet, setPostSheet] = useState(false);
  const { userProfile } = useAuth();
  // Room for icon + label, plus the phone's gesture/navigation bar.
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);
  return (
    <>
      <Tab.Navigator
        // A light tap vibration so every tab press feels instant.
        screenListeners={{ tabPress: () => { tick(); } }}
        screenOptions={({ route }) => ({
          headerShown: false,
          // Tabs that aren't visible stop re-rendering until you come back.
          freezeOnBlur: true,
          // Tabs switch instantly, like Messenger/Shopee. (An animated
          // 'shift' showed a see-through ghost of the old tab on Android,
          // because hidden tabs are frozen.) The tap still gives a tick.
          animation: 'none',
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.textMuted,
          tabBarStyle: IS_DESKTOP ? { display: 'none' } : {
            borderTopColor: COLORS.border,
            backgroundColor: COLORS.surface,
            height: 64 + bottomPad,
            paddingTop: 8,
            paddingBottom: bottomPad,
          },
          tabBarItemStyle: { height: 56 },
        // Invisible layer filling the tab bar, so the Home tour can measure it.
        tabBarBackground: () => (
          <View ref={(r) => { tabBarRef.current = r; }} collapsable={false} pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.surface }]} />
        ),
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2 },
          tabBarIcon: ({ focused, color }) => (
            route.name === 'Post' ? (
              <LinearGradient colors={GRADIENTS.sunset} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={tabStyles.sellBtn}>
                <Ionicons name="add" size={28} color="#fff" />
              </LinearGradient>
            ) : (
              <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
                <Ionicons name={TAB_ICONS[route.name][focused ? 0 : 1]} size={22} color={color} />
              </View>
            )
          ),
        })}
      >
        <Tab.Screen name="Home"       component={HomeScreen} />
        <Tab.Screen name="Categories" component={DESKTOP.Categories} />
        <Tab.Screen
          name="Post"
          component={PostPlaceholder}
          options={{ tabBarLabelStyle: { fontSize: 11, fontWeight: '700', color: '#EA580C', marginTop: 2 }, tabBarAccessibilityLabel: 'Post a listing' }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              setPostSheet(true);
            },
          }}
        />
        <Tab.Screen
          name="Messages"
          component={MessagesScreen}
          options={{
            tabBarBadge: unread > 0 ? (unread > 9 ? '9+' : unread) : undefined,
            tabBarBadgeStyle: { backgroundColor: COLORS.error, fontSize: 10 },
          }}
        />
        <Tab.Screen name="Profile"    component={DESKTOP.Profile} />
      </Tab.Navigator>
      {/* New school year: confirm (or correct) your year level once. */}
      <YearConfirmSheet />
      <PostTypeSheet
        visible={postSheet}
        profile={userProfile}
        onVerify={() => { setPostSheet(false); navigation.navigate('Verification'); }}
        onClose={() => setPostSheet(false)}
        onPick={(type) => { setPostSheet(false); navigation.navigate('CreateListing', { type }); }}
      />
    </>
  );
}

function AppStack() {
  const stack = (
    <Stack.Navigator screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="Main"          component={MainTabs} />
      <Stack.Screen name="ProductDetail" component={DESKTOP.ProductDetail} />
      <Stack.Screen name="Chat"          component={DESKTOP.Chat} />
      <Stack.Screen name="SellerProfile" component={DESKTOP.SellerProfile} />
      <Stack.Screen name="Notifications" component={DESKTOP.Notifications} />
      <Stack.Screen name="Settings"      component={DESKTOP.Settings} />
      <Stack.Screen name="MyListings"    component={DESKTOP.MyListings} />
      <Stack.Screen name="Saved"         component={DESKTOP.Saved} />
      <Stack.Screen name="About"         component={DESKTOP.About} />
      <Stack.Screen name="Terms"         component={DESKTOP.Terms} />
      <Stack.Screen name="Privacy"       component={DESKTOP.Privacy} />
      <Stack.Screen name="AdminPanel"    component={DESKTOP.AdminPanel} />
      <Stack.Screen name="CreateListing" component={DESKTOP.CreateListing} options={FROM_BOTTOM} />
      <Stack.Screen name="Search"        component={DESKTOP.Search} options={FROM_BOTTOM} />
      <Stack.Screen name="Verification"  component={DESKTOP.Verification} />
    </Stack.Navigator>
  );
  return IS_DESKTOP ? <DesktopApp>{stack}</DesktopApp> : stack;
}

// Desktop: the top navigation bar above every screen.
function DesktopApp({ children, admin = false }) {
  const unread = useUnreadConversationCount();
  return (
    <View style={{ flex: 1 }}>
      <DesktopNav unread={unread} admin={admin} />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

// Admin accounts are only for moderating: they open straight into the
// Admin Panel, can look at listings and profiles (from reports and reviews),
// and have Notifications and Settings, but no Home, posting, chats or buying.
function AdminStack() {
  const stack = (
    <Stack.Navigator screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="AdminPanel"    component={DESKTOP.AdminPanel} />
      <Stack.Screen name="ProductDetail" component={DESKTOP.ProductDetail} />
      <Stack.Screen name="SellerProfile" component={DESKTOP.SellerProfile} />
      <Stack.Screen name="Notifications" component={DESKTOP.Notifications} />
      <Stack.Screen name="Settings"      component={DESKTOP.Settings} />
      <Stack.Screen name="About"         component={DESKTOP.About} />
      <Stack.Screen name="Terms"         component={DESKTOP.Terms} />
      <Stack.Screen name="Privacy"       component={DESKTOP.Privacy} />
    </Stack.Navigator>
  );
  return IS_DESKTOP ? <DesktopApp admin>{stack}</DesktopApp> : stack;
}

function AuthStack() {
  return (
    <AuthFrame>
    <Stack.Navigator screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="Welcome"      component={WelcomeScreen} />
      <Stack.Screen name="Login"        component={LoginScreen} />
      <Stack.Screen name="Signup"       component={SignupScreen} />
      <Stack.Screen name="Verification" component={VerificationScreen} />
      <Stack.Screen name="Terms"        component={TermsScreen} />
      <Stack.Screen name="Privacy"      component={PrivacyScreen} />
    </Stack.Navigator>
    </AuthFrame>
  );
}

function EmailVerifyStack() {
  return (
    <AuthFrame>
    <Stack.Navigator screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="EmailVerification" component={EmailVerificationScreen} />
    </Stack.Navigator>
    </AuthFrame>
  );
}

function SchoolEmailStack() {
  return (
    <AuthFrame>
    <Stack.Navigator screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="SchoolEmailRequired" component={SchoolEmailRequiredScreen} />
    </Stack.Navigator>
    </AuthFrame>
  );
}

function BannedStack() {
  return (
    <AuthFrame>
    <Stack.Navigator screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="Banned" component={BannedScreen} />
    </Stack.Navigator>
    </AuthFrame>
  );
}

export default function AppNavigator() {
  const { user, userProfile, loading, emailVerified, isBanned, schoolAccess } = useAuth();
  // Keeps "Active now" fresh for others while this person has the app open.
  usePresenceHeartbeat(user && emailVerified && schoolAccess && !isBanned ? user.uid : null);
  const { COLORS, isDark } = useTheme();
  // The opening animation plays once (about 1 s), even if loading is faster.
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);

  // Background shown between and behind screens, so switching screens never
  // flashes white in dark mode.
  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: COLORS.primary,
        background: COLORS.background,
        card: COLORS.surface,
        text: COLORS.textPrimary,
        border: COLORS.border,
        notification: COLORS.error,
      },
    };
  }, [isDark, COLORS]);

  useEffect(() => {
    const unsubscribe = addNotificationResponseListener(async (data) => {
      const navRef = navigationRef.current;
      if (!navRef) return;
      const nav = data.nav || data.type;
      // Admin accounts have no student tabs; those taps open the Admin Panel.
      const goMain = (params) => (navRef.getRootState()?.routeNames?.includes('Main')
        ? navRef.navigate('Main', params) : navRef.navigate('AdminPanel'));

      if (nav === 'chat' || data.type === 'message') {
        goMain({ screen: 'Messages' });
      } else if (nav === 'self') {
        goMain({ screen: 'Profile' });
      } else if (nav === 'profile') {
        if (data.profileId) {
          navRef.navigate('SellerProfile', { sellerId: data.profileId, sellerName: data.profileName || 'User', openRating: data.rate === '1', dealId: data.dealId });
        } else {
          goMain({ screen: 'Profile' });
        }
      } else if (nav === 'admin') {
        navRef.navigate('AdminPanel', { tab: data.tab || 'insights' });
      } else if (nav === 'verification') {
        navRef.navigate('Verification');
      } else if (nav === 'listing' && data.listingId) {
        try {
          const snap = await getDoc(doc(db, 'listings', data.listingId));
          if (snap.exists()) {
            const listing = { id: snap.id, ...snap.data() };
            if (data.edit === '1' || listing.status === 'rejected') {
              navRef.navigate('CreateListing', { editListing: listing });
            } else {
              navRef.navigate('ProductDetail', { product: listing });
            }
          }
        } catch (e) {}
      }
    });
    return unsubscribe;
  }, []);

  if (loading || !introDone) {
    return <SplashScreen onDone={finishIntro} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer ref={navigationRef} theme={navTheme} linking={LINKING}>
        {!user
          ? <AuthStack />
          : !schoolAccess
            ? <SchoolEmailStack />
          : !emailVerified
            ? <EmailVerifyStack />
            : isBanned
              ? <BannedStack />
              : userProfile?.role === 'admin'
                ? <AdminStack />
                : <AppStack />}
      </NavigationContainer>
      {/* The opening animation's last frame fades away over the first screen
          (instead of a cut), then is removed. */}
      <SplashFadeOut />
    </View>
  );
}

function SplashFadeOut() {
  const [opacity] = useState(() => new Animated.Value(1));
  const [gone, setGone] = useState(false);
  useEffect(() => {
    Animated.timing(opacity, { toValue: 0, duration: 260, useNativeDriver: Platform.OS !== 'web' })
      .start(() => setGone(true));
  }, [opacity]);
  if (gone) return null;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <SplashScreen still />
    </Animated.View>
  );
}
