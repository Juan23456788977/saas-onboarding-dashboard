import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import { ShieldCheck, Loader2 } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AppContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error || 'Correo o contraseña incorrectos');
    }
  };

  return (
    <div className="app-layout" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-color)' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: 400, textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <div style={{ width: 64, height: 64, background: 'linear-gradient(135deg, #06b6d4 0%, #8b5cf6 100%)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 4px 20px rgba(6, 182, 212, 0.4)' }}>
            <ShieldCheck size={32} />
          </div>
        </div>
        <h2 style={{ marginBottom: 8, color: 'var(--text-primary)' }}>Akdemia Admin</h2>
        <p className="text-secondary" style={{ marginBottom: 32 }}>Ingresa tu correo y contraseña para continuar.</p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <input
            type="email"
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: '14px 20px', borderRadius: 12, border: '1px solid var(--panel-border)', background: 'var(--input-bg)', color: 'var(--text-primary)', fontSize: 16, outline: 'none', width: '100%', fontFamily: 'var(--font-family)' }}
            required
            disabled={loading}
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: '14px 20px', borderRadius: 12, border: '1px solid var(--panel-border)', background: 'var(--input-bg)', color: 'var(--text-primary)', fontSize: 16, outline: 'none', width: '100%', fontFamily: 'var(--font-family)' }}
            required
            disabled={loading}
          />
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', color: '#ef4444', fontSize: 14 }}>
              {error}
            </div>
          )}
          <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px', gap: 8, display: 'flex', alignItems: 'center' }} disabled={loading}>
            {loading ? <><Loader2 size={18} className="animate-spin"/> Verificando...</> : 'Ingresar al Dashboard'}
          </button>
        </form>

        <p style={{ marginTop: 24, fontSize: 12, color: 'var(--text-secondary)' }}>
          🔒 Autenticación segura con Firebase Auth
        </p>
      </div>
    </div>
  );
};

export default Login;
