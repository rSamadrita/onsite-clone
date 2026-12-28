import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/Layout/AuthLayout";
import { api } from "../../utils/api";
import { loginSuccess } from "../../redux/slices/authSlice";
export default function Join() {
  const user = useSelector((s) => s.auth.user),
    dispatch = useDispatch(),
    navigate = useNavigate(),
    location = useLocation();
  const token = new URLSearchParams(location.hash.slice(1)).get("token");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function join() {
    setBusy(true);
    setError("");
    try {
      const result = await api("/workspaces/join", {
        method: "POST",
        body: { token },
      });
      dispatch(loginSuccess(result));
      navigate("/", { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout>
      <h2>Join a workspace</h2>
      {!token ? (
        <p className="ws-error">
          Open the complete invitation link from your email.
        </p>
      ) : user?.username ? (<p className="ws-notice">Email invitations require the verified email account that received the invitation. Sign out and sign in with that account.</p>) : user ? (
        <>
          <p>Accept the invitation as {user.email}.</p>
          {error && (
            <p role="alert" className="ws-error">
              {error}
            </p>
          )}
          <button className="ws-button" disabled={busy} onClick={join}>
            {busy ? "Joining…" : "Accept invitation"}
          </button>
        </>
      ) : (
        <>
          <p>
            Sign in or register with the email address that received the
            invitation, then reopen the invitation link.
          </p>
          <p>
            <Link to="/login">Sign in</Link> ·{" "}
            <Link to="/signup">Create account</Link>
          </p>
        </>
      )}
      {user && <Link to="/">Return to dashboard</Link>}
    </AuthLayout>
  );
}
