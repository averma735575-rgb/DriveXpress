import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { API } from '../../../services/api';
import './ClientAuth.css';

export function saveSession(token, user, remember) {
  localStorage.removeItem('token'); localStorage.removeItem('user');
  sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem('token', token); storage.setItem('user', JSON.stringify(user));
}

export default function ClientLogin() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState(''); const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [remember, setRemember] = useState(true); const [visible, setVisible] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const adminPortal = location.pathname.startsWith('/admin');
  let user = null; try { user = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'); } catch { /* Ignore corrupt session data. */ }
  const hasToken = localStorage.getItem('token') || sessionStorage.getItem('token');
  if (user && hasToken && (user.isAdmin || !adminPortal)) return <Navigate to={user.isAdmin ? '/admin/dashboard' : '/account/profile'} replace />;
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, twoFactorCode, rememberMe: remember }) });
      const data = await response.json().catch(() => ({}));
      if (data.twoFactorRequired) setNeedsTwoFactor(true);
      if (!response.ok) throw new Error(data.message || 'Unable to sign in.');
      if (adminPortal && !data.user?.isAdmin) throw new Error('This account does not have administrator access.');
      saveSession(data.token, data.user, remember);
      navigate(data.user.isAdmin ? '/admin/dashboard' : '/account/profile', { replace: true });
    } catch (submitError) { setError(submitError.message || 'Unable to reach DriveXpress.'); }
    finally { setBusy(false); }
  };
  return <main className="client-auth-page"><section className="client-auth-card">
    <Link className="client-auth-brand" to="/"><img src="/drivexpress-speed-logo.png" alt="DriveXpress"/></Link>
    <span className="client-auth-kicker">{adminPortal ? 'Secure access' : 'Welcome back'}</span><h1>Sign in to DriveXpress</h1><p className="client-auth-subtitle">{adminPortal ? 'Customer and administrator accounts use this sign-in. Admin credentials open the dashboard.' : 'Use your customer or administrator credentials to continue.'}</p>
    <form onSubmit={submit}>
      <label>Email address<input autoComplete="username" type="email" value={email} onChange={(event)=>setEmail(event.target.value)} required/></label>
      <label>Password<span className="client-password-field"><input autoComplete="current-password" type={visible?'text':'password'} value={password} onChange={(event)=>setPassword(event.target.value)} required/><button type="button" onClick={()=>setVisible(!visible)}>{visible?'Hide':'Show'}</button></span></label>
      <div className="client-auth-options"><label className="client-check"><input type="checkbox" checked={remember} onChange={(event)=>setRemember(event.target.checked)}/>Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>
      <Link className="client-auth-minor-link" to="/forgot-email">Forgot email?</Link>
      {needsTwoFactor && <label>Authenticator code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" value={twoFactorCode} onChange={(event)=>setTwoFactorCode(event.target.value)} placeholder="6-digit code" required/></label>}
      {error&&<p className="client-auth-error" role="alert">{error}</p>}
      <button className="client-auth-submit" disabled={busy}>{busy?'Signing in…':'Login'}</button>
    </form>
    {!adminPortal && <p className="client-auth-switch">New to DriveXpress? <Link to="/register">Create account</Link></p>}
    <Link className="client-auth-back" to="/">← Back to Home</Link>
  </section></main>;
}
