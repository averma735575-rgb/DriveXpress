import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API } from '../../../services/api';
import './ClientAuth.css';

export default function ClientRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', password: '', confirmPassword: '', termsAccepted: false });
  const [visible, setVisible] = useState(false); const [status, setStatus] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm((current)=>({...current,[key]:value}));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setStatus('');
    if(form.password!==form.confirmPassword){setError('Passwords do not match.');setBusy(false);return;}
    try {
      const response=await fetch(`${API}/auth/register`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
      const data=await response.json().catch(()=>({})); if(!response.ok) throw new Error(data.message||'Unable to create account.');
      navigate('/login',{replace:true,state:{message:'Account created. Sign in to continue.'}});
    }catch(error){setError(error.message);}finally{setBusy(false);}
  };
  const strength = form.password.length < 10 ? 'Weak' : /(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(form.password) ? 'Strong' : 'Fair';
  return <main className="client-auth-page"><section className="client-auth-card client-register-card">
    <Link className="client-auth-brand" to="/"><img src="/drivexpress-speed-logo.png" alt="DriveXpress"/></Link>
    <span className="client-auth-kicker">Get started</span><h1>Create your account</h1><p className="client-auth-subtitle">Create a customer account to manage your DriveXpress trips.</p>
    <form onSubmit={submit}>
      <label>Full name<input autoComplete="name" value={form.name} onChange={(e)=>set('name',e.target.value)} required maxLength="100"/></label>
      <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={(e)=>set('email',e.target.value)} required/></label>
      <label>Mobile number (include country code)<input type="tel" autoComplete="tel" placeholder="+919876543210" value={form.phone} onChange={(e)=>set('phone',e.target.value)} required/></label>
      <label>City<input autoComplete="address-level2" value={form.city} onChange={(e)=>set('city',e.target.value)} required maxLength="100"/></label>
      <label>Password<span className="client-password-field"><input type={visible?'text':'password'} autoComplete="new-password" value={form.password} onChange={(e)=>set('password',e.target.value)} minLength="10" required/><button type="button" onClick={()=>setVisible(!visible)}>{visible?'Hide':'Show'}</button></span><small className="password-strength">Strength: {strength}. Use at least 10 characters.</small></label>
      <label>Confirm password<input type={visible?'text':'password'} autoComplete="new-password" value={form.confirmPassword} onChange={(e)=>set('confirmPassword',e.target.value)} required/></label>
      <label className="client-check"><input type="checkbox" checked={form.termsAccepted} onChange={(e)=>set('termsAccepted',e.target.checked)} required/>I accept the Terms & Conditions and Privacy Policy.</label>
      {status&&<p className="client-auth-success" role="status">{status}</p>}{error&&<p className="client-auth-error" role="alert">{error}</p>}
      <button className="client-auth-submit" disabled={busy}>{busy?'Creating account…':'Create Account'}</button>
    </form>
    <p className="client-auth-switch">Already have an account? <Link to="/login">Login</Link></p><Link className="client-auth-back" to="/">← Back to Home</Link>
  </section></main>;
}
