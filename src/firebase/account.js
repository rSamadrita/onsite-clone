import {
  browserLocalPersistence, browserSessionPersistence, inMemoryPersistence,
  createUserWithEmailAndPassword, EmailAuthProvider, onAuthStateChanged,
  reauthenticateWithCredential, sendEmailVerification, sendPasswordResetEmail,
  setPersistence, signInWithEmailAndPassword, signOut, updatePassword, updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './client';

const continueUrl = 'https://rsamadrita.github.io/onsite-clone/';
const sessionPersistence = typeof window === "undefined" ? inMemoryPersistence : browserSessionPersistence;
const localPersistence = typeof window === "undefined" ? inMemoryPersistence : browserLocalPersistence;
const profileRef = (uid) => doc(db, 'users', uid);

export async function registerAccount({ name, email, company, password }) {
  await setPersistence(auth, sessionPersistence);
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  try {
    await updateProfile(user, { displayName: name.trim() });
    await setDoc(profileRef(user.uid), {
      uid: user.uid, name: name.trim(), company: company.trim(),
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    await sendEmailVerification(user, { url: continueUrl });
  } finally {
    await signOut(auth);
  }
}

export async function loginAccount({ email, password, remember }) {
  await setPersistence(auth, remember ? localPersistence : sessionPersistence);
  const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
  try {
    await user.reload();
    if (!user.emailVerified) {
      const error = new Error('Verify your email before signing in.');
      error.code = 'auth/email-not-verified';
      throw error;
    }
    await user.getIdToken(true);
    return user;
  } catch (error) {
    await signOut(auth);
    throw error;
  }
}

export async function loadProfile(user) {
  if (!user || !user.emailVerified) throw new Error('Verified sign-in required.');
  const snapshot = await getDoc(profileRef(user.uid));
  if (!snapshot.exists()) {
    // Allow a verified account to recover from interrupted registration.
    await setDoc(profileRef(user.uid), {
      uid: user.uid, name: user.displayName || 'New user', company: '',
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    return { id: user.uid, email: user.email, name: user.displayName || 'New user', company: '' };
  }
  const data = snapshot.data();
  return { id: user.uid, email: user.email, name: data.name, company: data.company };
}

export const observeAccount = (callback) => onAuthStateChanged(auth, callback);
export const logoutAccount = () => signOut(auth);
export const resetAccountPassword = (email) => sendPasswordResetEmail(auth, email.trim(), { url: continueUrl });
export async function resendAccountVerification(email, password) {
  await setPersistence(auth, sessionPersistence);
  const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
  try {
    if (!user.emailVerified) await sendEmailVerification(user, { url: continueUrl });
  } finally { await signOut(auth); }
}
export async function changeAccountPassword(currentPassword, newPassword, revokeSessions) {
  const user = auth.currentUser;
  if (!user?.email || !user.emailVerified) throw new Error('Verified sign-in required.');
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
  await updatePassword(user, newPassword);
  if (revokeSessions) await revokeSessions();
  await signOut(auth);
}
