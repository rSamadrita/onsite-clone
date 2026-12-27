import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../../components/Layout/AuthLayout";
import { api, useFirebase } from "../../utils/api";
export default function SignUp() {
  const [form, setForm] = useState({ name: "", email: "", company: "", password: "" });
  const [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [sent, setSent] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/auth/register", { method: "POST", body: form });
      setSent(true);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <AuthLayout>
      <div>
        <h2>Create an account</h2>
        <p className="ws-muted">
          {useFirebase ? "Create a password and verify your email to access your workspace on any device." : "Verify your email, then choose a password to access your workspace on any device."}
        </p>
      </div>
      {error && (
        <p role="alert" className="ws-error">
          {error}
        </p>
      )}
      {sent ? (
        <p className="ws-notice" role="status">
          Check your email for a verification link. If you already registered,
          use resend verification or sign in.
        </p>
      ) : (
        <form className="ws-form" onSubmit={submit}>
          {[
            ["name", "Full name", "text", "name"],
            ["email", "Email", "email", "email"],
            ["company", "Company", "text", "organization"],
          ].map(([key, label, type, autocomplete]) => (
            <label key={key}>
              {label}
              <input
                required
                minLength={2}
                maxLength={key === "email" ? 254 : 120}
                name={key}
                type={type}
                autoComplete={autocomplete}
                value={form[key]}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, [key]: e.target.value }))
                }
              />
            </label>
          ))}
          {useFirebase && <label>Password (at least 12 characters)<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={form.password} onChange={e=>setForm(prev=>({...prev,password:e.target.value}))}/></label>}
          <button className="ws-button" disabled={loading}>
            {loading ? "Sending…" : "Send verification email"}
          </button>
        </form>
      )}
      <p>
        <Link to="/resend-verification">Resend verification</Link>
      </p>
      <p className="ws-muted">
        Already registered? <Link to="/login">Sign in</Link>.
      </p>
    </AuthLayout>
  );
}
