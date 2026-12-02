import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../../../services/api';
import './ClientAuth.css';
export default function Recovery({ kind='password' }) {
  const [email,setEmail]=useState('');const [phone,setPhone]=useState('');const [otp,setOtp]=useState('');const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');const [sent,setSent]=useState(false);const [result,setResult]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const forgotEmail=kind==='email';
  const submit=async(event)=>{event.preventDefault();setBusy(true);setError('');setResult('');try{
    const path=forgotEmail?(sent?'/auth/email/recover/confirm':'/auth/email/recover'):(sent?'/auth/password/reset':'/auth/password/forgot');
    const body=forgotEmail?{phone,otp}:{email,otp,newPassword:password,confirmPassword:confirm};
    const response=await fetch(`${API}${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.message||'Recovery request could not be completed.');
    if(!sent){setSent(true);setResult(data.message);}else if(forgotEmail){setResult(`Registered email: ${data.email}`);}else{setResult(data.message);setOtp('');setPassword('');setConfirm('');}
  }catch(e){setError(e.message);}finally{setBusy(false);}};
  return <main className="client-auth-page"><section className="client-auth-card"><Link className="client-auth-brand" to="/"><img src="/drivexpress-speed-logo.png" alt="DriveXpress"/></Link><span className="client-auth-kicker">Account recovery</span><h1>{forgotEmail?'Forgot email?':'Reset password'}</h1><p className="client-auth-subtitle">{forgotEmail?'Verify your registered mobile number to recover a masked email.':'We will send a one-time reset code to your registered email.'}</p>
    <form onSubmit={submit}>{forgotEmail?<><label>Verified mobile number<input type="tel" placeholder="+919876543210" value={phone} onChange={(e)=>setPhone(e.target.value)} required/></label>{sent&&<label>Verification code<input inputMode="numeric" pattern="[0-9]{6}" value={otp} onChange={(e)=>setOtp(e.target.value)} required/></label>}</>:<><label>Registered email<input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} required/></label>{sent&&<><label>Reset code<input inputMode="numeric" pattern="[0-9]{6}" value={otp} onChange={(e)=>setOtp(e.target.value)} required/></label><label>New password<input type="password" minLength="10" value={password} onChange={(e)=>setPassword(e.target.value)} required/></label><label>Confirm new password<input type="password" value={confirm} onChange={(e)=>setConfirm(e.target.value)} required/></label></>}</>}
      {result&&<p className="client-auth-success" role="status">{result}</p>}{error&&<p className="client-auth-error" role="alert">{error}</p>}<button className="client-auth-submit" disabled={busy}>{busy?'Please wait…':sent?(forgotEmail?'Verify and show email':'Reset password'):(forgotEmail?'Send mobile code':'Send reset code')}</button>
    </form>{forgotEmail&&<p className="client-auth-subtitle">If you no longer have access to a verified recovery number, use the <Link to="/contact">secure manual recovery process</Link>.</p>}<Link className="client-auth-back" to="/login">← Back to Login</Link></section></main>;
}
