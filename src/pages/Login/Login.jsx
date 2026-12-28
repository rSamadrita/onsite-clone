import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import GoogleButton from "../../components/Layout/GoogleButton";
import { api, useFirebase } from "../../utils/api";
import { loginSuccess } from "../../redux/slices/authSlice";
import { sessionChanged } from "../../redux/store";
import AuthLayout from "../../components/Layout/AuthLayout";

export default function Login() {
  const dispatch = useDispatch(),
    navigate = useNavigate();
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false),
    [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await api("/auth/login", {
        method: "POST",
        body: { email, password, remember },
      });
      dispatch(loginSuccess(result));
      sessionChanged();
      navigate("/", { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }
  async function google() {
    setLoading(true);setError("");
    try {const result=await api("/auth/google",{method:"POST",body:{remember}});dispatch(loginSuccess(result));sessionChanged();navigate("/",{replace:true});}
    catch(e){setError(e.message);} finally{setLoading(false);}
  }
  return (
    <AuthLayout>
      <div>
        <h2>Welcome back</h2>
        <p className="ws-muted">
          Sign in to access your workspace from any device.
        </p>
      </div>
      {error && (
        <p className="ws-error" role="alert">
          {error}
        </p>
      )}
      <form className="ws-form" onSubmit={submit}>
        {useFirebase && <><GoogleButton onClick={google} disabled={loading}/><div className="cv-auth-divider">or sign in with password</div></>}
        <label>
          {useFirebase?"Email or username":"Email address"}
          <input
            type={useFirebase?"text":"email"}
            autoComplete="username"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label className="ws-check">
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => setShow(e.target.checked)}
          />
          Show password
        </label>
        <label className="ws-check">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          Remember this device
        </label>
        <button className="ws-button" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p>
        <Link to="/forgot-password">Forgot password?</Link> ·{" "}
        <Link to="/resend-verification">Resend verification</Link>
      </p>
      <p className="ws-muted">
        New here? <Link to="/signup">Create an account</Link>.
      </p>
    </AuthLayout>
  );
}
