import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { API } from '../../../services/api';
import './AdminLogin.css';

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  let currentUser = null;
  try { currentUser = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'); } catch { /* Ignore a malformed browser session. */ }
  if (currentUser?.isAdmin && (localStorage.getItem('token') || sessionStorage.getItem('token'))) return <Navigate to="/admin/dashboard" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, twoFactorCode, rememberMe }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result.twoFactorRequired) setNeedsTwoFactor(true);
        const message = result.message === 'Galat Email ya Password!'
          ? 'Email or password is incorrect. Clear any saved browser password and enter the current admin password.'
          : result.message || 'Unable to sign in.';
        throw new Error(message);
      }
      if (!result.user?.isAdmin) throw new Error('This account does not have administrator access.');
      const storage = rememberMe ? localStorage : sessionStorage;
      const otherStorage = rememberMe ? sessionStorage : localStorage;
      otherStorage.removeItem('token'); otherStorage.removeItem('user');
      storage.setItem('token', result.token);
      storage.setItem('user', JSON.stringify(result.user));
      navigate('/admin/dashboard', { replace: true });
    } catch (loginError) {
      setPassword('');
      setError(loginError.message || 'Unable to reach the server. Please try again.');
    } finally { setSubmitting(false); }
  };

  return <main className="admin-login-page">
    <section className="admin-login-card">
      <Link className="admin-login-brand" to="/" aria-label="DriveXpress home"><img src="/drivexpress-speed-logo.png" alt="DriveXpress"/><span>ADMIN PORTAL</span></Link>
      <div className="admin-login-heading"><span>Secure access</span><h1>Admin sign in</h1><p>Use your authorized administrator account to continue.</p></div>
      <form onSubmit={submit}>
        <label>Email address<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" required /></label>
        <label>Password<input name="adminPassword" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your current admin password" required /></label>
        <div className="admin-login-options"><label className="admin-login-check"><input type="checkbox" checked={showPassword} onChange={(event)=>setShowPassword(event.target.checked)}/>Show password</label><label className="admin-login-check"><input type="checkbox" checked={rememberMe} onChange={(event)=>setRememberMe(event.target.checked)}/>Remember me</label></div>
        {needsTwoFactor && <label>Authenticator code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" value={twoFactorCode} onChange={(event)=>setTwoFactorCode(event.target.value)} placeholder="6-digit code" required /></label>}
        {error && <p className="admin-login-error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in to dashboard'}</button>
      </form>
      <nav className="admin-login-recovery"><Link to="/forgot-email">Forgot email?</Link><Link to="/forgot-password">Forgot password?</Link></nav>
      <Link className="admin-login-back" to="/login">Customer login</Link>
      <Link className="admin-login-back" to="/">Return to DriveXpress</Link>
    </section>
  </main>;
}

export default AdminLogin;
