import {
  browserLocalPersistence, browserSessionPersistence, inMemoryPersistence,
  createUserWithEmailAndPassword, EmailAuthProvider, onAuthStateChanged,
  reauthenticateWithCredential, sendEmailVerification, sendPasswordResetEmail,
  setPersistence, signInWithEmailAndPassword, signOut, updatePassword, updateProfile,
  GoogleAuthProvider, signInWithPopup,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from './client';
import { usernameEmail, loginAddress, realEmail, isUsernameAccount, hasVerifiedEmail, permittedAccount, hasPassword } from './identity';

const continueUrl = 'https://rsamadrita.github.io/onsite-clone/';
const sessionPersistence = typeof window === "undefined" ? inMemoryPersistence : browserSessionPersistence;
const localPersistence = typeof window === "undefined" ? inMemoryPersistence : browserLocalPersistence;
const profileRef = (uid) => doc(db, 'users', uid);

const validatePassword = password => {
  if (typeof password !== "string" || password.length < 12 || password.length > 128) throw new Error("Use a password of 12–128 characters.");
};
export async function registerAccount({ name, email, username, method, company="", password }) {
  validatePassword(password);
  if (!name?.trim() || name.trim().length > 120 || company.trim().length > 120) throw new Error("Enter a valid name and company.");
  const byUsername = method === "username";
  const address = byUsername ? usernameEmail(username) : realEmail(email);
  await setPersistence(auth, sessionPersistence);
  const { user } = await createUserWithEmailAndPassword(auth, address, password);
  try {
    await updateProfile(user, { displayName: name.trim() });
    await setDoc(profileRef(user.uid), {
      uid: user.uid, name: name.trim(), company: company.trim(),
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    if (!byUsername) await sendEmailVerification(user, { url: continueUrl });
  } finally {
    await signOut(auth);
  }
  return { method: byUsername ? "username" : "email" };
}

export async function loginAccount({ email, identifier, password, remember }) {
  await setPersistence(auth, remember ? localPersistence : sessionPersistence);
  const { user } = await signInWithEmailAndPassword(auth, loginAddress(identifier ?? email), password);
  try {
    await user.reload();
    if (!permittedAccount(user)) {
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
export async function loginGoogle({ remember=false } = {}) {
  await setPersistence(auth, remember ? localPersistence : sessionPersistence);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({prompt:"select_account"});
  const {user} = await signInWithPopup(auth, provider);
  if (!hasVerifiedEmail(user)) {
    await signOut(auth);
    throw new Error("Google must provide a verified email address.");
  }
  await user.getIdToken(true);
  return user;
}
function profile(user,data) {
  const username = isUsernameAccount(user) ? user.email.split("@")[0] : null;
  return {id:user.uid,email:username ? "" : user.email,name:data.name,company:data.company,
    username,authMethod:username ? "username" : hasPassword(user) ? "email" : "google",passwordAvailable:hasPassword(user)};
}
export async function loadProfile(user) {
  if (!permittedAccount(user)) throw new Error('Sign-in required.');
  const snapshot = await getDoc(profileRef(user.uid));
  if (!snapshot.exists()) {
    const data = {uid:user.uid,name:(user.displayName || (isUsernameAccount(user) ? user.email.split("@")[0] : "New user")).slice(0,120),company:""};
    await setDoc(profileRef(user.uid), {...data,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
    return profile(user,data);
  }
  return profile(user,snapshot.data());
}

export const observeAccount = (callback) => onAuthStateChanged(auth, callback);
export const logoutAccount = () => signOut(auth);
export const resetAccountPassword = (email) => sendPasswordResetEmail(auth, realEmail(email), { url: continueUrl });
export async function resendAccountVerification(email, password) {
  await setPersistence(auth, sessionPersistence);
  const { user } = await signInWithEmailAndPassword(auth, realEmail(email), password);
  try {
    if (!user.emailVerified) await sendEmailVerification(user, { url: continueUrl });
  } finally { await signOut(auth); }
}
export async function changeAccountPassword(currentPassword, newPassword, revokeSessions) {
  const user = auth.currentUser;
  if (!permittedAccount(user) || !hasPassword(user)) throw new Error('Password sign-in required.');
  validatePassword(newPassword);
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
  await updatePassword(user, newPassword);
  if (revokeSessions) await revokeSessions();
  await signOut(auth);
}
