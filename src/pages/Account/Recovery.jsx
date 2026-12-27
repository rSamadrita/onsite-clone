import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import AuthLayout from "../../components/Layout/AuthLayout";
import { api, useFirebase } from "../../utils/api";
import { logout } from "../../redux/slices/authSlice";
import { sessionChanged } from "../../redux/store";

export default function Recovery({ mode }) {
  const location = useLocation(),
    dispatch = useDispatch();
  const token = new URLSearchParams(location.hash.slice(1)).get("token");
  const choose = !useFirebase && (mode === "verify" || mode === "reset");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const title = {
    verify: "Verify email and set password",
    reset: "Reset password",
    forgot: "Forgot password",
    resend: "Resend verification",
  }[mode];
  async function submit(event) {
    event.preventDefault();
    setError("");
    if (choose && password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await api("/auth/" + mode, {
        method: "POST",
        body: choose ? { token, password } : { email, password },
      });
      setMessage(result.message);
      if (mode === "reset") {
        dispatch(logout());
        sessionChanged();
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout>
      <h2>{title}</h2>
      {error && (
        <p className="ws-error" role="alert">
          {error}
        </p>
      )}
      {useFirebase && (mode === "verify" || mode === "reset") ? <p>Use the Firebase link in your email to complete this action, then return to sign in.</p> : message ? (
        <p className="ws-notice" role="status">
          {message}
        </p>
      ) : choose && !token ? (
        <p className="ws-error">Open the link from your email to continue.</p>
      ) : (
        <form className="ws-form" onSubmit={submit}>
          {choose ? (
            <>
              <label>
                New password (at least 12 characters)
                <input
                  type={show ? "text" : "password"}
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <label>
                Confirm password
                <input
                  type={show ? "text" : "password"}
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </label>
              <label className="ws-check">
                <input
                  type="checkbox"
                  checked={show}
                  onChange={(e) => setShow(e.target.checked)}
                />
                Show passwords
              </label>
            </>
          ) : (
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          )}
          {useFirebase && mode === "resend" && <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>}
          <button className="ws-button" disabled={busy}>
            {busy ? "Please wait…" : choose ? "Set password" : "Send email"}
          </button>
        </form>
      )}
      <p>
        <Link to="/login">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}
