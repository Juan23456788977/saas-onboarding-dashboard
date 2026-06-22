import React, { useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import ClientPortal from './pages/ClientPortal';
import CeoDashboard from './pages/CeoDashboard';
import CollegeManager from './pages/CollegeManager';
import CollegeDetail from './pages/CollegeDetail';
import CollegeCommunications from './pages/CollegeCommunications';
import { AppContext } from './context/AppContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, authLoading } = useContext(AppContext);

  // While Firebase resolves auth state, show a loader
  if (authLoading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--bg-color)', flexDirection: 'column', gap: 16
      }}>
        <div style={{
          width: 48, height: 48,
          background: 'linear-gradient(135deg, #06b6d4 0%, #8b5cf6 100%)',
          borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Verificando sesión...</div>
        <div style={{
          width: 200, height: 3, background: 'rgba(255,255,255,0.05)',
          borderRadius: 99, overflow: 'hidden'
        }}>
          <div style={{
            height: '100%', width: '40%',
            background: 'linear-gradient(90deg, #06b6d4, #8b5cf6)',
            borderRadius: 99,
            animation: 'slideProgress 1.2s ease-in-out infinite'
          }}/>
        </div>
        <style>{`@keyframes slideProgress { 0%{transform:translateX(-100%)} 100%{transform:translateX(600%)} }`}</style>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {/* Portal del colegio: público con token en URL */}
      <Route path="/colegio/:id" element={<ClientPortal />} />
      <Route
        path="/ceo"
        element={<ProtectedRoute><CeoDashboard /></ProtectedRoute>}
      />
      <Route
        path="/colegios"
        element={<ProtectedRoute><CollegeManager /></ProtectedRoute>}
      />
      <Route
        path="/colegios/:id"
        element={<ProtectedRoute><CollegeDetail /></ProtectedRoute>}
      />
      <Route
        path="/colegios/:id/comunicaciones"
        element={<ProtectedRoute><CollegeCommunications /></ProtectedRoute>}
      />
      <Route
        path="/"
        element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>}
      />
    </Routes>
  );
}

export default App;
