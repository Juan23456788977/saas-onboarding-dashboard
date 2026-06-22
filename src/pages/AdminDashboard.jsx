import React, { useContext, useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Copy, CheckCircle2, LayoutDashboard, Settings, Bell, Mail, Calendar, RefreshCw, Edit2, X, Download, LogOut, Sun, Moon, Database, TrendingUp, ChevronRight, AlertCircle, Clock, Users, Link, FileSpreadsheet } from 'lucide-react';
import { AppContext } from '../context/AppContext';
import UploadManager from '../components/UploadManager';
import SettingsPage from './SettingsPage';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { tenants, logs, executeAction, addTenant, updateStepStatus, toggleModule, logout, settings, updateSettings, theme, toggleTheme, currentUser, uploadSampleFile } = useContext(AppContext);
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolStudents, setNewSchoolStudents] = useState('');
  const [newSchoolPM, setNewSchoolPM] = useState('Juan Cortez');
  const [copiedId, setCopiedId] = useState(null);
  const [editingTenantId, setEditingTenantId] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [detailView, setDetailView] = useState(null);
  
  // Kanban & Timeline state
  const [selectedColegio, setSelectedColegio] = useState(null);
  const [panelTab, setPanelTab] = useState('timeline');

  const handleKpiClick = (kpiId) => {
    setDetailView(kpiId);
    setActiveTab('detail');
  };

  const hoy = new Date();

  // Enriquecer datos
  const enrichedTenants = useMemo(() => {
    return tenants.map(tenant => {
      const logsColegio = logs.filter(log => log.college === tenant.name);
      const ultimaActividad = logsColegio.length > 0 ? new Date(logsColegio[0].date) : null;
      
      let diasInactivo = 0;
      let salud = '🟢 Verde';
      let statusColor = 'text-emerald-500';
      
      if (ultimaActividad) {
        diasInactivo = Math.floor((hoy - ultimaActividad) / (1000 * 60 * 60 * 24));
        if (diasInactivo <= 3) { salud = '🟢 Verde'; statusColor = 'text-emerald-500'; }
        else if (diasInactivo <= 7) { salud = '🟡 Amarillo'; statusColor = 'text-yellow-500'; }
        else { salud = '🔴 Rojo'; statusColor = 'text-red-500'; }
      }

      const s1 = tenant.steps.find(s => s.id === 1)?.status === 'completed';
      const s4 = tenant.steps.find(s => s.id === 4)?.status === 'completed';
      const s8 = tenant.steps.find(s => s.id === 8)?.status === 'completed';

      let etapaEmbudo = 0;
      if (s1) etapaEmbudo = 1; 
      if (s8) etapaEmbudo = 2; 
      if (s4) etapaEmbudo = 3; 
      if (tenant.modules?.mallaCurricular && tenant.modules?.competencias) etapaEmbudo = 4; 
      if (tenant.overallProgress >= 90 || tenant.dashDeployed) etapaEmbudo = 5; 

      let tiempoCarga = null;
      const p1Date = tenant.steps.find(s => s.id === 1)?.completedAt;
      const p4Date = tenant.steps.find(s => s.id === 4)?.completedAt;
      if (p1Date && p4Date) {
        tiempoCarga = Math.floor((new Date(p4Date) - new Date(p1Date)) / (1000 * 60 * 60 * 24));
      }

      // Kanban categorization — usa el umbral configurable
      const diasRiesgoUmbral = settings?.diasRiesgo ?? 7;
      let kanbanStatus = "progress"; // progress, blocked, done
      if (tenant.overallProgress >= 100) kanbanStatus = "done";
      else if (diasInactivo >= diasRiesgoUmbral) kanbanStatus = "blocked";

      return { ...tenant, salud, statusColor, diasInactivo, etapaEmbudo, ultimaActividad, tiempoCarga, kanbanStatus };
    });
  }, [tenants, logs, settings]);

  const tiemposCarga = enrichedTenants.filter(t => t.tiempoCarga !== null).map(t => t.tiempoCarga);
  const tiempoPromedioCarga = tiemposCarga.length > 0 ? Math.round(tiemposCarga.reduce((a, b) => a + b, 0) / tiemposCarga.length) : "N/A";

  const funnelData = useMemo(() => {
    const conteo = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    enrichedTenants.forEach(col => { if (col.etapaEmbudo > 0) conteo[col.etapaEmbudo]++; });
    return [
      { etapa: '1. Bienvenida', cantidad: conteo[1], fill: '#06b6d4' },
      { etapa: '2. Kick-off', cantidad: conteo[2], fill: '#8b5cf6' },
      { etapa: '3. Carga Data', cantidad: conteo[3], fill: '#f472b6' },
      { etapa: '4. Configuración', cantidad: conteo[4], fill: '#34d399' },
      { etapa: '5. Despliegue', cantidad: conteo[5], fill: '#fbbf24' },
    ];
  }, [enrichedTenants]);

  const barData = enrichedTenants.map(t => ({ name: (t.name || '').substring(0, 10) + '...', progreso: t.overallProgress }));

  const kpis = {
    totalColegios: tenants.length,
    dashboards: tenants.filter(t => t.dashDeployed || t.overallProgress >= 100).length,
    reuniones: logs.filter(l => l.action.includes('Kick-off')).length,
    tiempoPromedio: tiempoPromedioCarga,
    modulosListos: tenants.reduce((acc, t) => acc + (t.modules.mallaCurricular ? 1 : 0) + (t.modules.competencias ? 1 : 0) + (t.modules.induccionTecnica ? 1 : 0), 0)
  };

  const handleCopyLink = (id) => {
    const url = `${window.location.origin}/colegio/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddSchool = (e) => {
    e.preventDefault();
    if (newSchoolName.trim()) {
      addTenant(newSchoolName, newSchoolStudents, newSchoolPM);
      setNewSchoolName('');
      setNewSchoolStudents('');
    }
  };

  const exportLogsToCSV = () => { /* omited for brevity, keeping the UI intact */ };

  return (
    <div className="app-layout font-sans bg-bg-color text-text-primary">
      <aside className="sidebar border-r border-panel-border" style={{background: 'var(--sidebar-bg)'}}>
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background: 'linear-gradient(135deg, #1565c0, #00897b)'}}>
              <span className="text-white font-black text-sm">Ak</span>
            </div>
            <div>
              <h2 className="text-white text-base font-bold leading-tight">Akdemia</h2>
              <p className="text-xs" style={{color: 'var(--text-secondary)'}}>Portal de Onboarding</p>
            </div>
          </div>
        </div>
        <nav className="space-y-1">
          <div className={`sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}><LayoutDashboard size={18} /> Tablero Kanban</div>
          <div className={`sidebar-item`} onClick={() => navigate('/colegios')}><Users size={18} /> Gestión de Colegios</div>
          <div className={`sidebar-item`} onClick={() => navigate('/ceo')}><TrendingUp size={18} /> Vista CEO / Director</div>
          <div className={`sidebar-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}><Settings size={18} /> Configuración</div>
        </nav>
        <div className="mt-auto pt-6 border-t border-panel-border">
          <button onClick={toggleTheme} className="sidebar-item w-full" style={{color: 'var(--text-secondary)'}}>
            {theme === 'dark' ? <Sun size={16}/> : <Moon size={16}/>}
            {theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}
          </button>
          <button onClick={logout} className="sidebar-item w-full" style={{color: 'var(--status-delayed)'}}>
            <LogOut size={16}/> Cerrar Sesión
          </button>
        </div>
      </aside>

      <main className="main-content flex flex-col h-screen">
        <header className="topbar bg-bg-surface/80 border-b border-panel-border h-16 flex items-center px-8 justify-between shrink-0">
          <div className="search-bar w-96 flex items-center gap-2 bg-black/20 p-2 rounded-lg border border-panel-border">
            <Search size={16} className="text-text-secondary" />
            <input type="text" placeholder="Buscar colegio o ticket..." className="bg-transparent border-none outline-none text-sm w-full text-text-primary" />
          </div>
          <div className="flex items-center gap-6">
            <button onClick={() => navigate('/ceo')} className="btn-primary py-2 px-4 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-semibold flex items-center gap-2">
              <TrendingUp size={16} /> Panel CEO
            </button>
            <Bell size={20} className="text-text-secondary cursor-pointer" />
            <div className="w-8 h-8 rounded-full bg-accent-color flex items-center justify-center text-white font-bold">{currentUser ? currentUser.initials : 'AD'}</div>
            <LogOut size={20} className="text-text-secondary cursor-pointer" onClick={logout} />
          </div>
        </header>

        <div className="p-8 flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <>
              {/* KPIs Globales - 5 tarjetas */}
              <div className="grid grid-cols-5 gap-4 mb-8">
                <div className="glass-panel p-4 flex items-center gap-3" style={{borderLeft: '4px solid var(--accent-color)'}}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{background: 'rgba(33,150,243,0.12)'}}>
                    <Database size={20} style={{color: 'var(--accent-color)'}} />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium" style={{color: 'var(--text-secondary)'}}>Colegios Activos</p>
                    <p className="text-2xl font-black" style={{color: 'var(--text-primary)'}}>{kpis.totalColegios}</p>
                    <p className="text-[10px]" style={{color: 'var(--text-secondary)'}}>en onboarding</p>
                  </div>
                </div>
                <div className="glass-panel p-4 flex items-center gap-3" style={{borderLeft: '4px solid var(--status-completed)'}}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{background: 'rgba(0,137,123,0.12)'}}>
                    <CheckCircle2 size={20} style={{color: 'var(--status-completed)'}} />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium" style={{color: 'var(--text-secondary)'}}>Onboarding Completo</p>
                    <p className="text-2xl font-black" style={{color: 'var(--status-completed)'}}>{kpis.dashboards}</p>
                    <p className="text-[10px]" style={{color: 'var(--text-secondary)'}}>colegios graduados</p>
                  </div>
                </div>
                <div className="glass-panel p-4 flex items-center gap-3" style={{borderLeft: '4px solid var(--accent-secondary)'}}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{background: 'rgba(0,188,212,0.12)'}}>
                    <Calendar size={20} style={{color: 'var(--accent-secondary)'}} />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium" style={{color: 'var(--text-secondary)'}}>Kick-offs</p>
                    <p className="text-2xl font-black" style={{color: 'var(--accent-secondary)'}}>{kpis.reuniones}</p>
                    <p className="text-[10px]" style={{color: 'var(--text-secondary)'}}>reuniones de inicio</p>
                  </div>
                </div>
                <div className="glass-panel p-4 flex items-center gap-3" style={{borderLeft: '4px solid var(--status-warning)'}}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{background: 'rgba(245,158,11,0.12)'}}>
                    <Clock size={20} style={{color: 'var(--status-warning)'}} />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium" style={{color: 'var(--text-secondary)'}}>Prom. Carga Data</p>
                    <p className="text-2xl font-black" style={{color: 'var(--status-warning)'}}>
                      {tiempoPromedioCarga}<span className="text-sm font-normal ml-1">{tiempoPromedioCarga !== 'N/A' ? 'días' : ''}</span>
                    </p>
                    <p className="text-[10px]" style={{color: 'var(--text-secondary)'}}>tiempo promedio</p>
                  </div>
                </div>
                <div className="glass-panel p-4 flex items-center gap-3" style={{borderLeft: '4px solid var(--status-delayed)'}}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{background: 'rgba(239,83,80,0.12)'}}>
                    <AlertCircle size={20} style={{color: 'var(--status-delayed)'}} />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium" style={{color: 'var(--text-secondary)'}}>En Riesgo</p>
                    <p className="text-2xl font-black" style={{color: 'var(--status-delayed)'}}>{enrichedTenants.filter(t => t.diasInactivo >= (settings?.diasRiesgo ?? 7) && t.overallProgress < 100).length}</p>
                    <p className="text-[10px]" style={{color: 'var(--text-secondary)'}}>+{settings?.diasRiesgo ?? 7}d sin actividad</p>
                  </div>
                </div>
              </div>

              {/* CRM / Kanban Section */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Gestión de Implementaciones (Kanban)</h2>
                <form onSubmit={handleAddSchool} className="flex gap-2">
                  <input type="text" placeholder="Nuevo colegio..." value={newSchoolName} onChange={e => setNewSchoolName(e.target.value)} className="px-4 py-2 rounded-lg bg-black/20 border border-panel-border text-sm w-48 focus:border-accent-color outline-none text-white" />
                  <button type="submit" className="btn-primary py-2 px-4 rounded-lg bg-accent-color hover:bg-accent-hover text-white font-medium flex items-center gap-2">
                    <Plus size={16} /> Añadir
                  </button>
                </form>
              </div>

              <div className="flex gap-6 h-[600px]">
                {/* Kanban Board */}
                <div className="flex-1 flex gap-6 overflow-x-auto pb-4">
                  {/* Column: En Progreso */}
                  <div className="w-80 shrink-0 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-accent-color flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-accent-color"></div> En Progreso
                      </h3>
                      <span className="bg-accent-color/10 text-accent-color text-xs px-2 py-1 rounded-full font-bold">
                        {enrichedTenants.filter(t => t.kanbanStatus === 'progress').length}
                      </span>
                    </div>
                    <div className="flex-1 space-y-4 overflow-y-auto">
                      {enrichedTenants.filter(t => t.kanbanStatus === 'progress').map(tenant => (
                        <KanbanCard key={tenant.id} tenant={tenant} onClick={() => setSelectedColegio(tenant)} />
                      ))}
                    </div>
                  </div>

                  {/* Column: Estancados (Riesgo) */}
                  <div className="w-80 shrink-0 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-red-500 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-red-500"></div> En Riesgo / Lentos
                      </h3>
                      <span className="bg-red-500/10 text-red-500 text-xs px-2 py-1 rounded-full font-bold">
                        {enrichedTenants.filter(t => t.kanbanStatus === 'blocked').length}
                      </span>
                    </div>
                    <div className="flex-1 space-y-4 overflow-y-auto">
                      {enrichedTenants.filter(t => t.kanbanStatus === 'blocked').map(tenant => (
                        <KanbanCard key={tenant.id} tenant={tenant} onClick={() => setSelectedColegio(tenant)} isBlocked />
                      ))}
                    </div>
                  </div>

                  {/* Column: Completados */}
                  <div className="w-80 shrink-0 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-emerald-500 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500"></div> Completados
                      </h3>
                      <span className="bg-emerald-500/10 text-emerald-500 text-xs px-2 py-1 rounded-full font-bold">
                        {enrichedTenants.filter(t => t.kanbanStatus === 'done').length}
                      </span>
                    </div>
                    <div className="flex-1 space-y-4 overflow-y-auto">
                      {enrichedTenants.filter(t => t.kanbanStatus === 'done').map(tenant => (
                        <KanbanCard key={tenant.id} tenant={tenant} onClick={() => setSelectedColegio(tenant)} isDone />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Panel: Gmail Timeline */}
                <div className={`w-[450px] shrink-0 glass-panel flex flex-col transition-all duration-300 ${selectedColegio ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 hidden'}`}>
                  {selectedColegio ? (
                    <>
                      <div className="flex items-center justify-between mb-6 pb-4 border-b border-panel-border">
                        <div>
                          <h3 className="text-lg font-bold" style={{color:'var(--text-primary)'}}>{selectedColegio.name}</h3>
                          <div className="flex gap-2 mt-2">
                            <span className="text-xs bg-black/30 px-2 py-1 rounded text-text-secondary">PM: {selectedColegio.pm}</span>
                            <span className={`text-xs px-2 py-1 rounded font-medium ${selectedColegio.overallProgress === 100 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-accent-color/10 text-accent-color'}`}>
                              {selectedColegio.overallProgress}% Completado
                            </span>
                          </div>
                        </div>
                        <button onClick={() => setSelectedColegio(null)} className="p-2 hover:bg-black/20 rounded-lg text-text-secondary hover:text-white"><X size={20}/></button>
                      </div>

                      {/* Tabs del panel lateral */}
                      <div className="flex-1 flex flex-col overflow-hidden">
                        <div className="flex gap-1 mb-4">
                          <button onClick={() => { setPanelTab('timeline'); }}
                            className="flex-1 text-xs py-1.5 rounded-lg font-medium transition-colors"
                            style={{ background: panelTab === 'timeline' ? 'var(--accent-color)' : 'rgba(255,255,255,0.04)', color: panelTab === 'timeline' ? 'white' : 'var(--text-secondary)' }}>
                            📋 Timeline
                          </button>
                          <button onClick={() => { setPanelTab('uploads'); }}
                            className="flex-1 text-xs py-1.5 rounded-lg font-medium transition-colors"
                            style={{ background: panelTab === 'uploads' ? 'var(--accent-color)' : 'rgba(255,255,255,0.04)', color: panelTab === 'uploads' ? 'white' : 'var(--text-secondary)' }}>
                            📂 Cargas {selectedColegio.uploads?.length > 0 ? `(${selectedColegio.uploads.length})` : ''}
                          </button>
                        </div>

                        {panelTab === 'timeline' ? (
                          <div className="flex-1 overflow-y-auto pr-2 space-y-6">
                            <h4 className="text-sm font-bold text-text-secondary uppercase tracking-wider mb-4">Timeline del Onboarding</h4>
                            <div className="relative border-l border-panel-border ml-3 space-y-8 pb-4">
                              {selectedColegio.steps.slice(0, 5).map((step, idx) => {
                                const isCompleted = step.status === 'completed';
                                const isPending = step.status === 'pending';
                                return (
                                  <div key={idx} className="relative pl-6">
                                    <div className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-bg-surface ${isCompleted ? 'bg-emerald-500' : 'bg-panel-border'}`}></div>
                                    <h5 className={`text-sm font-bold ${isCompleted ? 'text-white' : 'text-text-secondary'}`}>{step.title}</h5>
                                    {isCompleted && step.completedAt && (
                                      <p className="text-xs text-text-secondary mt-1">Completado el {new Date(step.completedAt).toLocaleDateString('es-VE')}</p>
                                    )}
                                    {isPending && step.id === 3 && (
                                      <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                                        <p className="text-xs text-blue-300 mb-2">Falta agendar Kick-off.</p>
                                        <button onClick={() => executeAction(selectedColegio.id, "Reunión Kick-off Agendada")} className="text-xs bg-blue-500 text-white px-3 py-1.5 rounded flex items-center gap-2 hover:bg-blue-600 transition-colors">
                                          <Mail size={12}/> Enviar Correo
                                        </button>
                                      </div>
                                    )}
                                    {isPending && step.id === 4 && (
                                      <div className="mt-3 p-3 bg-pink-500/10 border border-pink-500/20 rounded-lg">
                                        <p className="text-xs text-pink-300 mb-2">En espera de Carga de Data.</p>
                                        <div className="flex gap-2">
                                          <button onClick={() => executeAction(selectedColegio.id, "Solicitud Carga Data")} className="text-xs bg-pink-500 text-white px-3 py-1.5 rounded flex items-center gap-2 hover:bg-pink-600 transition-colors">
                                            <Mail size={12}/> Solicitar Data
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="flex-1 overflow-y-auto">
                            <UploadManager tenantId={selectedColegio.id} tenantName={selectedColegio.name} compact />
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t border-panel-border flex gap-2">
                        <button onClick={() => handleCopyLink(selectedColegio.id)} className="flex-1 py-2 rounded-lg bg-black/20 hover:bg-black/40 border border-panel-border text-sm flex items-center justify-center gap-2 transition-colors">
                          {copiedId === selectedColegio.id ? <CheckCircle2 size={16} className="text-emerald-500" /> : <Copy size={16} />}
                          {copiedId === selectedColegio.id ? 'Copiado' : 'Link de Cliente'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-text-secondary">
                      <LayoutDashboard size={48} className="opacity-20 mb-4" />
                      <p>Selecciona un colegio para ver su historial</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'settings' && (
            <SettingsPage />
          )}
        </div>
      </main>
    </div>
  );
};

function KanbanCard({ tenant, onClick, isBlocked, isDone }) {
  const uploads = tenant.uploads || [];
  const lastUpload = uploads[0];
  const hasAcceptedUpload = uploads.some(u => u.status === 'accepted');

  return (
    <div onClick={onClick} className={`p-4 rounded-xl cursor-pointer transition-all hover:-translate-y-1 bg-black/30 border ${isBlocked ? 'border-red-500/30 hover:border-red-500/50 hover:shadow-[0_4px_15px_rgba(239,68,68,0.15)]' : isDone ? 'border-emerald-500/20 opacity-70 hover:opacity-100' : 'border-panel-border hover:border-accent-color/50 hover:shadow-[0_4px_15px_rgba(72,179,232,0.15)]'}`}>
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-bold text-sm text-white truncate pr-2">{tenant.name}</h4>
        {isBlocked && <AlertCircle size={16} className="text-red-500 shrink-0" />}
      </div>
      
      <div className="flex justify-between items-center text-xs text-text-secondary mb-3">
        <span>Progreso: {tenant.overallProgress}%</span>
        <span className="flex items-center gap-1"><Clock size={12}/> {tenant.diasInactivo}d</span>
      </div>

      <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden mb-3">
        <div className={`h-full ${isBlocked ? 'bg-red-500' : isDone ? 'bg-emerald-500' : 'bg-accent-color'}`} style={{width: `${tenant.overallProgress}%`}}></div>
      </div>

      {/* Badge de estado de carga de data */}
      {lastUpload ? (
        <div className="mb-2 flex items-center gap-1.5 text-[10px] px-2 py-1 rounded-full w-fit"
          style={{
            background: hasAcceptedUpload ? 'rgba(0,137,123,0.12)' : 'rgba(239,83,80,0.12)',
            color: hasAcceptedUpload ? '#00897b' : '#ef5350',
            border: `1px solid ${hasAcceptedUpload ? 'rgba(0,137,123,0.25)' : 'rgba(239,83,80,0.25)'}`
          }}>
          {hasAcceptedUpload ? '📊 Data cargada' : '⚠️ Carga fallida'}
          <span style={{color: 'var(--text-secondary)'}}>·</span>
          <span style={{color: 'var(--text-secondary)'}}>
            {new Date(lastUpload.uploadedAt).toLocaleDateString('es-VE', {day:'2-digit', month:'short'})}
          </span>
        </div>
      ) : (
        <div className="mb-2 text-[10px] px-2 py-1 rounded-full w-fit"
          style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.08)' }}>
          📂 Sin cargas aún
        </div>
      )}

      <div className="flex justify-between items-center text-xs">
        <span className="bg-white/5 px-2 py-1 rounded border border-white/5">{(tenant.pm || '').split(' ')[0]}</span>
        <span className={`px-2 py-1 rounded font-medium ${isBlocked ? 'text-red-400 bg-red-400/10' : isDone ? 'text-emerald-400 bg-emerald-400/10' : 'text-accent-color bg-accent-color/10'}`}>
          {tenant.salud}
        </span>
      </div>
    </div>
  );
}

export default AdminDashboard;
