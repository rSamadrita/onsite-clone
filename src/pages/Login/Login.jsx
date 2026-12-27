import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { authenticateLocal, rememberSession } from "../../utils/auth";
import { loginSuccess } from "../../redux/slices/authSlice";
import AuthLayout from "../../components/Layout/AuthLayout";

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function login(loginEmail, loginPassword) {
    setLoading(true);
    setError("");
    try {
      const profile = await authenticateLocal(loginEmail, loginPassword);
      rememberSession(profile, remember);
      dispatch(loginSuccess(profile));
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <AuthLayout>
      <div>
        <h2>Open your demo workspace</h2>
        <p className="ws-muted">Use the demo button to explore immediately, or sign in to a local test account.</p>
      </div>
      {error && (
        <p className="ws-error" role="alert">
          {error}
        </p>
      )}
      <button
        className="ws-button"
        disabled={loading}
        onClick={() => login("admin@onsite.com", "admin123")}
      >
        Open demo workspace
      </button>
      <form
        className="ws-form"
        onSubmit={(event) => {
          event.preventDefault();
          login(email, password);
        }}
      >
        <label>
          Email address
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <label className="ws-check">
          <input
            type="checkbox"
            checked={show}
            onChange={(event) => setShow(event.target.checked)}
          />
          Show password
        </label>
        <label className="ws-check">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          Remember this device
        </label>
        <button className="ws-button ws-button--secondary" disabled={loading} type="submit">
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="ws-muted">
        New here? <Link to="/signup">Create a local account</Link>.
      </p>
      <p className="ws-muted">
        Password recovery is not available for local accounts.
      </p>
    </AuthLayout>
  );
}
