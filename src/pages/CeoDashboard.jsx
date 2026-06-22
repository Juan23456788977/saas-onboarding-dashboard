import React, { useContext, useMemo, useState } from 'react';
import { AppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, CheckCircle2, Clock, AlertTriangle,
  Bell, BellOff, Search, ChevronRight, MessageSquare, UserPlus, X,
  Database, Calendar, Phone, Mail, Wifi, WifiOff
} from 'lucide-react';

const STAGE_LABELS = {
  0: { label: 'Sin iniciar', color: '#8bafc4', bg: 'rgba(139,175,196,0.12)' },
  25: { label: 'En Proceso', color: '#2196f3', bg: 'rgba(33,150,243,0.12)' },
  50: { label: 'Avanzado', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  75: { label: 'Casi listo', color: '#00bcd4', bg: 'rgba(0,188,212,0.12)' },
  100: { label: 'Completado', color: '#00897b', bg: 'rgba(0,137,123,0.12)' },
};

function getStageInfo(progress) {
  if (progress >= 100) return STAGE_LABELS[100];
  if (progress >= 75) return STAGE_LABELS[75];
  if (progress >= 50) return STAGE_LABELS[50];
  if (progress > 0) return STAGE_LABELS[25];
  return STAGE_LABELS[0];
}

function daysSince(dateStr) {
  if (!dateStr) return null;
  const diff = Date.now() - new Date(dateStr).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function HealthDot({ days, threshold }) {
  if (days === null) return <span className="text-[10px]" style={{ color: '#8bafc4' }}>Sin contacto</span>;
  const isRisk = days > threshold;
  return (
    <span className="flex items-center gap-1 text-[11px] font-medium" style={{ color: isRisk ? '#ef5350' : '#00897b' }}>
      {isRisk ? <WifiOff size={11} /> : <Wifi size={11} />}
      {days === 0 ? 'Hoy' : `Hace ${days}d`}
    </span>
  );
}

const StageBadge = ({ progress }) => {
  const info = getStageInfo(progress);
  return (
    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full"
      style={{ color: info.color, background: info.bg }}>
      {info.label}
    </span>
  );
};

const DataBadge = ({ uploads }) => {
  if (!uploads?.length) return (
    <span className="text-[11px] px-2 py-0.5 rounded-full"
      style={{ color: '#8bafc4', background: 'rgba(139,175,196,0.08)', border: '1px solid rgba(139,175,196,0.15)' }}>
      Sin data
    </span>
  );
  const last = uploads[0];
  if (last.status === 'accepted') return (
    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
      style={{ color: '#00897b', background: 'rgba(0,137,123,0.12)' }}>
      <CheckCircle2 size={10} /> Data OK
    </span>
  );
  return (
    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
      style={{ color: '#ef5350', background: 'rgba(239,83,80,0.12)' }}>
      <AlertTriangle size={10} /> Error carga
    </span>
  );
};

export default function CeoDashboard() {
  const { tenants, settings, notifications, markNotificationRead, clearNotifications, updateSettings, theme } = useContext(AppContext);
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showNotifs, setShowNotifs] = useState(false);
  const [showAddAdvisor, setShowAddAdvisor] = useState(false);
  const [newAdvisorName, setNewAdvisorName] = useState('');
  const [newAdvisorEmail, setNewAdvisorEmail] = useState('');
  const [followUpDays, setFollowUpDays] = useState(settings?.diasSeguimiento ?? 14);

  // Stats CEO
  const stats = useMemo(() => {
    const total = tenants.length;
    const completed = tenants.filter(t => t.overallProgress >= 100).length;
    const inProgress = tenants.filter(t => t.overallProgress > 0 && t.overallProgress < 100).length;
    const noContact = tenants.filter(t => {
      const lastContact = t.lastContactDate || t.emailSentAt_data || t.emailSentAt_kickoff;
      return daysSince(lastContact) === null || daysSince(lastContact) > followUpDays;
    }).length;
    const withData = tenants.filter(t => t.uploads?.some(u => u.status === 'accepted')).length;
    const pendingData = tenants.filter(t => !t.uploads?.some(u => u.status === 'accepted')).length;
    const unreadNotifs = (notifications || []).filter(n => !n.read).length;
    return { total, completed, inProgress, noContact, withData, pendingData, unreadNotifs };
  }, [tenants, notifications, followUpDays]);

  const filtered = useMemo(() => {
    return tenants.filter(t => {
      const matchSearch = !search || t.name?.toLowerCase().includes(search.toLowerCase()) ||
        t.pm?.toLowerCase().includes(search.toLowerCase());
      const matchFilter =
        filterStatus === 'all' ? true :
        filterStatus === 'completed' ? t.overallProgress >= 100 :
        filterStatus === 'nodata' ? !t.uploads?.some(u => u.status === 'accepted') :
        filterStatus === 'nocontact' ? (() => {
          const lastContact = t.lastContactDate || t.emailSentAt_data || t.emailSentAt_kickoff;
          return daysSince(lastContact) === null || daysSince(lastContact) > followUpDays;
        })() :
        filterStatus === 'risk' ? (t.overallProgress < 50 && daysSince(t.createdAt) > 14) :
        true;
      return matchSearch && matchFilter;
    });
  }, [tenants, search, filterStatus, followUpDays]);

  const addAdvisor = () => {
    if (!newAdvisorName.trim()) return;
    const updated = { ...settings, pms: [...(settings?.pms || []), newAdvisorName.trim()] };
    updateSettings(updated);
    setNewAdvisorName('');
    setNewAdvisorEmail('');
    setShowAddAdvisor(false);
  };

  const removeAdvisor = (name) => {
    const updated = { ...settings, pms: (settings?.pms || []).filter(p => p !== name) };
    updateSettings(updated);
  };

  const unreadNotifs = (notifications || []).filter(n => !n.read);

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-color)', color: 'var(--text-primary)', fontFamily: 'var(--font-family)' }}>

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 px-6 py-4 flex items-center justify-between"
        style={{ background: 'var(--topbar-bg)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--panel-border)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-lg text-white shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1565c0, #00897b)' }}>C</div>
          <div>
            <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>CEO Dashboard</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Vista de Estado General — Akdemia Onboarding</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Follow-up configurable */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs"
            style={{ background: 'var(--panel-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-secondary)' }}>
            <Clock size={13} />
            <span>Follow-up:</span>
            <input type="number" value={followUpDays} min={1} max={90}
              onChange={e => setFollowUpDays(Number(e.target.value))}
              className="w-10 text-center rounded outline-none text-xs font-bold"
              style={{ background: 'transparent', color: 'var(--accent-color)' }} />
            <span>días</span>
          </div>

          {/* Notificaciones */}
          <div className="relative">
            <button onClick={() => setShowNotifs(!showNotifs)}
              className="relative p-2 rounded-lg transition-colors"
              style={{ background: showNotifs ? 'var(--panel-bg)' : 'transparent', border: '1px solid var(--panel-border)' }}>
              <Bell size={18} style={{ color: unreadNotifs.length > 0 ? '#f59e0b' : 'var(--text-secondary)' }} />
              {unreadNotifs.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                  style={{ background: '#ef5350' }}>{unreadNotifs.length}</span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-12 w-96 rounded-2xl shadow-2xl z-50"
                style={{ background: 'var(--panel-bg)', border: '1px solid var(--panel-border)' }}>
                <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--panel-border)' }}>
                  <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                    🔔 Alertas de Carga ({unreadNotifs.length} nuevas)
                  </h3>
                  <div className="flex gap-2">
                    {notifications?.length > 0 && (
                      <button onClick={clearNotifications} className="text-[11px] px-2 py-1 rounded" style={{ color: 'var(--text-secondary)' }}>
                        Limpiar todo
                      </button>
                    )}
                    <button onClick={() => setShowNotifs(false)}><X size={16} style={{ color: 'var(--text-secondary)' }} /></button>
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {(notifications || []).length === 0 ? (
                    <div className="p-8 text-center">
                      <BellOff size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--text-secondary)' }} />
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Sin alertas recientes</p>
                    </div>
                  ) : (notifications || []).map(notif => (
                    <div key={notif.id}
                      onClick={() => markNotificationRead(notif.id)}
                      className="p-3 cursor-pointer border-b last:border-b-0 transition-colors"
                      style={{
                        borderColor: 'var(--panel-border)',
                        background: notif.read ? 'transparent' : 'rgba(239,83,80,0.05)',
                      }}>
                      <div className="flex items-start gap-2">
                        {!notif.read && <div className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: '#ef5350' }} />}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            ❌ {notif.tenantName} intentó subir data
                          </p>
                          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                            Plantilla: {notif.templateName} · Asesor: {notif.asesor}
                          </p>
                          {notif.errors?.[0] && (
                            <p className="text-[11px] mt-0.5 line-clamp-1" style={{ color: '#ef5350' }}>{notif.errors[0]}</p>
                          )}
                          <p className="text-[10px] mt-1" style={{ color: 'var(--text-secondary)' }}>
                            {notif.timestamp ? new Date(notif.timestamp).toLocaleString('es-VE', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit'}) : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button onClick={() => navigate('/')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            style={{ background: 'var(--panel-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-secondary)' }}>
            <LayoutDashboard size={16} /> Panel Operativo
          </button>
        </div>
      </header>

      <main className="p-6 max-w-screen-xl mx-auto space-y-6">

        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Colegios', val: stats.total, icon: '🏫', color: 'var(--accent-color)', filter: 'all' },
            { label: 'Completados', val: stats.completed, icon: '✅', color: '#00897b', filter: 'completed' },
            { label: 'En Proceso', val: stats.inProgress, icon: '⚙️', color: '#2196f3', filter: 'all' },
            { label: 'Data Recibida', val: stats.withData, icon: '📊', color: '#00bcd4', filter: 'all' },
            { label: 'Pendientes Data', val: stats.pendingData, icon: '📂', color: '#f59e0b', filter: 'nodata' },
            { label: `Sin contacto +${followUpDays}d`, val: stats.noContact, icon: '🔕', color: '#ef5350', filter: 'nocontact' },
          ].map((k, i) => (
            <button key={i} onClick={() => setFilterStatus(k.filter)}
              className="glass-panel p-4 text-left transition-all hover:scale-[1.02] rounded-xl"
              style={{ border: filterStatus === k.filter && k.filter !== 'all' ? `1px solid ${k.color}` : '1px solid var(--panel-border)' }}>
              <div className="text-xl mb-1">{k.icon}</div>
              <div className="text-2xl font-bold" style={{ color: k.color }}>{k.val}</div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{k.label}</div>
            </button>
          ))}
        </div>

        {/* ── Gestión de Asesores ── */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-sm flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Users size={16} style={{ color: 'var(--accent-color)' }} /> Asesores de Onboarding
            </h2>
            <button onClick={() => setShowAddAdvisor(!showAddAdvisor)}
              className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg text-white transition-colors"
              style={{ background: 'var(--accent-color)' }}>
              <UserPlus size={14} /> Añadir Asesor
            </button>
          </div>

          {showAddAdvisor && (
            <div className="flex gap-2 mb-4 p-3 rounded-xl" style={{ background: 'rgba(33,150,243,0.06)', border: '1px solid rgba(33,150,243,0.15)' }}>
              <input value={newAdvisorName} onChange={e => setNewAdvisorName(e.target.value)}
                placeholder="Nombre del asesor..."
                className="flex-1 text-sm px-3 py-2 rounded-lg outline-none"
                style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }} />
              <input value={newAdvisorEmail} onChange={e => setNewAdvisorEmail(e.target.value)}
                placeholder="correo@akdemia.com (opcional)"
                className="flex-1 text-sm px-3 py-2 rounded-lg outline-none"
                style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }} />
              <button onClick={addAdvisor} className="px-4 py-2 rounded-lg text-sm font-bold text-white"
                style={{ background: 'var(--status-completed)' }}>Añadir</button>
              <button onClick={() => setShowAddAdvisor(false)} className="px-3 py-2 rounded-lg"
                style={{ color: 'var(--text-secondary)' }}><X size={16} /></button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {(settings?.pms || []).map((pm, i) => {
              const count = tenants.filter(t => t.pm === pm).length;
              return (
                <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-xl"
                  style={{ background: 'rgba(33,150,243,0.08)', border: '1px solid rgba(33,150,243,0.15)' }}>
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: 'var(--accent-color)' }}>
                    {pm.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{pm}</p>
                    <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{count} colegio{count !== 1 ? 's' : ''}</p>
                  </div>
                  <button onClick={() => removeAdvisor(pm)} className="ml-1 opacity-40 hover:opacity-100 transition-opacity"
                    style={{ color: '#ef5350' }}><X size={13} /></button>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Tabla de Colegios ── */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
            <h2 className="font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              🏫 Estado de Colegios
              <span className="text-xs font-normal px-2 py-0.5 rounded-full" style={{ background: 'rgba(33,150,243,0.1)', color: 'var(--accent-color)' }}>
                {filtered.length} de {tenants.length}
              </span>
            </h2>
            <div className="flex gap-2 flex-wrap">
              {/* Búsqueda */}
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Buscar colegio o asesor..."
                  className="text-sm pl-8 pr-3 py-2 rounded-lg outline-none w-52"
                  style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }} />
              </div>
              {/* Filtros */}
              {[
                { id: 'all', label: 'Todos' },
                { id: 'completed', label: '✅ Completados' },
                { id: 'nodata', label: '📂 Sin data' },
                { id: 'nocontact', label: '🔕 Sin contacto' },
                { id: 'risk', label: '⚠️ En riesgo' },
              ].map(f => (
                <button key={f.id} onClick={() => setFilterStatus(f.id)}
                  className="text-xs px-3 py-2 rounded-lg font-medium transition-all"
                  style={{
                    background: filterStatus === f.id ? 'var(--accent-color)' : 'var(--input-bg)',
                    color: filterStatus === f.id ? 'white' : 'var(--text-secondary)',
                    border: '1px solid var(--panel-border)',
                  }}>{f.label}</button>
              ))}
            </div>
          </div>

          {/* Tabla */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--panel-border)' }}>
                  {['Colegio', 'Asesor', 'Etapa', 'Progreso', 'Data', 'Última Solicitud Data', 'Último Contacto', 'Acciones'].map(h => (
                    <th key={h} className="text-left py-2 px-3 text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-secondary)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const lastContact = t.lastContactDate || t.emailSentAt_data || t.emailSentAt_kickoff || t.emailSentAt_encuesta;
                  const lastDataRequest = t.emailSentAt_data;
                  const contactDays = daysSince(lastContact);
                  const lastUpl = t.uploads?.[0];

                  return (
                    <tr key={t.id}
                      className="cursor-pointer transition-colors"
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--table-row-hover)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      onClick={() => navigate(`/colegios/${t.id}`)}>

                      {/* Colegio */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                            style={{ background: 'linear-gradient(135deg, var(--accent-color), var(--accent-secondary))' }}>
                            {t.name?.charAt(0) || '?'}
                          </div>
                          <div>
                            <p className="font-semibold text-xs leading-tight" style={{ color: 'var(--text-primary)' }}>{t.name}</p>
                            <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{t.students?.toLocaleString() || 0} estudiantes</p>
                          </div>
                        </div>
                      </td>

                      {/* Asesor */}
                      <td className="py-3 px-3">
                        <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{t.pm || '—'}</span>
                      </td>

                      {/* Etapa */}
                      <td className="py-3 px-3">
                        <StageBadge progress={t.overallProgress || 0} />
                      </td>

                      {/* Progreso */}
                      <td className="py-3 px-3 w-28">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--panel-border)' }}>
                            <div className="h-full rounded-full transition-all"
                              style={{
                                width: `${t.overallProgress || 0}%`,
                                background: t.overallProgress >= 100 ? '#00897b' : t.overallProgress >= 50 ? '#2196f3' : '#f59e0b'
                              }} />
                          </div>
                          <span className="text-[11px] font-bold shrink-0" style={{ color: 'var(--text-secondary)' }}>
                            {t.overallProgress || 0}%
                          </span>
                        </div>
                      </td>

                      {/* Data */}
                      <td className="py-3 px-3">
                        <div className="flex flex-col gap-0.5">
                          <DataBadge uploads={t.uploads} />
                          {lastUpl && (
                            <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                              {new Date(lastUpl.uploadedAt).toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Última solicitud data */}
                      <td className="py-3 px-3">
                        {lastDataRequest ? (
                          <div>
                            <span className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                              <Mail size={10} />
                              {new Date(lastDataRequest).toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </span>
                            <span className="text-[10px]" style={{ color: '#8bafc4' }}>
                              Hace {daysSince(lastDataRequest)}d
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>—</span>
                        )}
                      </td>

                      {/* Último contacto */}
                      <td className="py-3 px-3">
                        <HealthDot days={contactDays} threshold={followUpDays} />
                        {lastContact && (
                          <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {new Date(lastContact).toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })}
                          </p>
                        )}
                      </td>

                      {/* Acciones */}
                      <td className="py-3 px-3">
                        <button
                          onClick={e => { e.stopPropagation(); navigate(`/colegios/${t.id}`); }}
                          className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg transition-colors"
                          style={{ background: 'rgba(33,150,243,0.1)', color: 'var(--accent-color)', border: '1px solid rgba(33,150,243,0.2)' }}>
                          Ver <ChevronRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-12 text-center">
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No se encontraron colegios con esos filtros.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
