import "./Layout.css";
import { useEffect, useState } from "react";

import { useSelector, useDispatch } from "react-redux";
import { closeSidebar } from "../../redux/slices/uiSlice";
import Sidebar from "../Sidebar/Sidebar";
import Header from "../Header/Header";

const Layout = ({ children }) => {
  const dispatch = useDispatch();
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    const onError = () => setStorageError(true);
    window.addEventListener("workspace-storage-error", onError);
    return () => window.removeEventListener("workspace-storage-error", onError);
  }, []);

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
          <p className="ws-notice" role="note">
            GitHub Pages demo · Data stays in this browser. Accounts and project
            records are not synced across devices. Use fictional data only.
          </p>
          {storageError && (
            <p className="ws-error" role="alert">
              Browser storage could not save changes. Export any important
              records before leaving.
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
