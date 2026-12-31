// Transpile the actual client modules for a Node integration test, without
// modifying CRA's module setup. Auth/Firestore are real local emulators.
process.env.REACT_APP_FIREBASE_EMULATOR='true';
const { transformFileSync } = require('@babel/core');
const Module = require('node:module');
const path = require('node:path');
const original = Module._extensions['.js'];
const src = path.resolve('src') + path.sep;
Module._extensions['.js'] = (module, filename) => {
  if (!filename.startsWith(src)) return original(module,filename);
  const {code}=transformFileSync(filename,{babelrc:false,configFile:false,presets:[['@babel/preset-env',{targets:{node:'current'}}]]});
  return module._compile(code,filename);
};
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { firebaseApi } = require('../src/firebase/api');
const { app, auth, db } = require('../src/firebase/client');
const { initializeApp, deleteApp } = require('firebase/app');
const { signInWithEmailAndPassword, getAuth, connectAuthEmulator, applyActionCode, signOut } = require('firebase/auth');
const { getFirestore, connectFirestoreEmulator, getDocFromServer, doc, terminate, onSnapshot } = require('firebase/firestore');
const password='Integration-test-only-123!';
const owner='owner@example.test';
const viewer='viewer@example.test';
async function verifyEmail(email) {
  const response=await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-onsite/oobCodes');
  const {oobCodes}=await response.json();
  const code=oobCodes.find(x=>x.email===email && x.requestType==='VERIFY_EMAIL');
  assert.ok(code,'Firebase Auth generated verification email');
  await applyActionCode(auth,code.oobCode);
}
async function register(email,name){
  await firebaseApi('/auth/register',{method:'POST',body:{email,name,company:'Test company',password}});
  await assert.rejects(()=>firebaseApi('/auth/login',{method:'POST',body:{email,password}}),/Verify your email/);
  await verifyEmail(email);
}
const login=email=>firebaseApi('/auth/login',{method:'POST',body:{email,password,remember:true}});
const logout=()=>firebaseApi('/auth/logout',{method:'POST'});
test('verified registration, two independently signed-in devices, shared data, stale-write conflict, roles, remote logout', {timeout:120000}, async()=>{
  const secondApp=initializeApp({apiKey:'demo-key',projectId:'demo-onsite',authDomain:'demo-onsite.firebaseapp.com'},'second');
  const secondAuth=getAuth(secondApp);connectAuthEmulator(secondAuth,'http://127.0.0.1:9099',{disableWarnings:true});
  const secondDb=getFirestore(secondApp);connectFirestoreEmulator(secondDb,'127.0.0.1',8080);
  try {
    await register(owner,'Owner');
    const first=await login(owner);
    assert.equal(first.workspace.role,'Admin');
    await signInWithEmailAndPassword(secondAuth,owner,password);
    assert.equal(secondAuth.currentUser.uid,auth.currentUser.uid);
    const wid=first.workspace.id;
    const watch= new Promise((resolve,reject)=>{
      let unsubscribe;
      unsubscribe=onSnapshot(doc(secondDb,'teams',wid),s=>{if(s.data()?.version===1){unsubscribe();resolve();}},reject);
    });
    const next=await firebaseApi('/workspaces/'+wid+'/action',{method:'POST',body:{version:0,personalVersion:0,action:{type:'projects/addProject',payload:{name:'Cloud project',address:'Test site',startDate:'2026-12-27',endDate:'',value:123}}}});
    assert.equal(next.workspace.version,1); await watch;
    const project=next.data.projects.projects[0];
    const shared=await getDocFromServer(doc(secondDb,'teams',wid,'records','project_'+project.id+'_'+project.id));
    assert.equal(shared.data().data.name,'Cloud project');
    await assert.rejects(()=>firebaseApi('/workspaces/'+wid+'/action',{method:'POST',body:{version:0,personalVersion:0,action:{type:'projects/addProject',payload:{name:'Stale',address:'Test',startDate:'2026-12-27',endDate:'',value:0}}}}),/changed on another device/);
    let state=next;
    const pid=project.id;
    const write=async action=>state=await firebaseApi('/workspaces/'+wid+'/action',{method:'POST',body:{version:state.workspace.version,personalVersion:state.personalVersion,action}});
    // Same payload shape the actual Party tab submits, with no createdAt.
    const partyInput={projectId:pid,name:'Vendor',type:'Material Supplier',phone:'9876543210',email:'',address:''};
    const watchPartyRevision=version=>new Promise((resolve,reject)=>{
      const unsubscribe=onSnapshot(doc(secondDb,'teams',wid),s=>{if(s.data()?.version>=version){unsubscribe();resolve();}},reject);
    });
    const createdPartyRevision=watchPartyRevision(state.workspace.version+1);
    await write({type:'parties/addParty',payload:partyInput});
    await createdPartyRevision;
    const party=state.data.parties.parties[0];
    const partyRef=doc(secondDb,'teams',wid,'records','party_'+pid+'_'+party.id);
    assert.deepEqual((await getDocFromServer(partyRef)).data().data,{...partyInput,id:party.id});
    const editedPartyRevision=watchPartyRevision(state.workspace.version+1);
    await write({type:'parties/updateParty',payload:{...partyInput,id:party.id,name:'Updated vendor'}});
    await editedPartyRevision;
    assert.equal((await getDocFromServer(partyRef)).data().data.name,'Updated vendor');
    await write({type:'parties/addParty',payload:{...partyInput,name:'Temporary vendor'}});
    const extra=state.data.parties.parties.find(p=>p.name==='Temporary vendor');
    const deletionRevision=watchPartyRevision(state.workspace.version+1);
    await write({type:'parties/deleteParty',payload:extra.id});
    await deletionRevision;
    assert.equal((await getDocFromServer(doc(secondDb,'teams',wid,'records','party_'+pid+'_'+extra.id))).exists(),false);
    await write({type:'tasks/addTask',payload:{projectId:pid,title:'Task',member:'',dueDate:'',status:'ongoing',notes:''}});
    await write({type:'transactions/addTransaction',payload:{projectId:pid,type:'Payment In',date:'2026-12-27',amount:50,note:'',partyId:state.data.parties.parties[0].id}});
    await write({type:'attendance/addStaff',payload:{projectId:pid,name:'Staff',role:'Worker',category:'Site Staff'}});
    await write({type:'attendance/markAttendance',payload:{projectId:pid,date:'2026-12-27',staffId:state.data.attendance.byProject[pid].staff[0].id,status:'present'}});
    await write({type:'materials/addMaterial',payload:{projectId:pid,name:'Cement',unit:'Bag',inStock:5}});
    await write({type:'materials/recordMovement',payload:{projectId:pid,materialId:state.data.materials.byProject[pid][0].id,type:'Used',quantity:1,date:'2026-12-27',note:''}});
    await write({type:'workspace/saveRecord',payload:{projectId:pid,group:'site',record:{title:'Work summary',date:'2026-12-27',notes:'Progress',workers:'1',weather:''}}});
    await write({type:'workspace/saveRecord',payload:{projectId:pid,group:'mom',record:{title:'Meeting',date:'2026-12-27',attendees:'Team',notes:'Progress',status:'Open'}}});
    await write({type:'workspace/saveRecord',payload:{projectId:pid,group:'design',record:{title:'Plan',date:'2026-12-27',reference:'Ref',revision:'1',status:'Draft',url:'',notes:''}}});
    await write({type:'workspace/saveRecord',payload:{projectId:pid,group:'documents',record:{title:'Permit',date:'2026-12-27',category:'Permit',reference:'Ref',url:'',notes:''}}});
    // The procurement reviewer consumes these exact synchronized, role-validated registers.
    const approveOperation=async (group,fields)=>{
      await write({type:'workspace/saveRecord',payload:{projectId:pid,group,record:{...fields,status:'Draft'}}});
      let row=state.data.workspace.byProject[pid][group].find(item=>item.title===fields.title);
      await write({type:'workspace/saveRecord',payload:{projectId:pid,group,record:{...row,status:'Submitted'}}});
      row=state.data.workspace.byProject[pid][group].find(item=>item.id===row.id);
      await write({type:'workspace/saveRecord',payload:{projectId:pid,group,record:{...row,status:'Approved'}}});
      return state.data.workspace.byProject[pid][group].find(item=>item.id===row.id);
    };
    const materialRequest=await approveOperation('request',{title:'Demo tile request',date:'2026-12-27',notes:'',material:'Tile',unit:'box',quantity:100,needed:'2027-01-10'});
    const supplierQuote=await approveOperation('quote',{title:'Demo tile quote',date:'2026-12-27',notes:'',requestId:materialRequest.id,supplier:'Demo supplier',quantity:100,rate:20,validUntil:'2027-01-05'});
    const orderRevision=watchPartyRevision(state.workspace.version+3);
    const order=await approveOperation('order',{title:'Demo tile order',date:'2026-12-27',notes:'',quoteId:supplierQuote.id,quantity:40,rate:20,needed:'2027-01-09'});
    await orderRevision;
    for(const [group,row] of [['request',materialRequest],['quote',supplierQuote],['order',order]]){
      const synced=await getDocFromServer(doc(secondDb,'teams',wid,'records',group+'_'+pid+'_'+row.id));
      assert.equal(synced.data().data.status,'Approved');
      assert.equal(synced.data().data.quantity,row.quantity);
    }
    await write({type:'workspace/saveCard',payload:{name:'Owner',company:'Test',email:owner,phone:'',title:'',website:''}});
    await write({type:'workspace/addFeedback',payload:{category:'Feature request',text:'Test'}});
    assert.equal(state.data.materials.byProject[pid][0].inStock,4);
    assert.equal(state.data.workspace.card.name,'Owner');
    assert.equal(state.data.workspace.feedback.length,1);
    assert.equal(state.data.workspace.byProject[pid].mom[0].title,'Meeting');
    const created=await firebaseApi('/workspaces/'+wid+'/invite',{method:'POST',body:{email:viewer,role:'Viewer'}});
    const token=decodeURIComponent(created.link.split('#token=')[1]);
    await logout();await register(viewer,'Viewer');await login(viewer);
    const joined=await firebaseApi('/workspaces/join',{method:'POST',body:{token}});
    assert.equal(joined.workspace.role,'Viewer');assert.equal(joined.data.projects.projects.length,1);assert.equal(joined.data.parties.parties[0].name,'Updated vendor');assert.equal(joined.data.workspace.card,null);assert.equal(joined.data.workspace.feedback.length,0);
    await assert.rejects(()=>firebaseApi('/workspaces/'+wid+'/action',{method:'POST',body:{version:joined.workspace.version,personalVersion:0,action:{type:'projects/deleteProject',payload:project.id}}}),/permission/);
    assert.equal(joined.data.workspace.byProject[pid].quote[0].id,supplierQuote.id);
    await assert.rejects(()=>firebaseApi('/workspaces/'+wid+'/action',{method:'POST',body:{version:joined.workspace.version,personalVersion:0,action:{type:'workspace/saveRecord',payload:{projectId:pid,group:'quote',record:{...supplierQuote,status:'Draft',rate:1}}}}}),/cannot edit|permission/i);

    await logout();await login(owner);await firebaseApi('/auth/logout-all',{method:'POST'});
    await assert.rejects(()=>getDocFromServer(doc(secondDb,'teams',wid)),/permission|denied/i);
    // Username sign-up is password-backed but deliberately not email-verified.
    const username="builder_test";
    await firebaseApi('/auth/register',{method:'POST',body:{method:'username',username,name:'Builder',company:'No email',password}});
    const named=await firebaseApi('/auth/login',{method:'POST',body:{identifier:username,password}});
    assert.equal(named.user.username,username);
    assert.equal(named.user.email,'');
    assert.equal(auth.currentUser.emailVerified,false);
    assert.equal(named.workspace.role,'Admin');
    await signOut(secondAuth);
    await signInWithEmailAndPassword(secondAuth,username+'@onsite-7b00d.invalid',password);
    assert.equal(secondAuth.currentUser.uid,auth.currentUser.uid);
    const newState=await firebaseApi('/workspaces/'+named.workspace.id+'/action',{method:'POST',body:{version:0,personalVersion:0,action:{type:'projects/addProject',payload:{name:'Username project',address:'Site',startDate:'2026-12-27',endDate:'',value:1}}}});
    const item=newState.data.projects.projects[0];
    assert.equal((await getDocFromServer(doc(secondDb,'teams',named.workspace.id,'records','project_'+item.id+'_'+item.id))).data().data.name,'Username project');
    await assert.rejects(()=>getDocFromServer(doc(secondDb,'teams',wid)),/permission|denied/i);
    await assert.rejects(()=>firebaseApi('/workspaces/join',{method:'POST',body:{token}}),/verified email/);
    await logout();
    const loginAgain=await firebaseApi('/auth/login',{method:'POST',body:{email:username.toUpperCase(),password}});
    assert.equal(loginAgain.data.projects.projects[0].name,'Username project');

  } finally {
    await signOut(secondAuth);await terminate(secondDb);await deleteApp(secondApp);
    await signOut(auth);await terminate(db);await deleteApp(app);
  }
});
