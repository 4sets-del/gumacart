import { initializeApp } from 'firebase/app';
import { Platform } from 'react-native';
import { initializeAuth, getReactNativePersistence, browserLocalPersistence, indexedDBLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {

  apiKey: "AIzaSyCQN3AeUqj4lEu-uw3XXX7bAKKhsbP4jh4",

  authDomain: "gumacartfinal.firebaseapp.com",

  projectId: "gumacartfinal",

  storageBucket: "gumacartfinal.firebasestorage.app",

  messagingSenderId: "266559215480",

  appId: "1:266559215480:web:da715d9c0ddf526ed75a8d"

};


const app = initializeApp(firebaseConfig);

// Stay signed in: on phones in AsyncStorage, in the web version in the
// browser's own storage.
export const auth = initializeAuth(app, {
  persistence: Platform.OS === 'web'
    ? [indexedDBLocalPersistence, browserLocalPersistence]
    : getReactNativePersistence(AsyncStorage),
});
export const db = getFirestore(app);
export const storage = getStorage(app);
// Cloud Functions are deployed to this region (see functions/index.js).
export const functions = getFunctions(app, 'asia-southeast1');
