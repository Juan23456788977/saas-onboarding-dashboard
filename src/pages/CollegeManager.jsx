import React, { useContext, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import {
  Search, Upload, Download, ChevronRight, CheckCircle, Clock, AlertCircle,
  Filter, BarChart2, Users, TrendingUp, Plus, RefreshCw, ExternalLink
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

const STATUS_CONFIG = {
  completed: { label: 'Completado', color: 'text-emerald-400', bg: 'bg-emerald-500/20 border-emerald-500/30', dot: 'bg-emerald-500' },
  in_progress: { label: 'En Progreso', color: 'text-accent-color', bg: 'bg-accent-color/20 border-accent-color/30', dot: 'bg-accent-color' },
  pending: { label: 'Pendiente', color: 'text-text-secondary', bg: 'bg-panel-bg border-panel-border', dot: 'bg-gray-500' },
  blocked: { label: 'Bloqueado', color: 'text-red-400', bg: 'bg-red-500/20 border-red-500/30', dot: 'bg-red-500' },
};

const COLORS = ['#48b3e8', '#83cdae', '#f59e0b', '#ef4444', '#8b5cf6'];

const CollegeManager = () => {
  const { tenants, addTenant, settings } = useContext(AppContext);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'grid'
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');

  // Compute status for each tenant — null-safe
  const getCollegeStatus = (tenant) => {
    if (!tenant?.steps?.length) return 'pending';
    if (tenant.overallProgress === 100) return 'completed';
    const inProg = tenant.steps.some(s => s.status === 'in_progress');
    if (inProg) return 'in_progress';
    const completed = tenant.steps.filter(s => s.status === 'completed').length;
    if (completed === 0) return 'pending';
    return 'in_progress';
  };

  const filtered = tenants
    .filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || (t.email || '').toLowerCase().includes(search.toLowerCase()))
    .filter(t => filterStatus === 'all' || getCollegeStatus(t) === filterStatus)
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'progress') return b.overallProgress - a.overallProgress;
      if (sortBy === 'students') return (b.students || 0) - (a.students || 0);
      return 0;
    });

  // Stats
  const totalCompleted = tenants.filter(t => t.overallProgress === 100).length;
  const totalInProgress = tenants.filter(t => getCollegeStatus(t) === 'in_progress').length;
  const totalPending = tenants.filter(t => getCollegeStatus(t) === 'pending').length;
  const avgProgress = Math.round(tenants.reduce((acc, t) => acc + t.overallProgress, 0) / Math.max(tenants.length, 1));
  const totalStudents = tenants.reduce((acc, t) => acc + (t.students || 0), 0);

  // Chart data
  const statusChartData = [
    { name: 'Completados', value: totalCompleted },
    { name: 'En Progreso', value: totalInProgress },
    { name: 'Pendientes', value: totalPending },
  ].filter(d => d.value > 0);

  const progressChartData = filtered.slice(0, 10).map(t => ({
    name: (t.name || '').split(' ').slice(0, 2).join(' '),
    progreso: t.overallProgress,
  }));

  // CSV/JSON Import
  const handleImport = () => {
    setImportError('');
    setImportSuccess('');
    try {
      const lines = importText.trim().split('\n');
      if (lines.length < 2) throw new Error('El archivo debe tener al menos una fila de datos además del encabezado.');
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const nameIdx = headers.findIndex(h => h.toLowerCase().includes('nombre') || h.toLowerCase().includes('colegio') || h.toLowerCase().includes('name'));
      const emailIdx = headers.findIndex(h => h.toLowerCase().includes('correo') || h.toLowerCase().includes('email'));
      const pmIdx = headers.findIndex(h => h.toLowerCase().includes('asesor') || h.toLowerCase().includes('pm'));
      const studentsIdx = headers.findIndex(h => h.toLowerCase().includes('estudiante') || h.toLowerCase().includes('student') || h.toLowerCase().includes('alumno'));

      if (nameIdx === -1) throw new Error('No se encontró columna "Nombre" o "Colegio" en el archivo CSV.');

      let imported = 0;
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const cols = lines[i].split(',').map(c => c.trim().replace(/"/g, ''));
        const name = cols[nameIdx];
        if (!name) continue;
        const exists = tenants.find(t => t.name.toLowerCase() === name.toLowerCase());
        if (!exists) {
          addTenant(
            name,
            studentsIdx !== -1 ? (parseInt(cols[studentsIdx]) || 0) : 0,
            pmIdx !== -1 ? cols[pmIdx] : settings?.pms?.[0] || 'Sin Asignar'
          );
          imported++;
        }
      }
      setImportSuccess(`✅ ${imported} colegio(s) importado(s) correctamente. ${lines.length - 1 - imported} ya existían.`);
      setImportText('');
    } catch (e) {
      setImportError(`❌ Error: ${e.message}`);
    }
  };

  const handleExport = () => {
    const headers = ['ID', 'Nombre', 'Correo', 'Asesor', 'Estudiantes', 'Progreso (%)', 'Estado'];
    const rows = tenants.map(t => [
      t.id, `"${t.name}"`, t.email || '', t.pm || '', t.students || 0, t.overallProgress, getCollegeStatus(t)
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'colegios_akdemia.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-bg-color font-sans text-text-primary">
      <header className="sticky top-0 z-20 px-6 py-4 border-b border-panel-border bg-bg-surface/90 backdrop-blur-md shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Gestión de Colegios</h1>
            <p className="text-sm text-text-secondary">Vista completa del portafolio de implementación Akdemia</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleExport} className="flex items-center gap-2 text-sm bg-panel-bg border border-panel-border hover:bg-sidebar-item-hover text-white px-4 py-2 rounded-lg transition-colors">
              <Download size={15}/> Exportar CSV
            </button>
            <button onClick={() => setShowImportModal(true)} className="flex items-center gap-2 text-sm bg-accent-color hover:bg-accent-hover text-white px-4 py-2 rounded-lg transition-colors">
              <Upload size={15}/> Importar Lista
            </button>
          </div>
        </div>
      </header>

      <main className="p-6 max-w-7xl mx-auto space-y-6">

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Total Colegios', value: tenants.length, icon: <Users size={18}/>, color: 'text-accent-color' },
            { label: 'Completados', value: totalCompleted, icon: <CheckCircle size={18}/>, color: 'text-emerald-400' },
            { label: 'En Progreso', value: totalInProgress, icon: <Clock size={18}/>, color: 'text-blue-400' },
            { label: 'Pendientes', value: totalPending, icon: <AlertCircle size={18}/>, color: 'text-yellow-400' },
            { label: 'Promedio %', value: `${avgProgress}%`, icon: <TrendingUp size={18}/>, color: 'text-purple-400' },
          ].map((kpi, i) => (
            <div key={i} className="glass-panel p-4 flex items-center gap-3">
              <div className={`${kpi.color}`}>{kpi.icon}</div>
              <div>
                <p className="text-xs text-text-secondary">{kpi.label}</p>
                <p className="text-xl font-black text-white">{kpi.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Charts clickeables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel p-6">
            <h3 className="font-bold mb-4 text-white">Distribución por Estado</h3>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={statusChartData} cx="50%" cy="50%" outerRadius={70} dataKey="value" onClick={(d) => setFilterStatus(d.name === 'Completados' ? 'completed' : d.name === 'En Progreso' ? 'in_progress' : 'pending')}>
                  {statusChartData.map((_, i) => <Cell key={i} fill={COLORS[i]} cursor="pointer"/>)}
                </Pie>
                <Tooltip contentStyle={{ background: '#0d1826', border: '1px solid #1e2d3d', color: '#fff', borderRadius: '8px' }} />
                <Legend formatter={(v) => <span className="text-xs text-text-secondary">{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
            <p className="text-xs text-center text-text-secondary mt-2">Haz clic en una porción para filtrar la tabla</p>
          </div>

          <div className="glass-panel p-6">
            <h3 className="font-bold mb-4 text-white">Progreso por Colegio (Top 10)</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={progressChartData} onClick={(d) => {
                if (d?.activePayload) {
                  const name = d.activePayload[0]?.payload?.name;
                  const t = tenants.find(te => te.name && te.name.startsWith(name.split(' ')[0]));
                  if (t) navigate(`/colegios/${t.id}`);
                }
              }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d"/>
                <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 9 }} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 9 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ background: '#0d1826', border: '1px solid #1e2d3d', color: '#fff', borderRadius: '8px' }} cursor={{ fill: 'rgba(72,179,232,0.1)' }}/>
                <Bar dataKey="progreso" fill="#48b3e8" radius={[4, 4, 0, 0]} cursor="pointer">
                  {progressChartData.map((e, i) => <Cell key={i} fill={e.progreso === 100 ? '#10b981' : e.progreso > 50 ? '#48b3e8' : '#f59e0b'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-center text-text-secondary mt-2">Haz clic en una barra para ver el detalle del colegio</p>
          </div>
        </div>

        {/* Filtros y búsqueda */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-48 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"/>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar colegio por nombre o correo..." className="w-full bg-panel-bg border border-panel-border rounded-lg pl-9 pr-4 py-2 text-sm text-white outline-none focus:border-accent-color"/>
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="bg-panel-bg border border-panel-border rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-color">
            <option value="all">Todos los estados</option>
            <option value="completed">Completados</option>
            <option value="in_progress">En Progreso</option>
            <option value="pending">Pendientes</option>
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="bg-panel-bg border border-panel-border rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-accent-color">
            <option value="name">Ordenar: Nombre</option>
            <option value="progress">Ordenar: Progreso</option>
            <option value="students">Ordenar: Estudiantes</option>
          </select>
          {filterStatus !== 'all' && (
            <button onClick={() => setFilterStatus('all')} className="text-xs text-accent-color hover:underline flex items-center gap-1"><RefreshCw size={12}/> Limpiar filtro</button>
          )}
          <span className="text-xs text-text-secondary ml-auto">{filtered.length} resultados</span>
        </div>

        {/* Tabla de Colegios */}
        <div className="glass-panel overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-panel-border bg-black/20">
                <th className="text-left px-5 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Institución</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Asesor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Estado</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Progreso</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Etapas</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">Estudiantes</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-panel-border">
              {filtered.map(tenant => {
                const status = getCollegeStatus(tenant);
                const sc = STATUS_CONFIG[status];
                const completedSteps = (tenant.steps || []).filter(s => s.status === 'completed').length;
                const totalSteps = (tenant.steps || []).length;
                return (
                  <tr key={tenant.id} className="hover:bg-white/5 transition-colors group cursor-pointer" onClick={() => navigate(`/colegios/${tenant.id}`)}>
                    <td className="px-5 py-4">
                      <div>
                        <p className="font-semibold text-white group-hover:text-accent-color transition-colors">{tenant.name}</p>
                        <p className="text-xs text-text-secondary">{tenant.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-text-primary">{tenant.pm || '—'}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold border flex items-center gap-1.5 w-fit ${sc.bg} ${sc.color}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${sc.dot}`}></div>
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-black/40 rounded-full overflow-hidden border border-panel-border">
                          <div className="h-full rounded-full transition-all" style={{ width: `${tenant.overallProgress}%`, background: tenant.overallProgress === 100 ? '#10b981' : tenant.overallProgress > 50 ? '#48b3e8' : '#f59e0b' }}></div>
                        </div>
                        <span className="text-xs font-bold text-white">{tenant.overallProgress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-text-primary">{completedSteps} / {totalSteps}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-text-primary">{tenant.students || '—'}</span>
                    </td>
                    <td className="px-4 py-4">
                      <button className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs text-accent-color hover:underline">
                        Ver detalle <ChevronRight size={14}/>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-text-secondary">
                    <Users size={32} className="mx-auto mb-3 opacity-30"/>
                    <p>No se encontraron colegios con los filtros actuales.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-xl p-8 space-y-5 shadow-2xl border border-panel-border">
            <h2 className="text-xl font-bold text-white">Importar Lista de Colegios</h2>
            <div className="bg-accent-color/10 border border-accent-color/30 p-4 rounded-xl text-sm text-accent-color space-y-1">
              <p className="font-bold">Formato CSV requerido:</p>
              <code className="text-xs block bg-black/30 p-2 rounded font-mono">Nombre,Correo,Asesor,Estudiantes</code>
              <code className="text-xs block bg-black/30 p-2 rounded font-mono">UE Ejemplo,info@ej.edu,Juan Cortez,450</code>
            </div>
            <textarea
              rows={8}
              value={importText}
              onChange={e => { setImportText(e.target.value); setImportError(''); setImportSuccess(''); }}
              placeholder="Pega aquí el contenido del CSV..."
              className="w-full bg-panel-bg border border-panel-border rounded-lg p-3 text-sm text-white outline-none focus:border-accent-color font-mono resize-none"
            />
            {importError && <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 p-3 rounded-lg">{importError}</div>}
            {importSuccess && <div className="text-emerald-400 text-sm bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-lg">{importSuccess}</div>}
            <div className="flex gap-3">
              <button onClick={() => { setShowImportModal(false); setImportText(''); setImportError(''); setImportSuccess(''); }} className="flex-1 bg-panel-bg border border-panel-border hover:bg-sidebar-item-hover text-white py-2 rounded-lg text-sm transition-colors">Cancelar</button>
              <button onClick={handleImport} className="flex-1 bg-accent-color hover:bg-accent-hover text-white py-2 rounded-lg text-sm font-bold transition-colors">Importar Colegios</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollegeManager;
