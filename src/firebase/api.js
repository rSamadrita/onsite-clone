import { auth, db } from "./client";
import { loginAccount, registerAccount, logoutAccount, resetAccountPassword, resendAccountVerification, changeAccountPassword } from "./account";
import { context, mutate, team, invite, join, modifyTeam, revokeSessions } from "./workspace";
import { onIdTokenChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
const status = (message, code) => Object.assign(new Error(message), {status:code});
let accountOperation = false;
export async function firebaseApi(path,{method="GET",body={},actor}={}) {
  const accountAction = ["/auth/register","/auth/login","/auth/logout","/auth/logout-all","/auth/resend","/auth/change-password"].includes(path);
  if(accountAction) accountOperation=true;
  try {
    const [route,params] = path.split("?");
    if(route === "/auth/register") { await registerAccount(body); return {ok:true}; }
    if(route === "/auth/login") {
      await loginAccount(body);
      try { return await context(); } catch(e) { await logoutAccount(); throw e; }
    }
    if(route === "/auth/session") return await context(new URLSearchParams(params).get("workspace"));
    if(route === "/auth/logout") { await logoutAccount(); return {ok:true}; }
    if(route === "/auth/logout-all") { await revokeSessions(); await logoutAccount(); return {ok:true}; }
    if(route === "/auth/forgot") {
      await resetAccountPassword(body.email);
      return {message:"If an account exists, check your email for a password reset link."};
    }
    if(route === "/auth/resend") {
      await resendAccountVerification(body.email,body.password);
      return {message:"If needed, check your email for a verification link."};
    }
    if(route === "/auth/change-password") {
      await changeAccountPassword(body.currentPassword,body.password,revokeSessions);
      return {ok:true};
    }
    if(route === "/workspaces/join") return await join(body.token);
    const match=route.match(/^\/workspaces\/([A-Za-z0-9_-]+)\/(.+)$/);
    if(match) {
      const [,wid,operation]=match;
      if(actor && auth.currentUser?.uid !== actor) throw status("Account changed. Sign in again.",401);
      if(operation==="action" && method==="POST")return await mutate(wid,body);
      if(operation==="team" && method==="GET")return await team(wid);
      if(operation==="invite" && method==="POST")return await invite(wid,body);
      return await modifyTeam(wid,operation,method,body);
    }
    throw status("This action is not available on the Firebase backend.",404);
  } catch(e) {
    if(e.status===401){await logoutAccount();throw e;}
    if(e.status)throw e;
    if(e.code==="permission-denied")throw status("Access denied or workspace permissions changed. Refresh and sign in if necessary.",403);
    if(["auth/invalid-credential","auth/user-not-found","auth/wrong-password","auth/invalid-login-credentials"].includes(e.code))throw status("Email or password is incorrect.",401);
    if(e.code==="auth/email-not-verified")throw status("Verify your email before signing in.",401);
    if(e.code==="auth/too-many-requests")throw status("Too many attempts. Try again later.",429);
    if(e.code==="auth/email-already-in-use")throw status("An account already exists. Sign in or reset your password.",409);
    if(e.code==="unavailable" || e.code==="auth/network-request-failed")throw status("Unable to reach Firebase. Check your connection.",503);
    throw status(e.message||"Request failed.",400);
  } finally { if(accountAction) accountOperation=false; }
}
// Only revision and membership documents are watched; reload domain data when
// the server commits a change, rather than downloading every record on a timer.
export function subscribeFirebase(onChange,getWorkspace){
  let stops=[], currentUid=null, currentWorkspace=null;
  const clear=()=>{stops.forEach(fn=>fn());stops=[];};
  function bind(user){
    if(accountOperation)return;
    const wid=getWorkspace();
    if(currentUid===user?.uid && currentWorkspace===wid)return;
    clear();currentUid=user?.uid;currentWorkspace=wid;
    if(!user?.emailVerified)return;
    const listen=ref=>{let first=true; stops.push(onSnapshot(ref,snap=>{
      if(snap.metadata.hasPendingWrites || snap.metadata.fromCache)return;
      if(first){first=false;return;} onChange();
    },()=>onChange()));};
    listen(doc(db,"users",user.uid,"state","security"));
    listen(doc(db,"users",user.uid,"state","personal"));
    if(wid){
      listen(doc(db,"teams",wid));
      listen(doc(db,"teams",wid,"members",user.uid));
    }
  }
  const stopAuth=onIdTokenChanged(auth,user=>{bind(user);if(!accountOperation && (!user || user.emailVerified))onChange();});
  return {rebind:()=>bind(auth.currentUser),stop:()=>{clear();stopAuth();}};
}
