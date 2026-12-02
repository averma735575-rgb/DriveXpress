import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { API } from '../../../services/api';
import './ClientAuth.css';

export function saveSession(token, user, remember) {
  localStorage.removeItem('token'); localStorage.removeItem('user');
  sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem('token', token); storage.setItem('user', JSON.stringify(user));
}

export default function ClientLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true); const [visible, setVisible] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  let user = null; try { user = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'); } catch { /* Ignore corrupt session data. */ }
  if (user) return <Navigate to={user.isAdmin ? '/admin/dashboard' : '/account/profile'} replace />;
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, rememberMe: remember }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to sign in.');
      saveSession(data.token, data.user, remember);
      navigate(data.user.isAdmin ? '/admin/dashboard' : '/account/profile', { replace: true });
    } catch (submitError) { setError(submitError.message || 'Unable to reach DriveXpress.'); }
    finally { setBusy(false); }
  };
  return <main className="client-auth-page"><section className="client-auth-card">
    <Link className="client-auth-brand" to="/"><img src="/drivexpress-speed-logo.png" alt="DriveXpress"/></Link>
    <span className="client-auth-kicker">Welcome back</span><h1>Sign in to DriveXpress</h1><p className="client-auth-subtitle">Manage your rides, bookings and profile.</p>
    <form onSubmit={submit}>
      <label>Email address<input autoComplete="username" type="email" value={email} onChange={(event)=>setEmail(event.target.value)} required/></label>
      <label>Password<span className="client-password-field"><input autoComplete="current-password" type={visible?'text':'password'} value={password} onChange={(event)=>setPassword(event.target.value)} required/><button type="button" onClick={()=>setVisible(!visible)}>{visible?'Hide':'Show'}</button></span></label>
      <div className="client-auth-options"><label className="client-check"><input type="checkbox" checked={remember} onChange={(event)=>setRemember(event.target.checked)}/>Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>
      <Link className="client-auth-minor-link" to="/forgot-email">Forgot email?</Link>
      {error&&<p className="client-auth-error" role="alert">{error}</p>}
      <button className="client-auth-submit" disabled={busy}>{busy?'Signing in…':'Login'}</button>
    </form>
    <p className="client-auth-switch">New to DriveXpress? <Link to="/register">Create account</Link></p>
    <Link className="client-auth-back" to="/">← Back to Home</Link>
  </section></main>;
}
