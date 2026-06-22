import React, { useContext } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { CheckCircle2, Circle, LayoutTemplate, ShieldCheck, MonitorPlay } from 'lucide-react';
import { AppContext } from '../context/AppContext';

const ClientView = () => {
  const { id } = useParams();
  const { tenants } = useContext(AppContext);
  
  const activeTenant = tenants.find(t => t.id === Number(id));

  if (!activeTenant) return <Navigate to="/" />;

  return (
    <div style={{ padding: 40, maxWidth: 1200, margin: '0 auto' }}>
      <header className="flex justify-between items-center mb-8">
        <h2 style={{ color: '#fff', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 32, height: 32, background: '#3b82f6', borderRadius: 8 }}></div>
          Akdemia Portal de Implementación
        </h2>
        <div className="glass-panel" style={{ padding: '8px 16px', borderRadius: 20 }}>
          <span className="text-secondary text-sm">Colegio:</span> <strong style={{ color: '#fff' }}>{activeTenant.name}</strong>
        </div>
      </header>

      <div className="dashboard-grid" style={{ padding: 0 }}>
        {/* Progreso Global Hero */}
        <div className="col-span-12 glass-panel flex items-center justify-between" style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(31, 41, 55, 0.4) 100%)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
          <div>
            <h3 style={{ fontSize: '1.8rem', marginBottom: 8 }}>Progreso de Onboarding</h3>
            <p className="text-secondary">Tu institución se encuentra al {activeTenant.overallProgress}% de completar el abordaje técnico y pedagógico.</p>
          </div>
          <div style={{ width: 300 }}>
             <div className="flex justify-between text-sm mb-2"><span>Avance</span><span style={{color:'#3b82f6', fontWeight:'bold'}}>{activeTenant.overallProgress}%</span></div>
             <div style={{ width: '100%', height: 12, background: 'rgba(255,255,255,0.1)', borderRadius: 6, overflow: 'hidden' }}>
               <div style={{ width: `${activeTenant.overallProgress}%`, height: '100%', background: '#3b82f6', transition: 'width 0.5s ease' }}></div>
             </div>
          </div>
        </div>

        {/* Módulos de Configuración */}
        <div className="col-span-4 flex flex-col gap-4">
          <h3 className="mb-2">Estatus de Módulos</h3>
          
          <div className="glass-panel flex items-center gap-4" style={{ padding: 20 }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: activeTenant.modules.mallaCurricular ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)', color: activeTenant.modules.mallaCurricular ? '#10b981' : '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <LayoutTemplate size={20} />
            </div>
            <div>
              <h4 style={{ margin: 0 }}>Malla Curricular</h4>
              <span className="text-sm" style={{ color: activeTenant.modules.mallaCurricular ? '#10b981' : '#9ca3af' }}>{activeTenant.modules.mallaCurricular ? 'Configurado' : 'Pendiente'}</span>
            </div>
          </div>

          <div className="glass-panel flex items-center gap-4" style={{ padding: 20 }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: activeTenant.modules.competencias ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)', color: activeTenant.modules.competencias ? '#10b981' : '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <h4 style={{ margin: 0 }}>Competencias</h4>
              <span className="text-sm" style={{ color: activeTenant.modules.competencias ? '#10b981' : '#9ca3af' }}>{activeTenant.modules.competencias ? 'Configurado' : 'Pendiente'}</span>
            </div>
          </div>

          <div className="glass-panel flex items-center gap-4" style={{ padding: 20 }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: activeTenant.modules.induccionTecnica ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)', color: activeTenant.modules.induccionTecnica ? '#10b981' : '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MonitorPlay size={20} />
            </div>
            <div>
              <h4 style={{ margin: 0 }}>Inducción Técnica</h4>
              <span className="text-sm" style={{ color: activeTenant.modules.induccionTecnica ? '#10b981' : '#9ca3af' }}>{activeTenant.modules.induccionTecnica ? 'Completado' : 'Pendiente'}</span>
            </div>
          </div>
        </div>

        {/* Stepper de 11 Pasos */}
        <div className="col-span-8 glass-panel">
          <h3 className="mb-6">Línea de Vida (Hoja de Ruta)</h3>
          <div className="flex flex-col gap-4">
            {activeTenant.steps.map((step, idx) => (
              <div key={step.id} className="flex items-start gap-4">
                <div className="flex flex-col items-center">
                  <div style={{ 
                    width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: step.status === 'completed' ? '#10b981' : (step.status === 'in_progress' ? '#3b82f6' : 'rgba(255,255,255,0.1)'),
                    color: step.status === 'pending' ? '#9ca3af' : '#fff'
                  }}>
                    {step.status === 'completed' ? <CheckCircle2 size={16}/> : <span style={{ fontSize: 12, fontWeight: 'bold' }}>{step.id}</span>}
                  </div>
                  {idx < activeTenant.steps.length - 1 && (
                    <div style={{ width: 2, height: 30, background: step.status === 'completed' ? '#10b981' : 'rgba(255,255,255,0.1)', marginTop: 4 }}></div>
                  )}
                </div>
                <div style={{ marginTop: 2 }}>
                  <h4 style={{ margin: 0, color: step.status === 'pending' ? '#9ca3af' : '#fff' }}>{step.title}</h4>
                  <span className="text-sm text-secondary">
                    {step.status === 'completed' ? `Completado el ${new Date(step.completedAt).toLocaleDateString()}` : (step.status === 'in_progress' ? 'En proceso' : 'Por hacer')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default ClientView;
