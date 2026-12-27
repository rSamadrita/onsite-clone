import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { refreshSession, store } from "./redux/store";

import { useFirebase } from "./utils/api";

function App() {
  useEffect(() => {
    refreshSession();
    if (useFirebase) {
      let sub, unsub, stopped=false;
      import("./firebase/api").then(({subscribeFirebase})=>{
        if(stopped)return;
        sub=subscribeFirebase(()=>refreshSession(),()=>store.getState().connection.workspace?.id);
        unsub=store.subscribe(()=>sub.rebind());
      });
      const check=()=>refreshSession();
      window.addEventListener("online",check);
      window.addEventListener("focus",check);
      const timer=setInterval(check,5*60*1000);
      return ()=>{stopped=true;sub?.stop();unsub?.();clearInterval(timer);window.removeEventListener("online",check);window.removeEventListener("focus",check);};
    }
    let lastActivity = 0;
    const active = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastActivity > 60000
      ) {
        lastActivity = Date.now();
        refreshSession({ activity: true });
      }
    };
    const check = () => refreshSession();
    const onStorage = (event) => {
      if (event.key === "workspace-session-changed") check();
    };
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pointerdown", active);
    window.addEventListener("keydown", active);
    document.addEventListener("visibilitychange", check);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") check();
    }, 30000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pointerdown", active);
      window.removeEventListener("keydown", active);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return (
    <BrowserRouter basename={process.env.PUBLIC_URL || "/"}>
      <AppRoutes />
    </BrowserRouter>
  );
}
export default App;
