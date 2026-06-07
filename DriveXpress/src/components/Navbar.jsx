import { useState } from 'react';
import './Navbar.css';

function Navbar() {
  const [showModal, setShowModal] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault(); 
    
    const url = isLogin ? 'http://localhost:5000/api/auth/login' : 'http://localhost:5000/api/auth/register';
    const bodyData = isLogin ? { email, password } : { name, email, password };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData)
      });
      
      const data = await response.json();
      
      if (response.ok) {
        alert(data.message); 
        setShowModal(false); 
        setName(''); setEmail(''); setPassword('');
      } else {
        alert("Error: " + (data.message || data.error));
      }
    } catch  {
      alert("Could not connect to the server! Is your backend running?");
    }
  };

  return (
    <>
      <nav className="navbar">
        <div className="logo">
          <span className="icon">🚗</span>
          <span className="text">DriveXpress</span>
        </div>
        <div className="nav-buttons">
          <button className="btn login-btn" onClick={() => { setShowModal(true); setIsLogin(true); }}>Login</button>
          <button className="btn register-btn" onClick={() => { setShowModal(true); setIsLogin(false); }}>Register</button>
        </div>
      </nav>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h2>{isLogin ? 'Welcome Back!' : 'Create Account'}</h2>
            
            <form onSubmit={handleSubmit}>
              {!isLogin && (
                <input type="text" placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} required />
              )}
              <input type="email" placeholder="Your Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              
              <button type="submit" className="submit-btn">
                {isLogin ? 'Login' : 'Create Account'}
              </button>
            </form>

            <p className="toggle-text" onClick={() => setIsLogin(!isLogin)}>
             {isLogin ? "Don't have an account? Create one" : "Already have an account? Login"}
            </p>
            
            <button className="close-btn" onClick={() => setShowModal(false)}>Close ✖</button>
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;