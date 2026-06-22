import React, { useContext, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import UploadManager from '../components/UploadManager';
import {
  ChevronLeft, CheckCircle, Clock, AlertCircle, BarChart2, FileSpreadsheet,
  Mail, Users, BookOpen, TrendingUp, Calendar, Activity, Shield, Star
} from 'lucide-react';
import {
  RadialBarChart, RadialBar, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell,
  LineChart, Line, Legend
} from 'recharts';

const STAGE_COLORS = {
  completed: '#10b981',
  in_progress: '#48b3e8',
  pending: '#374151',
  blocked: '#ef4444'
};

const CollegeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tenants, updateTenant, updateStepStatus, logs } = useContext(AppContext);
  const [activeSection, setActiveSection] = useState('overview');
  const [passwordInput, setPasswordInput] = useState('');

  const tenant = tenants.find(t => String(t.id) === String(id));
  if (!tenant) return (
    <div className="min-h-screen bg-bg-color flex items-center justify-center">
      <div className="text-center">
        <p className="text-text-primary text-xl mb-4">Colegio no encontrado</p>
        <button onClick={() => navigate('/')} className="text-accent-color hover:underline">Volver al panel</button>
      </div>
    </div>
  );

  const completed = tenant.steps.filter(s => s.status === 'completed').length;
  const inProgress = tenant.steps.filter(s => s.status === 'in_progress').length;
  const pending = tenant.steps.filter(s => s.status === 'pending').length;
  const tenantLogs = logs.filter(l => l.college === tenant.name);

  const radialData = [{ name: 'Progreso', value: tenant.overallProgress, fill: '#48b3e8' }];

  const stepBarData = tenant.steps.map(s => ({
    name: (s.title || '').split(' ').slice(0, 2).join(' '),
    estado: s.status === 'completed' ? 100 : s.status === 'in_progress' ? 50 : 0,
    color: STAGE_COLORS[s.status] || '#374151'
  }));

  const navSections = [
    { id: 'overview', label: 'Resumen', icon: <BarChart2 size={16}/> },
    { id: 'steps', label: 'Etapas', icon: <CheckCircle size={16}/> },
    { id: 'data', label: 'Data Cargada', icon: <FileSpreadsheet size={16}/> },
    { id: 'communications', label: 'Comunicaciones', icon: <Mail size={16}/> },
    { id: 'modules', label: 'Módulos', icon: <BookOpen size={16}/> },
    { id: 'gmail_meetings', label: 'Gmail + Minutas', icon: <Star size={16}/>, isExternal: true },
  ];

  const healthScore = Math.round(
    (completed / tenant.steps.length) * 60 +
    (tenant.dashDeployed ? 20 : 0) +
    (tenant.modules?.mallaCurricular ? 10 : 0) +
    (tenant.modules?.competencias ? 10 : 0)
  );

  const getHealthColor = (score) => {
    if (score >= 75) return 'text-emerald-400';
    if (score >= 50) return 'text-yellow-400';
    if (score >= 25) return 'text-orange-400';
    return 'text-red-400';
  };

  const handleAccessModeChange = (mode) => {
    updateTenant(tenant.id, { portalAccessMode: mode });
  };

  const handleSavePassword = () => {
    if (passwordInput.trim() === '') {
      alert("La contraseña no puede estar vacía");
      return;
    }
    updateTenant(tenant.id, { portalPassword: passwordInput });
    alert("Contraseña guardada exitosamente");
    setPasswordInput('');
  };

  return (
    <div className="min-h-screen bg-bg-color font-sans text-text-primary">
      {/* Header */}
      <header className="sticky top-0 z-20 px-6 py-4 border-b border-panel-border bg-bg-surface/90 backdrop-blur-md shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/')} className="w-10 h-10 rounded-lg flex items-center justify-center bg-panel-bg hover:bg-sidebar-item-hover text-text-secondary border border-panel-border transition-colors">
              <ChevronLeft size={20} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white">{tenant.name}</h1>
                {tenant.dashDeployed && (
                  <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                    <Shield size={10}/> Activo en Producción
                  </span>
                )}
              </div>
              <p className="text-sm text-text-secondary">{tenant.email} · Asesor: <span className="text-accent-color">{tenant.pm || 'Sin asignar'}</span></p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-text-secondary">Health Score</p>
              <p className={`text-2xl font-black ${getHealthColor(healthScore)}`}>{healthScore}<span className="text-sm font-normal">/100</span></p>
            </div>
          </div>
        </div>
      </header>

      {/* Sub Navigation */}
      <div className="px-6 border-b border-panel-border bg-bg-surface">
        <div className="max-w-7xl mx-auto flex gap-1">
          {navSections.map(sec => (
            <button
              key={sec.id}
              onClick={() => sec.isExternal ? navigate(`/colegios/${tenant.id}/comunicaciones`) : setActiveSection(sec.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                (!sec.isExternal && activeSection === sec.id)
                  ? 'border-accent-color text-accent-color'
                  : sec.isExternal
                  ? 'border-transparent text-accent-secondary hover:text-white'
                  : 'border-transparent text-text-secondary hover:text-white'
              }`}
            >
              {sec.icon}{sec.label}{sec.isExternal && <span className="text-[10px] bg-accent-color/20 text-accent-color px-1.5 py-0.5 rounded-full ml-1">NUEVO</span>}
            </button>
          ))}
        </div>
      </div>

      <main className="p-6 max-w-7xl mx-auto space-y-6">

        {/* === OVERVIEW === */}
        {activeSection === 'overview' && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Progreso General', value: `${tenant.overallProgress}%`, sub: `${completed} de ${tenant.steps.length} etapas`, icon: <TrendingUp size={20}/>, color: 'text-accent-color' },
                { label: 'Etapas Completadas', value: completed, sub: `${inProgress} en progreso`, icon: <CheckCircle size={20}/>, color: 'text-emerald-400' },
                { label: 'Pendientes', value: pending, sub: 'Sin iniciar', icon: <Clock size={20}/>, color: 'text-yellow-400' },
                { label: 'Estudiantes', value: tenant.students || 'N/D', sub: 'Registrados en plataforma', icon: <Users size={20}/>, color: 'text-purple-400' },
              ].map((kpi, i) => (
                <div key={i} className="glass-panel p-5 flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center ${kpi.color}`}>
                    {kpi.icon}
                  </div>
                  <div>
                    <p className="text-xs text-text-secondary">{kpi.label}</p>
                    <p className="text-2xl font-black text-white">{kpi.value}</p>
                    <p className="text-xs text-text-secondary">{kpi.sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Radial Progress */}
              <div className="glass-panel p-6">
                <h3 className="font-bold mb-4 text-white flex items-center gap-2"><Activity size={18} className="text-accent-color"/> Progreso Visual</h3>
                <div className="flex items-center gap-6">
                  <div className="relative w-36 h-36 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={radialData} startAngle={90} endAngle={-270}>
                        <RadialBar dataKey="value" cornerRadius={10} background={{ fill: '#1a2332' }} />
                      </RadialBarChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-2xl font-black text-white">{tenant.overallProgress}%</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div><span className="text-sm text-text-secondary">Completado: {completed} etapas</span></div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-accent-color"></div><span className="text-sm text-text-secondary">En progreso: {inProgress} etapas</span></div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-gray-600"></div><span className="text-sm text-text-secondary">Pendiente: {pending} etapas</span></div>
                  </div>
                </div>
              </div>

              {/* Avance por etapa */}
              <div className="glass-panel p-6">
                <h3 className="font-bold mb-4 text-white flex items-center gap-2"><BarChart2 size={18} className="text-accent-color"/> Avance por Etapa</h3>
                <ResponsiveContainer width="100%" height={150}>
                  <BarChart data={stepBarData} margin={{ top: 0, right: 0, bottom: 0, left: -30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
                    <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 9 }} />
                    <YAxis tick={{ fill: '#6b7280', fontSize: 9 }} />
                    <Tooltip contentStyle={{ background: '#0d1826', border: '1px solid #1e2d3d', borderRadius: '8px', color: '#fff' }} />
                    <Bar dataKey="estado" radius={[4, 4, 0, 0]}>
                      {stepBarData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Info Institucional y Control de Acceso */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Info Institucional */}
              <div className="glass-panel p-6">
                <h3 className="font-bold mb-4 text-white flex items-center gap-2"><Star size={18} className="text-accent-color"/> Información Institucional</h3>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'Nombre', value: tenant.name },
                    { label: 'Correo Principal', value: tenant.email },
                    { label: 'Asesor Asignado', value: tenant.pm || 'Sin asignar' },
                    { label: 'Dashboard Desplegado', value: tenant.dashDeployed ? '✅ Sí' : '❌ No' },
                  ].map((info, i) => (
                    <div key={i} className="p-3 bg-panel-bg rounded-lg border border-white/5">
                      <p className="text-xs text-text-secondary mb-1">{info.label}</p>
                      <p className="text-sm font-semibold text-white">{info.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Control de Acceso */}
              <div className="glass-panel p-6">
                <h3 className="font-bold mb-4 text-white flex items-center gap-2"><Shield size={18} className="text-accent-color"/> Control de Acceso al Portal</h3>
                
                <div className="bg-panel-bg border border-panel-border p-1 rounded-lg flex mb-5">
                  <button 
                    onClick={() => handleAccessModeChange('public')}
                    className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${(!tenant.portalAccessMode || tenant.portalAccessMode === 'public') ? 'bg-accent-color text-white shadow' : 'text-text-secondary hover:text-white'}`}
                  >
                    🔗 Enlace Público
                  </button>
                  <button 
                    onClick={() => handleAccessModeChange('credentials')}
                    className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${tenant.portalAccessMode === 'credentials' ? 'bg-accent-color text-white shadow' : 'text-text-secondary hover:text-white'}`}
                  >
                    🔒 Con Contraseña
                  </button>
                </div>

                {(!tenant.portalAccessMode || tenant.portalAccessMode === 'public') ? (
                  <div className="p-4 bg-accent-color/10 border border-accent-color/30 rounded-lg text-center">
                    <p className="text-sm text-text-secondary mb-2">Cualquier persona con el enlace puede acceder al portal de {tenant.name}.</p>
                    <a href={`/colegio/${tenant.id}`} target="_blank" rel="noreferrer" className="text-accent-color text-sm font-bold hover:underline">
                      Abrir Portal del Colegio
                    </a>
                  </div>
                ) : (
                  <div className="space-y-4 p-4 border border-panel-border rounded-lg bg-bg-color">
                    <p className="text-sm text-text-secondary">El portal requerirá una contraseña para poder visualizar la información.</p>
                    <div>
                      <label className="text-xs text-text-secondary mb-1 block">Establecer nueva contraseña:</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Ingresa la contraseña" 
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          className="flex-1 bg-panel-bg border border-panel-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent-color"
                        />
                        <button onClick={handleSavePassword} className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors">
                          Guardar
                        </button>
                      </div>
                    </div>
                    {tenant.portalPassword && (
                      <p className="text-xs text-emerald-400 font-medium">✅ Contraseña actual configurada: {tenant.portalPassword}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* === ETAPAS === */}
        {activeSection === 'steps' && (
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">Gestión de Etapas de Onboarding</h2>
              <span className="text-sm text-text-secondary">{completed} de {tenant.steps.length} completadas</span>
            </div>
            {tenant.steps.map((step) => (
              <div key={step.id} className={`glass-panel p-5 flex items-center gap-5 border transition-colors ${
                step.status === 'completed' ? 'border-emerald-500/20 bg-emerald-500/5' :
                step.status === 'in_progress' ? 'border-accent-color/30 bg-accent-color/5' :
                'border-panel-border'
              }`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  step.status === 'completed' ? 'bg-emerald-500 text-white' :
                  step.status === 'in_progress' ? 'bg-accent-color text-white animate-pulse' :
                  'bg-panel-border text-text-secondary'
                }`}>
                  {step.status === 'completed' ? '✓' : step.id}
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-white">{step.title}</h4>
                  {step.completedAt && (
                    <p className="text-xs text-emerald-500 mt-1">Completado: {new Date(step.completedAt).toLocaleDateString('es-ES', { day:'numeric', month:'long', year:'numeric' })}</p>
                  )}
                  {step.status === 'in_progress' && (
                    <p className="text-xs text-accent-color mt-1 flex items-center gap-1"><Clock size={11}/> En progreso...</p>
                  )}
                </div>
                <div className="flex gap-2">
                  {step.status !== 'completed' && (
                    <button onClick={() => updateStepStatus(tenant.id, step.id, 'completed')} className="text-xs bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 px-3 py-1.5 rounded-lg border border-emerald-500/30 transition-colors font-medium">
                      Marcar Completado
                    </button>
                  )}
                  {step.status === 'completed' && (
                    <button onClick={() => updateStepStatus(tenant.id, step.id, 'pending')} className="text-xs bg-panel-bg text-text-secondary hover:text-white px-3 py-1.5 rounded-lg border border-panel-border transition-colors">
                      Revertir
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* === DATA CARGADA / UPLOAD MANAGER === */}
        {activeSection === 'data' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">Carga de Data</h2>
              {(() => {
                const uploads = tenant.uploads || [];
                const lastOk = uploads.find(u => u.status === 'accepted');
                return uploads.length > 0 ? (
                  <div className="flex items-center gap-2 text-xs px-3 py-1 rounded-full"
                    style={{ background: lastOk ? 'rgba(0,137,123,0.15)' : 'rgba(239,83,80,0.15)', color: lastOk ? '#00897b' : '#ef5350', border: `1px solid ${lastOk ? 'rgba(0,137,123,0.3)' : 'rgba(239,83,80,0.3)'}` }}>
                    {lastOk ? '✅' : '⚠️'} Última carga: {new Date(uploads[0].uploadedAt).toLocaleDateString('es-VE')} · {uploads[0].uploadedBy}
                  </div>
                ) : null;
              })()}
            </div>
            <UploadManager tenantId={tenant.id} tenantName={tenant.name} />
          </div>
        )}

        {/* === COMUNICACIONES === */}
        {activeSection === 'communications' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">Historial de Comunicaciones y Acciones</h2>
            {tenantLogs.length === 0 ? (
              <div className="glass-panel p-10 text-center text-text-secondary">No hay registros de actividad aún para este colegio.</div>
            ) : (
              <div className="space-y-2">
                {tenantLogs.map((log, i) => (
                  <div key={i} className="glass-panel p-4 flex items-start gap-4">
                    <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${log.status === 'Éxito' ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                    <div className="flex-1">
                      <p className="text-sm text-white font-medium">{log.action}</p>
                      <p className="text-xs text-text-secondary mt-1">Por {log.user} · {new Date(log.date).toLocaleString('es-ES')}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${log.status === 'Éxito' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>{log.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* === MÓDULOS === */}
        {activeSection === 'modules' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white">Módulos Contratados y Activados</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { key: 'mallaCurricular', label: 'Malla Curricular', desc: 'Estructura académica por grado, año y sección.' },
                { key: 'competencias', label: 'Competencias e Indicadores', desc: 'Evaluación por competencias y descriptores de literales A-E.' },
                { key: 'induccionTecnica', label: 'Inducción Técnica', desc: 'Capacitación a administradores y docentes.' },
              ].map((mod) => (
                <div key={mod.key} className={`glass-panel p-6 border transition-colors ${tenant.modules?.[mod.key] ? 'border-accent-color/30 bg-accent-color/5' : 'border-panel-border'}`}>
                  <div className={`w-12 h-12 rounded-xl mb-4 flex items-center justify-center ${tenant.modules?.[mod.key] ? 'bg-accent-color/20 text-accent-color' : 'bg-panel-bg text-text-secondary'}`}>
                    <BookOpen size={22}/>
                  </div>
                  <h4 className="font-bold text-white mb-2">{mod.label}</h4>
                  <p className="text-xs text-text-secondary mb-4">{mod.desc}</p>
                  <span className={`text-xs px-3 py-1.5 rounded-full font-bold ${tenant.modules?.[mod.key] ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-panel-bg text-text-secondary border border-panel-border'}`}>
                    {tenant.modules?.[mod.key] ? '✓ Activado' : 'No Activado'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default CollegeDetail;
