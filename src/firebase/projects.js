import { collection, doc, getDoc, onSnapshot, runTransaction, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from './client';

function verifiedUser() {
  const user = auth.currentUser;
  if (!user?.emailVerified) throw new Error('Verified sign-in required.');
  return user;
}
function workspaceRef() { return doc(db, 'workspaces', verifiedUser().uid); }
function projectsRef() { return collection(workspaceRef(), 'projects'); }
function projectRef(id) { return doc(projectsRef(), id); }

export async function ensurePersonalWorkspace(name) {
  const user = verifiedUser();
  const ref = workspaceRef();
  await runTransaction(db, async (tx) => {
    const current = await tx.get(ref);
    if (!current.exists()) tx.set(ref, {
      ownerId: user.uid, name: name.trim(), createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
  });
  return (await getDoc(ref)).data();
}

export function observeProjects(onChange, onError) {
  // Listener is deliberately server-authorized; unsubscribe on logout/unmount.
  return onSnapshot(projectsRef(), (snapshot) => onChange(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }))), onError);
}
function fields(input) {
  return {
    name: input.name.trim(), address: input.address.trim(),
    startDate: input.startDate, endDate: input.endDate || '',
    value: Number(input.value), status: input.status || 'active',
    latitude: input.latitude ?? null, longitude: input.longitude ?? null,
  };
}
export async function createProject(input) {
  const ref = doc(projectsRef());
  await setDoc(ref, { ...fields(input), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}
export async function updateProject(id, input) {
  await updateDoc(projectRef(id), { ...fields(input), updatedAt: serverTimestamp() });
}
// Deletion is intentionally deferred until linked tasks/transactions can be
// removed consistently without leaving orphaned records.
