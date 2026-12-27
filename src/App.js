import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { refreshSession } from "./redux/store";

function App() {
  useEffect(() => {
    refreshSession();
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
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
export default App;
