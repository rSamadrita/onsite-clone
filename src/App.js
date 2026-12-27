import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";

function App() {
  return (
    <BrowserRouter
      basename={
        process.env.NODE_ENV === "production"
          ? new URL(
              process.env.PUBLIC_URL || "/",
              window.location.origin,
            ).pathname.replace(/\/$/, "") || "/"
          : "/"
      }
    >
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
