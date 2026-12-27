import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Public Firebase web configuration. Authorization is enforced by Firestore rules.
const config = {
  apiKey: 'AIzaSyCU822LV2CmEJQ1pdHNv4EWIo6au5pcDQ4',
  authDomain: 'onsite-7b00d.firebaseapp.com',
  projectId: 'onsite-7b00d',
  messagingSenderId: '923310510793',
  appId: '1:923310510793:web:3d5968dfe5f7026b713318',
};
const emulator = process.env.REACT_APP_FIREBASE_EMULATOR === 'true';
export const app = getApps().length ? getApp() : initializeApp(emulator ? {apiKey:'demo-key',projectId:'demo-onsite',authDomain:'demo-onsite.firebaseapp.com'} : config);
export const auth = getAuth(app);
export const db = getFirestore(app);

if (emulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings:true});
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
