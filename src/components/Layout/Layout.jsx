import "./Layout.css";
import { refreshSession } from "../../redux/store";

import { useSelector, useDispatch } from "react-redux";
import { closeSidebar } from "../../redux/slices/uiSlice";
import Sidebar from "../Sidebar/Sidebar";
import Header from "../Header/Header";
import Footer from "./Footer";
import ProjectAssistant from "../ProjectAssistant/ProjectAssistant";

const Layout = ({ children }) => {
  const dispatch = useDispatch();
  const connection = useSelector((state) => state.connection);
  const sidebarOpen = useSelector((state) => state.ui.sidebarOpen);

  return (
    <div className="layout">
      <Sidebar />

      {sidebarOpen && (
        <div className="overlay" onClick={() => dispatch(closeSidebar())} />
      )}

      <div className="main-content">
        <Header />

        <main className="page">
          {connection.busy && (
            <p role="status" className="ws-notice">
              Saving to server…
            </p>
          )}
          {connection.error && (
            <div className="ws-error" role="alert">
              {connection.error}{" "}
              <button
                className="ws-button ws-button--secondary"
                onClick={async () => {
                  dispatch({
                    type: "connection/status",
                    payload: { error: "" },
                  });
                  await refreshSession({ force: true });
                }}
              >
                Refresh
              </button>
            </div>
          )}
          <fieldset className="ws-module-fields" disabled={connection.busy}>
            {children}
          </fieldset>
        </main>
        <Footer/>
        <ProjectAssistant key={connection.workspace?.id || "workspace"} />
      </div>
    </div>
  );
};

export default Layout;
