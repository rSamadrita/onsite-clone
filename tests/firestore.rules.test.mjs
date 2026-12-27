import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-onsite', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
beforeEach(async () => { await env.clearFirestore(); });
after(async () => { await env?.cleanup(); });
const db = (uid, verified = true) => env.authenticatedContext(uid, { email_verified: verified }).firestore();
const ref = (database, uid = 'alice') => doc(database, 'users', uid);
const valid = (uid = 'alice') => ({uid, name: 'Alice', company: 'Builders', createdAt: serverTimestamp(), updatedAt: serverTimestamp()});

test('owner may create before verification; cannot read until verified', async () => {
  await assertSucceeds(setDoc(ref(db('alice', false)), valid()));
  await assertFails(getDoc(ref(db('alice', false))));
  await assertSucceeds(getDoc(ref(db('alice'))));
});
test('anonymous and other users cannot read, list, write, or delete profiles', async () => {
  await assertSucceeds(setDoc(ref(db('alice')), valid()));
  const anonymous = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(ref(anonymous)));
  await assertFails(getDocs(collection(anonymous, 'users')));
  await assertFails(getDoc(ref(db('bob'))));
  await assertFails(getDocs(collection(db('bob'), 'users')));
  await assertFails(setDoc(ref(db('bob')), valid()));
  await assertFails(updateDoc(ref(db('bob')), {name: 'Bob', updatedAt: serverTimestamp()}));
  await assertFails(deleteDoc(ref(db('bob'))));
});
test('reject forged uid, privilege fields and malformed creates', async () => {
  const alice = db('alice');
  await assertFails(setDoc(ref(alice), valid('bob')));
  await assertFails(setDoc(ref(alice), {...valid(), role: 'Admin'}));
  await assertFails(setDoc(ref(alice), {...valid(), name: 7}));
  await assertFails(setDoc(ref(alice), {...valid(), name: 'x'.repeat(121)}));
  await assertFails(setDoc(ref(alice), {uid: 'alice', name: 'Alice', createdAt: serverTimestamp(), updatedAt: serverTimestamp()}));
});
test('validated updates keep uid and timestamps immutable and prevent escalation', async () => {
  const alice = db('alice');
  await assertSucceeds(setDoc(ref(alice), valid()));
  await assertSucceeds(updateDoc(ref(alice), {company: 'New company', updatedAt: serverTimestamp()}));
  for (const patch of [{role: 'Admin'}, {uid: 'bob'}, {name: false}, {name: 'x'.repeat(121)}, {createdAt: new Date(0)}]) {
    await assertFails(updateDoc(ref(alice), {...patch, updatedAt: serverTimestamp()}));
  }
  await assertFails(updateDoc(ref(db('alice', false)), {name: 'A', updatedAt: serverTimestamp()}));
  await assertFails(deleteDoc(ref(alice)));
});
test('deny all unspecified paths including nested, roles and workspaces', async () => {
  const alice = db('alice');
  for (const path of ['workspaces/w1', 'users/alice/roles/admin', 'roles/alice']) {
    await assertFails(setDoc(doc(alice, path), {role: 'Admin'}));
    await assertFails(getDoc(doc(alice, path)));
  }
});

test('verified owner alone can create workspace and project data', async () => {
  const alice = db('alice');
  const workspace = doc(alice, 'workspaces/alice');
  const project = doc(alice, 'workspaces/alice/projects/p1');
  const value = {name:'Build',address:'Site',startDate:'2026-12-27',endDate:'',value:100,status:'active',latitude:null,longitude:null,createdAt:serverTimestamp(),updatedAt:serverTimestamp()};
  await assertFails(setDoc(project, value));
  await assertFails(setDoc(workspace, {ownerId:'bob',name:'Build',createdAt:serverTimestamp(),updatedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(workspace, {ownerId:'alice',name:'Build',createdAt:serverTimestamp(),updatedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(project, value));
  await assertSucceeds(getDocs(collection(alice,'workspaces/alice/projects')));
  await assertFails(getDocs(collection(db('bob'),'workspaces/alice/projects')));
  await assertFails(updateDoc(doc(db('bob'),'workspaces/alice/projects/p1'),{value:10,updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(project,{value:-1,updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(project,{status:'invalid',updatedAt:serverTimestamp()}));
  await assertSucceeds(updateDoc(project,{value:200,updatedAt:serverTimestamp()}));
  await assertFails(deleteDoc(project));
});
