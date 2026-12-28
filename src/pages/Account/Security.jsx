import { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { api, useFirebase } from "../../utils/api";
import { logout } from "../../redux/slices/authSlice";
import { sessionChanged, signOut } from "../../redux/store";
export default function Security() {
  const dispatch = useDispatch(),
    user = useSelector((s) => s.auth.user);
  const [devices, setDevices] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false);
  const [currentPassword, setCurrent] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState("");
  const load = useCallback(async () => {
    try {
      setDevices(await api("/auth/devices"));
      setLoaded(true);
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    if (!useFirebase) load();
  }, [load]);
  async function change(event) {
    event.preventDefault();
    setError("");
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: { currentPassword, password },
      });
      dispatch(logout());
      sessionChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function revoke(device) {
    setBusy(true);
    setError("");
    try {
      await api("/auth/devices/" + device.id, { method: "DELETE" });
      if (device.current) {
        dispatch(logout());
        sessionChanged();
      } else await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ws-page">
      <header className="ws-heading">
        <div>
          <h1>Account security</h1>
          <p>{user.username ? "@"+user.username+" · Username account" : user.email+" · Verified email"}</p>
        </div>
      </header>
      {error && (
        <p className="ws-error" role="alert">
          {error}
        </p>
      )}
      <section className="ws-panel">
        <h2>Active devices</h2>
        {useFirebase ? <p className="ws-muted">Sign out all sessions to revoke access to workspace data on other devices. Individual device management is not available on the free Firebase service.</p> : <>
        <p className="ws-muted">
          Each device has a separate session. Sign out any device you no longer
          use.
        </p>
        {!loaded ? (
          <p>Loading sessions…</p>
        ) : !devices.length ? (
          <p>No active sessions.</p>
        ) : (
          devices.map((d) => (
            <article className="ws-record" key={d.id}>
              <strong>{d.current ? "This device" : "Other device"}</strong>
              <p className="ws-muted">{d.device}</p>
              <p>Last active: {new Date(d.lastSeen).toLocaleString()}</p>
              <button
                disabled={busy}
                className="ws-button ws-button--secondary"
                onClick={() => revoke(d)}
              >
                Sign out {d.current ? "this device" : "device"}
              </button>
            </article>
          ))
        )}
        </>}
        <button
          className="ws-button ws-button--danger"
          disabled={busy}
          onClick={() => {
            if (window.confirm("Sign out every device, including this one?"))
              signOut(true);
          }}
        >
          Sign out all devices
        </button>
      </section>
      {user.passwordAvailable===false ? <section className="ws-panel"><h2>Google account</h2><p className="ws-muted">Manage your password and recovery options in your Google account.</p></section> : <section className="ws-panel">
        <h2>Change password</h2>
        {user.username && <p className="ws-notice">Username accounts have no email password recovery. Keep a secure copy of your password.</p>}
        <p className="ws-muted">
          Changing your password signs out all devices.
        </p>
        <form className="ws-form" onSubmit={change}>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={currentPassword}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>
          <label>
            New password (at least 12 characters)
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          <button className="ws-button" disabled={busy}>
            Change password
          </button>
        </form>
      </section>}
    </div>
  );
}
