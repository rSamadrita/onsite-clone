import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, serverTimestamp, writeBatch, Timestamp, collectionGroup, query, where } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-onsite', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
beforeEach(async () => { await env.clearFirestore(); });
after(async () => { await env?.cleanup(); });
const db = (uid, verified = true) => env.authenticatedContext(uid, { email_verified: verified, email: uid + '@example.com', auth_time: Math.floor(Date.now()/1000) }).firestore();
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


const teamRef = (db, owner='alice') => doc(db,'teams',owner);
const memberRef = (db, uid, owner='alice') => doc(db,'teams',owner,'members',uid);
const projectId = 'project_p1_p1';
const rec = (db,id=projectId) => doc(db,'teams','alice','records',id);
const project = {kind:'project',projectId:'p1',data:{id:'p1',name:'Site',address:'Address',startDate:'2026-12-27',endDate:'',value:100,status:'active',latitude:null,longitude:null,createdAt:'2026-12-27T00:00:00.000Z'}};
async function setupTeam(alice=db('alice')) {
  const batch=writeBatch(alice);
  batch.set(teamRef(alice),{ownerId:'alice',name:'Alice team',version:0,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
  batch.set(memberRef(alice,'alice'),{uid:'alice',name:'Alice',role:'Admin',inviteId:'',joinedAt:serverTimestamp()});
  await assertSucceeds(batch.commit());
  await writeRecord(alice,0,rec(alice),project,true);
  return alice;
}
async function writeRecord(database,version,ref,value,success) {
  const batch=writeBatch(database);
  batch.update(teamRef(database),{version:version+1,updatedAt:serverTimestamp()});
  if(value)batch.set(ref,value);else batch.delete(ref);
  await (success?assertSucceeds(batch.commit()):assertFails(batch.commit()));
}
async function inviteAndJoin(alice,uid,role) {
  const i=doc(alice,'teams','alice','invites',uid);
  await assertSucceeds(setDoc(i,{email:uid+'@example.com',role,createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+3600000)}));
  const other=db(uid);
  await assertSucceeds(getDoc(doc(other,'teams','alice','invites',uid)));
  const batch=writeBatch(other);
  batch.set(memberRef(other,uid),{uid,name:uid,role,inviteId:uid,joinedAt:serverTimestamp()});
  batch.delete(doc(other,'teams','alice','invites',uid));
  await assertSucceeds(batch.commit());
  return other;
}

test('verified owner can create team and valid project; strangers cannot read or write',async()=>{
  const alice=await setupTeam(), bob=db('bob');
  await assertSucceeds(getDocs(collection(alice,'teams/alice/records')));
  await assertFails(getDoc(rec(bob)));
  await assertFails(getDocs(collection(bob,'teams/alice/records')));
  await assertFails(setDoc(memberRef(bob,'bob'),{uid:'bob',name:'Bob',role:'Admin',inviteId:'',joinedAt:serverTimestamp()}));
  await assertFails(setDoc(rec(alice),project)); // unversioned direct write
  await writeRecord(alice,1,rec(alice),{...project,data:{...project.data,value:-1}},false);
  await writeRecord(alice,1,rec(alice),{...project,data:{...project.data,value:200}},true);
});
test('invitation bound to a verified email and cannot be replayed; viewer cannot escalate',async()=>{
  const alice=await setupTeam();
  const bob=await inviteAndJoin(alice,'bob','Viewer');
  await assertSucceeds(getDoc(rec(bob)));
  await assertSucceeds(getDocs(query(collectionGroup(bob,'members'),where('uid','==','bob'))));
  await assertFails(updateDoc(memberRef(bob,'bob'),{role:'Admin'}));
  await writeRecord(bob,1,rec(bob),{...project,data:{...project.data,value:200}},false);
  await assertFails(getDoc(doc(db('charlie'),'teams/alice/invites/bob')));
  await assertSucceeds(deleteDoc(memberRef(alice,'bob')));
  await assertFails(getDoc(rec(bob)));
  await assertFails(setDoc(memberRef(bob,'bob'),{uid:'bob',name:'Bob',role:'Viewer',inviteId:'bob',joinedAt:serverTimestamp()}));
});
test('Finance can write transactions but cannot edit project, while project manager cannot edit finances',async()=>{
  const alice=await setupTeam();
  const finance=await inviteAndJoin(alice,'finance','Finance');
  const manager=await inviteAndJoin(alice,'manager','Project manager');
  const t={kind:'transaction',projectId:'p1',data:{id:'tx1',type:'Payment In',amount:10,date:'2026-12-27',createdAt:'2026-12-27T00:00:00.000Z'}};
  const txId='transaction_p1_tx1';
  await writeRecord(finance,1,rec(finance,txId),t,true);
  await writeRecord(finance,2,rec(finance),{...project,data:{...project.data,value:200}},false);
  await writeRecord(manager,2,rec(manager,txId),{...t,data:{...t.data,amount:20}},false);
  await writeRecord(manager,2,rec(manager),{...project,data:{...project.data,value:200}},true);
  await writeRecord(manager,3,rec(manager),null,false);
});
test('verified owner revokes all earlier sessions; other user cannot revoke',async()=>{
  const alice=await setupTeam();
  const security=doc(alice,'users/alice/state/security');
  await assertFails(setDoc(doc(db('bob'),'users/alice/state/security'),{revokedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(security,{revokedAt:serverTimestamp()}));
  await assertFails(getDoc(rec(alice)));
});
test('operations: strict project links, supervisor submission, manager approval and immutable decisions',async()=>{
  const alice=await setupTeam();
  const supervisor=await inviteAndJoin(alice,'sup','Site supervisor');
  const manager=await inviteAndJoin(alice,'mgr','Project manager');
  const viewer=await inviteAndJoin(alice,'viewer','Viewer');
  const boq={kind:'boq',projectId:'p1',data:{id:'b',title:'Concrete',date:'2026-12-27',notes:'',unit:'m3',quantity:100,rate:500,cost:350,status:'Draft',createdAt:'2026-12-27T00:00:00.000Z'}};
  const bRef=rec(alice,'boq_p1_b');
  await writeRecord(viewer,1,rec(viewer,'boq_p1_b'),boq,false);
  await writeRecord(alice,1,bRef,{...boq,data:{...boq.data,status:'Approved'}},false);
  await writeRecord(alice,1,bRef,boq,true);
  await writeRecord(alice,2,bRef,{...boq,data:{...boq.data,quantity:-1}},false);
  await writeRecord(alice,2,bRef,{...boq,data:{...boq.data,status:'Submitted'}},true);
  await writeRecord(manager,3,rec(manager,'boq_p1_b'),{...boq,data:{...boq.data,status:'Approved'}},true);
  const progress={kind:'progress',projectId:'p1',data:{id:'d',title:'Day 1',date:'2026-12-27',notes:'',boqId:'b',quantity:5,location:'A',url:'',status:'Draft',createdAt:'2026-12-27T00:00:00.000Z'}};
  const pRef=rec(supervisor,'progress_p1_d');
  await writeRecord(supervisor,4,pRef,{...progress,data:{...progress.data,boqId:'wrong'}},false);
  await writeRecord(supervisor,4,pRef,progress,true);
  await writeRecord(supervisor,5,pRef,{...progress,data:{...progress.data,status:'Submitted'}},true);
  await writeRecord(supervisor,6,pRef,{...progress,data:{...progress.data,status:'Approved'}},false);
  await writeRecord(manager,6,rec(manager,'progress_p1_d'),{...progress,data:{...progress.data,quantity:50,status:'Approved'}},false);
  await writeRecord(manager,6,rec(manager,'progress_p1_d'),{...progress,data:{...progress.data,status:'Approved'}},true);
  await writeRecord(alice,7,bRef,null,false);
});
for (const username of [false,true]) test('all 16 operations registers can be created, submitted and approved in dependency order ('+(username?'username':'email')+')', async()=>{
  const {OPERATIONS}=await import('../src/utils/operations.mjs');
  const alice=await setupTeam(username ? env.authenticatedContext('alice',{email:'alice@onsite-7b00d.invalid',email_verified:false,auth_time:Math.floor(Date.now()/1000),firebase:{sign_in_provider:'password'}}).firestore() : db('alice')); let version=1;
  for(const [kind,c] of Object.entries(OPERATIONS)){
    const data={id:kind,title:kind,createdAt:'2026-12-27T00:00:00.000Z',status:'Draft'};
    for(const f of c.fields){
      data[f.name]=f.type==='number'?1:f.type==='link'?f.group:f.type==='select'?f.options[0]:f.type==='date'?'2026-12-27':f.type==='url'?'':'Example';
    }
    // Gross wage is 2 here, deductions 1.
    const record={kind,projectId:'p1',data};
    const target=rec(alice,kind+'_p1_'+kind);
    await writeRecord(alice,version++,target,record,true);
    await writeRecord(alice,version++,target,{...record,data:{...data,status:'Submitted'}},true);
    await writeRecord(alice,version++,target,{...record,data:{...data,status:'Approved'}},true);
  }
});

test('username identities can bootstrap their own workspace but never claim verified invitations',async()=>{
  const owner=await setupTeam();
  const alias=(uid,email,provider="password")=>env.authenticatedContext(uid,{email,email_verified:false,auth_time:Math.floor(Date.now()/1000),firebase:{sign_in_provider:provider}}).firestore();
  const user=alias("bob","builder@onsite-7b00d.invalid");
  await assertSucceeds(setDoc(ref(user,"bob"),valid("bob")));
  await assertSucceeds(getDoc(ref(user,"bob")));
  const batch=writeBatch(user);
  batch.set(teamRef(user,"bob"),{ownerId:"bob",name:"Builder",version:0,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
  batch.set(memberRef(user,"bob","bob"),{uid:"bob",name:"Builder",role:"Admin",inviteId:"",joinedAt:serverTimestamp()});
  await assertSucceeds(batch.commit());
  await assertFails(getDoc(rec(user)));
  await assertFails(setDoc(memberRef(user,"bob"),{uid:"bob",name:"Builder",role:"Admin",inviteId:"",joinedAt:serverTimestamp()}));
  const invitation=doc(owner,"teams","alice","invites","alias");
  await assertFails(setDoc(invitation,{email:"builder@onsite-7b00d.invalid",role:"Admin",createdAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+3600000)}));
  await env.withSecurityRulesDisabled(async context=>setDoc(doc(context.firestore(),"teams","alice","invites","alias"),{email:"builder@onsite-7b00d.invalid",role:"Viewer",createdAt:Timestamp.now(),expiresAt:Timestamp.fromMillis(Date.now()+3600000)}));
  await assertFails(getDoc(doc(user,"teams","alice","invites","alias")));
  const join=writeBatch(user);join.set(memberRef(user,"bob"),{uid:"bob",name:"Builder",role:"Viewer",inviteId:"alias",joinedAt:serverTimestamp()});join.delete(doc(user,"teams","alice","invites","alias"));
  await assertFails(join.commit());
  await assertFails(getDoc(ref(alias("bob","builder@onsite-7b00d.invalid","anonymous"),"bob")));
  await assertFails(getDoc(ref(alias("bob","builder@example.com"),"bob")));
});
