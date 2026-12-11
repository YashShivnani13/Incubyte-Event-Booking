import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { GoogleAuthProvider, connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';

const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBHXCOAUqgHmrxoSimpOsb-uJeGHbsafWs',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'incubyte-ebp.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'incubyte-ebp',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'incubyte-ebp.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '871531501536',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:871531501536:web:4330c5fdf30e8f5c40bd85',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-C3R3PLM90M',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

let emulatorsConnected = false;

if (
  typeof window !== 'undefined' &&
  import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true' &&
  !emulatorsConnected
) {
  emulatorsConnected = true;
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined' && import.meta.env.MODE !== 'test') {
  void testConnection();
}
