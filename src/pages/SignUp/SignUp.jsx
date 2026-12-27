import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/Layout/AuthLayout";
import { registerLocalAccount, rememberSession } from "../../utils/auth";
import { loginSuccess } from "../../redux/slices/authSlice";

export default function SignUp() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    password: "",
    confirm: "",
  });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const change = (event) =>
    setForm((old) => ({ ...old, [event.target.name]: event.target.value }));
  async function submit(event) {
    event.preventDefault();
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const profile = await registerLocalAccount(form);
      rememberSession(profile);
      dispatch(loginSuccess(profile));
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create account.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <AuthLayout>
      <div>
        <h2>Create a local account</h2>
        <p className="ws-muted">
          Use a test password, not a password from another account.
        </p>
      </div>
      {error && (
        <p role="alert" className="ws-error">
          {error}
        </p>
      )}
      <form className="ws-form" onSubmit={submit}>
        <label>
          Full name
          <input
            name="name"
            required
            minLength={2}
            autoComplete="name"
            value={form.name}
            onChange={change}
          />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={change}
          />
        </label>
        <label>
          Company
          <input
            name="company"
            required
            autoComplete="organization"
            value={form.company}
            onChange={change}
          />
        </label>
        <label>
          Test password
          <input
            name="password"
            type={show ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={change}
          />
        </label>
        <label>
          Confirm password
          <input
            name="confirm"
            type={show ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={form.confirm}
            onChange={change}
          />
        </label>
        <label className="ws-check">
          <input
            type="checkbox"
            checked={show}
            onChange={(event) => setShow(event.target.checked)}
          />
          Show passwords
        </label>
        <button className="ws-button" disabled={loading} type="submit">
          {loading ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="ws-muted">
        Already registered? <Link to="/login">Sign in</Link>.
      </p>
    </AuthLayout>
  );
}
