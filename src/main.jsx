import { StrictMode, Component } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import './index.css'
import App from './App.jsx'

// --- Limpiar localStorage si está corrompido ---
try {
  const keys = ['akdemia_tenants_v4', 'akdemia_logs_v4', 'akdemia_settings_v4'];
  keys.forEach(k => {
    const val = localStorage.getItem(k);
    if (val) JSON.parse(val); // fuerza error si está corrupto
  });
} catch(e) {
  console.warn('localStorage corrupto detectado, limpiando...', e);
  localStorage.clear();
}

// --- ErrorBoundary global ---
class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight:'100vh', background:'#0d1826', display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
          <div style={{ background:'#1a2332', border:'1px solid #ef4444', borderRadius:'12px', padding:'2rem', maxWidth:'600px', width:'100%' }}>
            <h1 style={{ color:'#ef4444', fontSize:'1.25rem', fontWeight:'bold', marginBottom:'0.5rem' }}>⚠️ Error de Aplicación</h1>
            <p style={{ color:'#9ca3af', fontSize:'0.875rem', marginBottom:'1rem' }}>Se detectó un error. Copiá este mensaje y envialo al desarrollador:</p>
            <pre style={{ background:'#0d1826', color:'#f87171', padding:'1rem', borderRadius:'8px', fontSize:'0.75rem', overflow:'auto', whiteSpace:'pre-wrap' }}>
              {this.state.error?.toString()}{'\n'}{this.state.error?.stack}
            </pre>
            <button 
              onClick={() => { localStorage.clear(); window.location.reload(); }}
              style={{ marginTop:'1rem', background:'#48b3e8', color:'white', border:'none', borderRadius:'8px', padding:'0.75rem 1.5rem', cursor:'pointer', fontWeight:'bold' }}
            >
              🔄 Limpiar caché y recargar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <App />
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
