import {
  collection, collectionGroup, doc, getDocFromServer, getDocsFromServer, query, where,
  runTransaction, serverTimestamp, Timestamp, writeBatch,
} from "firebase/firestore";
import { auth, db } from "./client";
import { permittedAccount, hasVerifiedEmail, realEmail } from "./identity";
import { loadProfile } from "./account";
import { hydrate, flatten, applyAction, changes, isPersonal } from "./records";
const fail = (message, status = 400) => Object.assign(new Error(message), {status});
const teamRef = (wid) => doc(db, "teams", wid);
const memberRef = (wid, uid) => doc(teamRef(wid), "members", uid);
const recordCol = (wid) => collection(teamRef(wid), "records");
const personalCol = (uid) => collection(db, "users", uid, "personal");
const personalVersionRef = (uid) => doc(db, "users", uid, "state", "personal");
const securityRef = (uid) => doc(db, "users", uid, "state", "security");
const allRoles = ["Admin", "Project manager", "Site supervisor", "Finance", "Viewer"];

export async function getUser() {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!permittedAccount(user)) throw fail("Sign-in required.",401);
  const token = await user.getIdTokenResult();
  const security = await getDocFromServer(securityRef(user.uid));
  if (security.exists() && Date.parse(token.authTime) < security.data().revokedAt.toMillis()) {
    throw fail("Your session has been signed out. Sign in again.",401);
  }
  return user;
}
export async function revokeSessions() {
  const user = await getUser();
  const batch = writeBatch(db);
  batch.set(securityRef(user.uid), {revokedAt: serverTimestamp()});
  await batch.commit();
}
async function ensureTeam(user, profile) {
  const ref = teamRef(user.uid);
  // Own team is deterministic; the rules allow only the UID owner to bootstrap.
  await runTransaction(db, async tx => {
    const current = await tx.get(ref);
    if (!current.exists()) {
      tx.set(ref, { ownerId:user.uid, name: (profile.company || profile.name).slice(0,120), version:0, createdAt:serverTimestamp(), updatedAt:serverTimestamp() });
      tx.set(memberRef(user.uid,user.uid), {uid:user.uid, role:"Admin", name:profile.name, inviteId:"", joinedAt:serverTimestamp()});
    }
  });
}
const values = (snapshot) => snapshot.docs.map(d => d.data());
async function getTeams(uid) {
  const membership = await getDocsFromServer(query(collectionGroup(db,"members"),where("uid","==",uid)));
  const entries = await Promise.all(membership.docs.map(async m => {
    const ref = m.ref.parent.parent;
    if (ref.parent.id !== "teams") return null;
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) return null;
    const { name, version, ownerId } = snap.data();
    return { id:ref.id,name,version,ownerId,role:m.data().role };
  }));
  return entries.filter(Boolean);
}
async function readData(wid, uid) {
  // Read revision before and after collection reads; reject stale mixed snapshots.
  for(let attempt=0;attempt<3;attempt++){
    const [w1,p1,m] = await Promise.all([getDocFromServer(teamRef(wid)),getDocFromServer(personalVersionRef(uid)),getDocFromServer(memberRef(wid,uid))]);
    if (!m.exists() || !w1.exists()) throw fail("Workspace access changed.",403);
    const [records,personal] = await Promise.all([getDocsFromServer(recordCol(wid)),getDocsFromServer(personalCol(uid))]);
    const [w2,p2,m2] = await Promise.all([getDocFromServer(teamRef(wid)),getDocFromServer(personalVersionRef(uid)),getDocFromServer(memberRef(wid,uid))]);
    if (!m2.exists()) throw fail("Workspace access changed.",403);
    if(w1.data().version===w2.data().version && (p1.data()?.version||0)===(p2.data()?.version||0) && m.data().role===m2.data().role){
      const { name, version, ownerId } = w2.data();
      return {workspace:{id:wid,name,version,ownerId,role:m2.data().role},personalVersion:p2.data()?.version||0,data:hydrate(values(records),values(personal))};
    }
  }
  throw fail("Workspace is changing. Refresh and try again.",409);
}
export async function context(chosen) {
  const user = await getUser(), profile=await loadProfile(user);
  await ensureTeam(user,profile);
  const workspaces=await getTeams(user.uid);
  const selected=workspaces.find(w=>w.id===chosen)||workspaces.find(w=>w.id===user.uid);
  if (!selected) throw fail("No available workspace.",403);
  return {user:profile,workspaces,...await readData(selected.id,user.uid)};
}
export async function mutate(wid, {version,personalVersion,action}) {
  const user=await getUser(), current=await readData(wid,user.uid), personal=isPersonal(action);
  const rev=personal?personalVersion:version;
  if(rev !== (personal?current.personalVersion:current.workspace.version)) throw fail("Data changed on another device. Refresh and retry.",409);
  const next=applyAction(current.data,action,current.workspace.role);
  const delta=changes(flatten(current.data,personal),flatten(next,personal));
  if (!delta.length) throw fail("Nothing changed.",400);
  if (delta.length>90) throw fail("Too many linked records to change in one operation.",413);
  const versionRef=personal?personalVersionRef(user.uid):teamRef(wid);
  const target=personal?personalCol(user.uid):recordCol(wid);
  await runTransaction(db,async tx=>{
    const snap=await tx.get(versionRef);
    if((snap.data()?.version||0)!==rev) throw fail("Data changed on another device. Refresh and retry.",409);
    for (const change of delta) {
      const ref=doc(target,change.id);
      if(change.value) tx.set(ref,change.value); else tx.delete(ref);
    }
    if(personal) tx.set(versionRef,{version:rev+1,updatedAt:serverTimestamp()});
    else tx.update(versionRef,{version:rev+1,updatedAt:serverTimestamp()});
  });
  return readData(wid,user.uid);
}
export async function team(wid) {
  const user=await getUser();
  const [meta,members,m] = await Promise.all([getDocFromServer(teamRef(wid)),getDocsFromServer(collection(teamRef(wid),"members")),getDocFromServer(memberRef(wid,user.uid))]);
  const invites=m.data()?.role==="Admin"? (await getDocsFromServer(collection(teamRef(wid),"invites"))).docs.map(d=>({id:d.id,...d.data(),expiresAt:d.data().expiresAt.toMillis()})).filter(x=>x.expiresAt>Date.now()):[];
  return {ownerId:meta.data().ownerId,members:members.docs.map(d=>({id:d.id,...d.data()})),invites};
}
export async function invite(wid,{email,role}){
  await getUser();
  if(!allRoles.includes(role))throw fail("Invalid role.");
  const ref=doc(collection(teamRef(wid),"invites"));
  await writeBatch(db).set(ref,{email:realEmail(email).toLowerCase(),role,expiresAt:Timestamp.fromMillis(Date.now()+71*60*60*1000),createdAt:serverTimestamp()}).commit();
  return {link:"https://rsamadrita.github.io/onsite-clone/join#token="+encodeURIComponent(wid+"."+ref.id)};
}
export async function join(token){
  const user=await getUser();
  if (!hasVerifiedEmail(user)) throw fail("Join with the verified email address that received the invitation.",403);
  const profile=await loadProfile(user);
  const [wid,id,...extra]=String(token||"").split(".");
  if(!wid || !id || extra.length || !/^[A-Za-z0-9_-]+$/.test(wid) || !/^[A-Za-z0-9_-]+$/.test(id))throw fail("Invalid invitation.");
  const ref=doc(teamRef(wid),"invites",id);
  await runTransaction(db,async tx=>{
    const i=await tx.get(ref);
    if(!i.exists())throw fail("Invalid or expired invitation.");
    tx.set(memberRef(wid,user.uid),{uid:user.uid,name:profile.name,role:i.data().role,inviteId:id,joinedAt:serverTimestamp()});
    tx.delete(ref);
  });
  return context(wid);
}
export async function modifyTeam(wid,path,method,body){
  await getUser();
  if(path.startsWith("invite/") && method==="DELETE")return writeBatch(db).delete(doc(teamRef(wid),"invites",path.split("/")[1])).commit();
  if(path.startsWith("members/")){
    const ref=memberRef(wid,path.split("/")[1]);
    if(method==="DELETE")return writeBatch(db).delete(ref).commit();
    if(method==="PATCH" && allRoles.includes(body.role))return writeBatch(db).update(ref,{role:body.role}).commit();
  }
  throw fail("Unknown operation.",404);
}
