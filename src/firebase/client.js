import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Public Firebase web configuration. Authorization is enforced by Firestore rules.
const config = {
  apiKey: 'AIzaSyCU822LV2CmEJQ1pdHNv4EWIo6au5pcDQ4',
  authDomain: 'onsite-7b00d.firebaseapp.com',
  projectId: 'onsite-7b00d',
  messagingSenderId: '923310510793',
  appId: '1:923310510793:web:3d5968dfe5f7026b713318',
};
export const app = getApps().length ? getApp() : initializeApp(config);
export const auth = getAuth(app);
export const db = getFirestore(app);
