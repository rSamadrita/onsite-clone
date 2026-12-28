import { useState } from "react";
import { useDispatch } from "react-redux";
import { loginSuccess } from "../../redux/slices/authSlice";
import { sessionChanged } from "../../redux/store";
import GoogleButton from "../../components/Layout/GoogleButton";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../../components/Layout/AuthLayout";
import { api, useFirebase } from "../../utils/api";
export default function SignUp() {
  const dispatch=useDispatch(), navigate=useNavigate();
  const [method,setMethod]=useState("email");
  const [form, setForm] = useState({ name: "", email: "", username: "", company: "", password: "" });
  const [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [sent, setSent] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/auth/register", { method: "POST", body: {...form, method} });
      setSent(true);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }
  async function google() {
    setLoading(true);setError("");
    try { const result=await api("/auth/google",{method:"POST",body:{remember:false}});dispatch(loginSuccess(result));sessionChanged();navigate("/",{replace:true}); }
    catch (e) {setError(e.message);} finally {setLoading(false);}
  }
  return (
    <AuthLayout>
      <div>
        <h2>Create an account</h2>
        <p className="ws-muted">
          {useFirebase ? "Create an account with email, a username, or Google." : "Verify your email, then choose a password to access your workspace on any device."}
        </p>
      </div>
      {error && (
        <p role="alert" className="ws-error">
          {error}
        </p>
      )}
      {sent ? (
        <p className="ws-notice" role="status">{method==="username" ? "Your username account is created. Sign in with your username and password." : "Check your email for a verification link. If you already registered, use resend verification or sign in."}</p>
      ) : (
        <form className="ws-form" onSubmit={submit}>
          {useFirebase && <><GoogleButton onClick={google} disabled={loading}/><div className="cv-auth-divider">or register with</div><div className="cv-auth-method" role="group" aria-label="Registration method">{["email","username"].map(m=><button key={m} type="button" className="ws-button ws-button--secondary" aria-pressed={method===m} disabled={loading} onClick={()=>{setMethod(m);setError("");}}>{m==="email"?"Email":"Username"}</button>)}</div></>}
          {[
            ["name", "Full name", "text", "name"],
            ...(method==="username" ? [["username","Username","text","username"]] : [["email", "Email", "email", "email"]]),
            ["company", "Company", "text", "organization"],
          ].map(([key, label, type, autocomplete]) => (
            <label key={key}>
              {label}
              <input
                required
                minLength={key==="username"?3:2}
                maxLength={key === "email" ? 254 : key==="username" ? 30 : 120}
                pattern={key==="username"?"[A-Za-z0-9][A-Za-z0-9_]{2,29}":undefined}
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
          {method==="username" && <p className="ws-notice">Your username works on every device. Keep your password safe: without email there is no password reset link. Email-based team invitations require a verified email account.</p>}
          <button className="ws-button" disabled={loading}>
            {loading ? "Please wait…" : method==="username"?"Create account":"Send verification email"}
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
