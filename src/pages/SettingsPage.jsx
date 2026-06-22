import React, { useState, useContext, useRef } from 'react';
import { AppContext } from '../context/AppContext';
import {
  Plus, X, Save, ChevronDown, FileSpreadsheet, Link2,
  CheckCircle2, AlertTriangle, Sliders, Mail, Users,
  GripVertical, Eye, EyeOff, Trash2, Copy, Download,
  Clock, Shield, Zap, BookOpen, Star, Settings2
} from 'lucide-react';

// ─── Tipos de columna disponibles ────────────────────────────────────────────
const COL_TYPES = [
  { value: 'Texto',        label: 'Texto libre',          icon: '📝', validator: null },
  { value: 'Número',       label: 'Número',               icon: '🔢', validator: null },
  { value: 'Email',        label: 'Correo electrónico',   icon: '📧', validator: 'email_opcional' },
  { value: 'Fecha',        label: 'Fecha (AAAA-MM-DD)',   icon: '📅', validator: 'fecha',
    hint: 'Formato obligatorio: AAAA-MM-DD', example: '2006-06-15' },
  { value: 'Cédula',       label: 'Cédula (V/E/P-XXX)',   icon: '🪪', validator: 'cedula',
    hint: 'Formato: V-XXXXXXXX / E-XXXXXXXX / P-XXXXXXXX', example: 'V-12345678' },
  { value: 'Lista (Si/No)', label: 'Sí / No',             icon: '☑️', validator: 'si_no',
    hint: "Solo 'Sí' o 'No'", example: 'Sí' },
  { value: 'Lista',        label: 'Lista personalizada',  icon: '📋', validator: null },
  { value: 'Género',       label: 'Género (m/f)',         icon: '⚧', validator: 'genero',
    hint: "Solo 'm' o 'f' en minúscula", example: 'm' },
];

const TEMPLATE_TYPES = [
  { value: 'estudiantes',    label: 'Estudiantes',     icon: '🎓', color: '#3b82f6' },
  { value: 'representantes', label: 'Representantes',  icon: '👨‍👩‍👧', color: '#8b5cf6' },
  { value: 'historica',      label: 'Histórica',       icon: '📚', color: '#f59e0b' },
  { value: 'competencias',   label: 'Competencias',    icon: '🏆', color: '#10b981' },
  { value: 'servicios',      label: 'Servicios',       icon: '💰', color: '#ef4444' },
  { value: 'docentes',       label: 'Docentes',        icon: '👩‍🏫', color: '#06b6d4' },
  { value: 'otro',           label: 'Otro',            icon: '📄', color: '#6b7280' },
];

// ─── Plantilla nueva por defecto ─────────────────────────────────────────────
const defaultNewTemplate = (idx) => ({
  id: `tpl-${Date.now()}-${idx}`,
  name: `Nueva Plantilla ${idx}`,
  type: 'estudiantes',
  description: '',
  createdAt: new Date().toISOString(),
  createdBy: 'Admin',
  sampleFileUrl: null,
  sampleFileName: null,
  columns: [
    { name: 'Cédula de Identidad', type: 'Cédula', required: true,
      formatValidator: 'cedula',
      formatHint: 'Formato: V-XXXXXXXX / E-XXXXXXXX / P-XXXXXXXX',
      formatExample: 'V-12345678' }
  ]
});

// ─── Sub-componente: Badge de validador ──────────────────────────────────────
const ValidatorBadge = ({ validator }) => {
  if (!validator) return null;
  const map = {
    cedula: { label: 'Cédula', color: '#3b82f6' },
    si_no: { label: 'Sí/No', color: '#10b981' },
    genero: { label: 'Género m/f', color: '#8b5cf6' },
    fecha: { label: 'Fecha AAAA-MM-DD', color: '#f59e0b' },
    email_opcional: { label: 'Email', color: '#06b6d4' },
  };
  const info = map[validator];
  if (!info) return null;
  return (
    <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold"
      style={{ background: `${info.color}22`, color: info.color, border: `1px solid ${info.color}44` }}>
      ✓ {info.label}
    </span>
  );
};

// ─── Sub-componente: Fila de columna ─────────────────────────────────────────
const ColumnRow = ({ col, idx, onUpdate, onDelete }) => {
  const [expanded, setExpanded] = useState(false);
  const typeInfo = COL_TYPES.find(t => t.value === col.type) || COL_TYPES[0];

  return (
    <div className="rounded-xl transition-all"
      style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--panel-border)' }}>
      <div className="flex items-center gap-2 px-3 py-2">
        <GripVertical size={14} style={{ color: 'var(--text-secondary)', cursor: 'grab', flexShrink: 0 }} />

        {/* Required toggle */}
        <button
          title={col.required ? 'Requerida (clic para opcional)' : 'Opcional (clic para requerida)'}
          onClick={() => onUpdate({ required: !col.required })}
          className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all"
          style={{ background: col.required ? 'rgba(59,130,246,0.2)' : 'rgba(255,255,255,0.05)',
                   color: col.required ? '#3b82f6' : 'var(--text-secondary)',
                   border: col.required ? '1px solid rgba(59,130,246,0.4)' : '1px solid var(--panel-border)' }}>
          <Star size={9} fill={col.required ? '#3b82f6' : 'transparent'} />
        </button>

        {/* Nombre */}
        <input
          value={col.name}
          onChange={e => onUpdate({ name: e.target.value })}
          placeholder="Nombre de columna..."
          className="flex-1 text-xs bg-transparent outline-none min-w-0"
          style={{ color: 'var(--text-primary)' }}
        />

        <ValidatorBadge validator={col.formatValidator} />

        {/* Tipo */}
        <div className="relative shrink-0">
          <select
            value={col.type}
            onChange={e => {
              const t = COL_TYPES.find(x => x.value === e.target.value);
              onUpdate({
                type: e.target.value,
                formatValidator: t?.validator || null,
                formatHint: t?.hint || null,
                formatExample: t?.example || null,
              });
            }}
            className="text-[10px] appearance-none pr-5 pl-2 py-1 rounded-lg outline-none"
            style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)',
                     color: 'var(--text-secondary)', minWidth: 90 }}>
            {COL_TYPES.map(t => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}
          </select>
          <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-secondary)' }} />
        </div>

        <button onClick={() => setExpanded(!expanded)}
          className="p-1 rounded transition-colors hover:bg-white/10"
          style={{ color: 'var(--text-secondary)' }}>
          {expanded ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
        <button onClick={onDelete}
          className="p-1 rounded transition-colors hover:bg-red-500/20"
          style={{ color: 'var(--status-delayed)' }}>
          <Trash2 size={12} />
        </button>
      </div>

      {expanded && (
        <div className="px-10 pb-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                Hint de formato (visible al colegio)
              </label>
              <input value={col.formatHint || ''} onChange={e => onUpdate({ formatHint: e.target.value })}
                placeholder="Ej: Solo letras mayúsculas"
                className="w-full text-[11px] px-2 py-1.5 rounded-lg outline-none"
                style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <label className="text-[10px] font-bold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                Ejemplo de valor correcto
              </label>
              <input value={col.formatExample || ''} onChange={e => onUpdate({ formatExample: e.target.value })}
                placeholder="Ej: V-12345678"
                className="w-full text-[11px] px-2 py-1.5 rounded-lg outline-none"
                style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Sub-componente: Card de plantilla ───────────────────────────────────────
const TemplateCard = ({ tpl, idx, onUpdate, onDelete, uploadSampleFile, currentUser }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColType, setNewColType] = useState('Texto');
  const [newColRequired, setNewColRequired] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  const typeInfo = TEMPLATE_TYPES.find(t => t.value === tpl.type) || TEMPLATE_TYPES[6];

  const addColumn = () => {
    if (!newColName.trim()) return;
    const typeInfo = COL_TYPES.find(t => t.value === newColType);
    const newCol = {
      name: newColName.trim(),
      type: newColType,
      required: newColRequired,
      formatValidator: typeInfo?.validator || null,
      formatHint: typeInfo?.hint || null,
      formatExample: typeInfo?.example || null,
    };
    onUpdate({ columns: [...(tpl.columns || []), newCol] });
    setNewColName('');
  };

  const updateCol = (cIdx, patch) => {
    const cols = [...(tpl.columns || [])];
    cols[cIdx] = { ...cols[cIdx], ...patch };
    onUpdate({ columns: cols });
  };

  const deleteCol = (cIdx) => {
    onUpdate({ columns: (tpl.columns || []).filter((_, i) => i !== cIdx) });
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { downloadUrl, fileName } = await uploadSampleFile(tpl.id, file);
      onUpdate({ sampleFileUrl: downloadUrl, sampleFileName: fileName });
    } catch {
      const reader = new FileReader();
      reader.onload = (e) => onUpdate({ sampleFileUrl: e.target.result, sampleFileName: file.name });
      reader.readAsDataURL(file);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden transition-all"
      style={{ background: 'var(--panel-bg)', border: `1px solid var(--panel-border)`,
               borderLeft: `4px solid ${typeInfo.color}` }}>

      {/* ── Header ── */}
      <div className="flex items-center gap-3 p-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
          style={{ background: `${typeInfo.color}22` }}>
          {typeInfo.icon}
        </div>

        <div className="flex-1 min-w-0">
          <input
            value={tpl.name}
            onChange={e => onUpdate({ name: e.target.value })}
            className="font-bold text-sm bg-transparent outline-none border-b border-transparent hover:border-panel-border focus:border-accent-color w-full transition-colors"
            style={{ color: 'var(--text-primary)' }}
            placeholder="Nombre de la plantilla..."
          />
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <select value={tpl.type}
              onChange={e => onUpdate({ type: e.target.value })}
              className="text-[10px] appearance-none rounded px-1.5 py-0.5 outline-none"
              style={{ background: `${typeInfo.color}22`, color: typeInfo.color,
                       border: `1px solid ${typeInfo.color}44` }}>
              {TEMPLATE_TYPES.map(t => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}
            </select>
            <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              {(tpl.columns || []).length} columna(s) · por {tpl.createdBy || currentUser?.name || 'Admin'}
            </span>
            {tpl.sampleFileUrl && (
              <span className="text-[10px] flex items-center gap-1" style={{ color: '#10b981' }}>
                <CheckCircle2 size={9} /> Muestra lista
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: 'var(--text-secondary)' }}>
            <ChevronDown size={16} className={`transition-transform ${collapsed ? '-rotate-90' : ''}`} />
          </button>
          <button onClick={onDelete}
            className="p-2 rounded-lg transition-colors hover:bg-red-500/20"
            style={{ color: 'var(--status-delayed)' }}>
            <X size={16} />
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="px-4 pb-4 space-y-4">
          {/* Descripción */}
          <input
            value={tpl.description || ''}
            onChange={e => onUpdate({ description: e.target.value })}
            placeholder="Descripción opcional de esta plantilla..."
            className="w-full text-xs px-3 py-2 rounded-lg outline-none"
            style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)',
                     color: 'var(--text-secondary)' }}
          />

          {/* ── Lista de columnas ── */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-bold flex items-center gap-1.5"
                style={{ color: 'var(--accent-color)' }}>
                <BookOpen size={11} /> COLUMNAS REQUERIDAS
                <span className="px-1.5 py-0.5 rounded-full text-[9px]"
                  style={{ background: 'rgba(33,150,243,0.12)', color: 'var(--accent-color)' }}>
                  ★ = obligatoria
                </span>
              </p>
            </div>
            <div className="space-y-1.5">
              {(tpl.columns || []).map((col, cIdx) => (
                <ColumnRow
                  key={cIdx} col={col} idx={cIdx}
                  onUpdate={patch => updateCol(cIdx, patch)}
                  onDelete={() => deleteCol(cIdx)}
                />
              ))}
              {!(tpl.columns?.length) && (
                <p className="text-xs text-center py-4" style={{ color: 'var(--text-secondary)' }}>
                  Sin columnas. Añade una abajo.
                </p>
              )}
            </div>

            {/* Agregar columna */}
            <div className="flex gap-2 mt-2 items-center">
              <input
                value={newColName}
                onChange={e => setNewColName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addColumn()}
                placeholder="Nombre de columna..."
                className="flex-1 text-xs px-3 py-2 rounded-lg outline-none"
                style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }}
              />
              <div className="relative shrink-0">
                <select value={newColType} onChange={e => setNewColType(e.target.value)}
                  className="text-[11px] appearance-none pl-2 pr-6 py-2 rounded-lg outline-none"
                  style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)',
                           color: 'var(--text-secondary)', minWidth: 110 }}>
                  {COL_TYPES.map(t => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}
                </select>
                <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-secondary)' }} />
              </div>
              <label className="flex items-center gap-1 text-[11px] shrink-0 cursor-pointer select-none"
                style={{ color: 'var(--text-secondary)' }}>
                <input type="checkbox" checked={newColRequired} onChange={e => setNewColRequired(e.target.checked)}
                  className="w-3 h-3 accent-blue-500" />
                Req.
              </label>
              <button onClick={addColumn}
                className="shrink-0 flex items-center gap-1 text-xs px-3 py-2 rounded-lg font-bold text-white transition-colors"
                style={{ background: 'var(--accent-color)' }}>
                <Plus size={12} /> Agregar
              </button>
            </div>
          </div>

          {/* ── Archivo de muestra ── */}
          <div className="pt-3" style={{ borderTop: '1px solid var(--panel-border)' }}>
            <p className="text-[11px] font-bold mb-2 flex items-center gap-1.5"
              style={{ color: 'var(--accent-color)' }}>
              <FileSpreadsheet size={11} /> PLANTILLA DE MUESTRA — DESCARGABLE POR EL COLEGIO
            </p>

            {tpl.sampleFileUrl ? (
              <div className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <CheckCircle2 size={16} style={{ color: '#10b981', flexShrink: 0 }} />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold truncate" style={{ color: '#10b981' }}>
                    {tpl.sampleFileName || 'Archivo configurado'}
                  </p>
                  <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                    Los colegios pueden descargarlo desde su portal
                  </p>
                </div>
                <a href={tpl.sampleFileUrl} target="_blank" rel="noreferrer"
                  className="text-[11px] px-3 py-1.5 rounded-lg font-bold transition-colors"
                  style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>
                  <Download size={12} />
                </a>
                <button onClick={() => onUpdate({ sampleFileUrl: null, sampleFileName: null })}
                  className="text-[11px] px-2 py-1.5 rounded-lg transition-colors hover:bg-red-500/10"
                  style={{ color: 'var(--status-delayed)' }}>
                  <Trash2 size={12} />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {/* URL directa */}
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Link2 size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--text-secondary)' }} />
                    <input id={`sf_url_${tpl.id}`} type="text"
                      placeholder="URL de Google Drive, Dropbox o cualquier enlace..."
                      className="w-full text-[11px] pl-7 pr-2 py-2 rounded-lg outline-none"
                      style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)',
                               color: 'var(--text-primary)' }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          const url = e.target.value.trim();
                          if (url) { onUpdate({ sampleFileUrl: url, sampleFileName: 'plantilla-muestra.xlsx' }); e.target.value = ''; }
                        }
                      }}
                    />
                  </div>
                  <button
                    onClick={() => {
                      const inp = document.getElementById(`sf_url_${tpl.id}`);
                      const url = inp?.value?.trim();
                      if (url) { onUpdate({ sampleFileUrl: url, sampleFileName: 'plantilla-muestra.xlsx' }); inp.value = ''; }
                    }}
                    className="flex items-center gap-1 text-[11px] px-3 py-2 rounded-lg font-bold text-white shrink-0"
                    style={{ background: 'var(--accent-color)' }}>
                    <Link2 size={11} /> URL
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="h-px flex-1" style={{ background: 'var(--panel-border)' }} />
                  <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>o sube el archivo</span>
                  <div className="h-px flex-1" style={{ background: 'var(--panel-border)' }} />
                </div>

                <label className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl cursor-pointer transition-all hover:opacity-80"
                  style={{ border: '2px dashed var(--panel-border)', color: 'var(--text-secondary)',
                           background: uploading ? 'rgba(33,150,243,0.04)' : 'transparent' }}>
                  <FileSpreadsheet size={15} style={{ color: 'var(--accent-color)' }} />
                  <span className="text-[11px] font-medium">
                    {uploading ? '⏳ Subiendo a Firebase Storage...' : 'Subir archivo (.xlsx / .csv / .pdf)'}
                  </span>
                  <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.pdf" className="hidden"
                    onChange={e => { const f = e.target.files[0]; if (f) handleFileUpload(f); e.target.value = ''; }} />
                </label>
                <p className="text-[10px] text-center" style={{ color: 'var(--text-secondary)' }}>
                  💡 El colegio lo puede descargar desde su portal cuando recibe la solicitud de data
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Página principal de Settings ────────────────────────────────────────────
const SettingsPage = () => {
  const { settings, updateSettings, uploadSampleFile, currentUser, theme, toggleTheme } = useContext(AppContext);

  const [localSettings, setLocalSettings] = useState(() => ({
    ...settings,
    templates: (settings?.templates || []).map(t => ({ ...t })),
    pms: [...(settings?.pms || [])],
    emailTemplates: { ...(settings?.emailTemplates || {}) },
    diasRiesgo: settings?.diasRiesgo ?? 7,
    diasSeguimiento: settings?.diasSeguimiento ?? 14,
  }));

  const [activeTab, setActiveTab] = useState('templates');
  const [newPmName, setNewPmName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg('');
    try {
      await updateSettings(localSettings);
      setSaveMsg('✅ Configuración guardada correctamente');
    } catch {
      setSaveMsg('❌ Error al guardar. Intenta de nuevo.');
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(''), 4000);
    }
  };

  const addTemplate = () => {
    const idx = (localSettings.templates?.length || 0) + 1;
    const newTpl = {
      ...defaultNewTemplate(idx),
      createdBy: currentUser?.name || 'Admin',
    };
    setLocalSettings(prev => ({ ...prev, templates: [...(prev.templates || []), newTpl] }));
  };

  const updateTemplate = (tIdx, patch) => {
    setLocalSettings(prev => {
      const templates = [...(prev.templates || [])];
      templates[tIdx] = { ...templates[tIdx], ...patch };
      return { ...prev, templates };
    });
  };

  const deleteTemplate = (tIdx) => {
    setLocalSettings(prev => ({
      ...prev,
      templates: (prev.templates || []).filter((_, i) => i !== tIdx)
    }));
  };

  const duplicateTemplate = (tIdx) => {
    const original = localSettings.templates[tIdx];
    const copy = {
      ...original,
      id: `tpl-${Date.now()}`,
      name: `${original.name} (copia)`,
      createdAt: new Date().toISOString(),
    };
    setLocalSettings(prev => {
      const templates = [...(prev.templates || [])];
      templates.splice(tIdx + 1, 0, copy);
      return { ...prev, templates };
    });
  };

  const TABS = [
    { id: 'templates', label: 'Plantillas de Data', icon: <FileSpreadsheet size={15} /> },
    { id: 'time',      label: 'Umbrales de Tiempo', icon: <Clock size={15} /> },
    { id: 'advisors',  label: 'Asesores',           icon: <Users size={15} /> },
    { id: 'emails',    label: 'Correos Automáticos',icon: <Mail size={15} /> },
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-color)' }}>
      {/* ── Header ── */}
      <header className="sticky top-0 z-20 px-6 py-4 border-b"
        style={{ borderColor: 'var(--panel-border)', background: 'var(--bg-surface)', backdropFilter: 'blur(12px)' }}>
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Settings2 size={18} style={{ color: 'var(--accent-color)' }} />
              Configuración Global
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Visible para CEO y Administrador
            </p>
          </div>
          <div className="flex items-center gap-3">
            {saveMsg && (
              <span className="text-sm font-medium animate-pulse" style={{ color: saveMsg.startsWith('✅') ? '#10b981' : '#ef5350' }}>
                {saveMsg}
              </span>
            )}
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-white transition-all disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)',
                       boxShadow: '0 4px 12px rgba(16,185,129,0.3)' }}>
              <Save size={15} />
              {saving ? 'Guardando...' : 'Guardar Todo'}
            </button>
          </div>
        </div>

        {/* Tab nav */}
        <div className="max-w-5xl mx-auto mt-3 flex gap-1">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: activeTab === tab.id ? 'var(--accent-color)' : 'transparent',
                color: activeTab === tab.id ? '#fff' : 'var(--text-secondary)',
              }}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">

        {/* ═══════════════════════════════════════════════════════
            TAB: PLANTILLAS DE DATA
        ═══════════════════════════════════════════════════════ */}
        {activeTab === 'templates' && (
          <div className="space-y-6">
            {/* Info banner */}
            <div className="rounded-2xl p-4 flex items-start gap-3"
              style={{ background: 'rgba(33,150,243,0.06)', border: '1px solid rgba(33,150,243,0.15)' }}>
              <Zap size={16} style={{ color: 'var(--accent-color)', flexShrink: 0, marginTop: 1 }} />
              <div>
                <p className="text-sm font-bold" style={{ color: 'var(--accent-color)' }}>
                  Cómo funcionan las plantillas
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Cada plantilla define las columnas que el colegio debe tener en su archivo Excel/CSV.
                  Al cargar data, el sistema valida fila por fila según los formatos configurados aquí.
                  El archivo de muestra se publica en el portal del colegio para que lo descarguen.
                </p>
              </div>
            </div>

            {/* Header con botón */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                  Plantillas de Carga de Data
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {localSettings.templates?.length || 0} plantilla(s) configurada(s)
                </p>
              </div>
              <button onClick={addTemplate}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm text-white transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, var(--accent-color), #0d47a1)',
                         boxShadow: '0 4px 12px rgba(33,150,243,0.3)' }}>
                <Plus size={16} /> Nueva Plantilla
              </button>
            </div>

            {/* Lista de plantillas */}
            <div className="space-y-4">
              {(localSettings.templates || []).length === 0 ? (
                <div className="text-center py-16 rounded-2xl"
                  style={{ border: '2px dashed var(--panel-border)', color: 'var(--text-secondary)' }}>
                  <FileSpreadsheet size={40} className="mx-auto mb-3 opacity-30" />
                  <p className="font-medium">Sin plantillas configuradas</p>
                  <p className="text-xs mt-1">Haz clic en "Nueva Plantilla" para empezar</p>
                </div>
              ) : (
                (localSettings.templates || []).map((tpl, tIdx) => (
                  <div key={tpl.id} className="relative group">
                    {/* Botón duplicar */}
                    <button
                      onClick={() => duplicateTemplate(tIdx)}
                      title="Duplicar plantilla"
                      className="absolute -top-2 right-10 z-10 opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1"
                      style={{ background: 'var(--panel-bg)', border: '1px solid var(--panel-border)',
                               color: 'var(--text-secondary)' }}>
                      <Copy size={10} /> Duplicar
                    </button>
                    <TemplateCard
                      tpl={tpl} idx={tIdx}
                      onUpdate={patch => updateTemplate(tIdx, patch)}
                      onDelete={() => deleteTemplate(tIdx)}
                      uploadSampleFile={uploadSampleFile}
                      currentUser={currentUser}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            TAB: UMBRALES DE TIEMPO
        ═══════════════════════════════════════════════════════ */}
        {activeTab === 'time' && (
          <div className="space-y-6">
            <div className="rounded-2xl p-5 flex items-start gap-3"
              style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <Clock size={16} style={{ color: '#f59e0b', flexShrink: 0, marginTop: 1 }} />
              <div>
                <p className="text-sm font-bold" style={{ color: '#f59e0b' }}>Umbrales de Tiempo — Follow-up y Salud del Onboarding</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Configura cuántos días de inactividad determinan si un colegio está <strong>En Riesgo</strong> en el Kanban,
                  y cada cuántos días el asesor de onboarding debe hacer follow-up activo.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Días de riesgo */}
              <div className="glass-panel p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(239,83,80,0.15)' }}>
                    <AlertTriangle size={15} style={{ color: '#ef5350' }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Días de Inactividad — Colegio en Riesgo</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Si un colegio lleva estos días sin actividad, pasa a la columna <em>En Riesgo</em> del Kanban y el KPI de alerta lo contabiliza.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-2">
                    <label className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>Umbral actual</label>
                    <span className="text-3xl font-black" style={{ color: '#ef5350' }}>
                      {localSettings.diasRiesgo}
                      <span className="text-sm font-normal ml-1" style={{ color: 'var(--text-secondary)' }}>días</span>
                    </span>
                  </div>
                  <input type="range" min={1} max={30}
                    value={localSettings.diasRiesgo}
                    onChange={e => setLocalSettings(prev => ({ ...prev, diasRiesgo: parseInt(e.target.value) }))}
                    className="w-full accent-red-500" />
                  <div className="flex justify-between text-[10px] mt-1" style={{ color: 'var(--text-secondary)' }}>
                    <span>1 día (muy agresivo)</span><span>30 días (muy flexible)</span>
                  </div>
                </div>

                <input type="number" min={1} max={30}
                  value={localSettings.diasRiesgo}
                  onChange={e => setLocalSettings(prev => ({ ...prev, diasRiesgo: Math.max(1, Math.min(30, parseInt(e.target.value) || 7)) }))}
                  className="w-full text-center text-2xl font-black rounded-xl py-3 outline-none"
                  style={{ background: 'rgba(239,83,80,0.08)', border: '2px solid rgba(239,83,80,0.3)', color: '#ef5350' }}
                />
              </div>

              {/* Días de seguimiento */}
              <div className="glass-panel p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.15)' }}>
                    <Zap size={15} style={{ color: '#f59e0b' }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Días para Follow-up Activo</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Cada estos días, el asesor debe contactar a los colegios en progreso para verificar su avance.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-2">
                    <label className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>Frecuencia actual</label>
                    <span className="text-3xl font-black" style={{ color: '#f59e0b' }}>
                      {localSettings.diasSeguimiento}
                      <span className="text-sm font-normal ml-1" style={{ color: 'var(--text-secondary)' }}>días</span>
                    </span>
                  </div>
                  <input type="range" min={1} max={60}
                    value={localSettings.diasSeguimiento}
                    onChange={e => setLocalSettings(prev => ({ ...prev, diasSeguimiento: parseInt(e.target.value) }))}
                    className="w-full accent-yellow-500" />
                  <div className="flex justify-between text-[10px] mt-1" style={{ color: 'var(--text-secondary)' }}>
                    <span>1 día (muy frecuente)</span><span>60 días (mensual+)</span>
                  </div>
                </div>

                <input type="number" min={1} max={60}
                  value={localSettings.diasSeguimiento}
                  onChange={e => setLocalSettings(prev => ({ ...prev, diasSeguimiento: Math.max(1, Math.min(60, parseInt(e.target.value) || 14)) }))}
                  className="w-full text-center text-2xl font-black rounded-xl py-3 outline-none"
                  style={{ background: 'rgba(245,158,11,0.08)', border: '2px solid rgba(245,158,11,0.3)', color: '#f59e0b' }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            TAB: ASESORES
        ═══════════════════════════════════════════════════════ */}
        {activeTab === 'advisors' && (
          <div className="space-y-6 max-w-2xl">
            <div className="rounded-2xl p-5 flex items-start gap-3"
              style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.2)' }}>
              <Shield size={16} style={{ color: '#8b5cf6', flexShrink: 0, marginTop: 1 }} />
              <div>
                <p className="text-sm font-bold" style={{ color: '#8b5cf6' }}>Gestión de Asesores (Project Managers)</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Los asesores aparecen en el selector al registrar nuevos colegios y en el CEO Dashboard.
                </p>
              </div>
            </div>

            <div className="glass-panel p-6 space-y-4">
              <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>
                Asesores activos ({localSettings.pms?.length || 0})
              </h3>

              <div className="flex gap-2">
                <input
                  type="text" value={newPmName}
                  onChange={e => setNewPmName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && newPmName.trim() && !(localSettings.pms || []).includes(newPmName.trim())) {
                      setLocalSettings(prev => ({ ...prev, pms: [...(prev.pms || []), newPmName.trim()] }));
                      setNewPmName('');
                    }
                  }}
                  placeholder="Nombre del asesor..."
                  className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }}
                />
                <button
                  onClick={() => {
                    const name = newPmName.trim();
                    if (name && !(localSettings.pms || []).includes(name)) {
                      setLocalSettings(prev => ({ ...prev, pms: [...(prev.pms || []), name] }));
                      setNewPmName('');
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white"
                  style={{ background: 'var(--accent-color)' }}>
                  <Plus size={14} /> Añadir
                </button>
              </div>

              <ul className="space-y-2">
                {(localSettings.pms || []).map((pm, i) => (
                  <li key={i} className="flex items-center justify-between px-4 py-3 rounded-xl"
                    style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)' }}>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                        style={{ background: `hsl(${(i * 60) % 360}, 60%, 50%)` }}>
                        {pm[0]?.toUpperCase()}
                      </div>
                      <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{pm}</span>
                    </div>
                    <button onClick={() => setLocalSettings(prev => ({ ...prev, pms: prev.pms.filter(p => p !== pm) }))}
                      className="p-1.5 rounded-lg transition-colors hover:bg-red-500/20"
                      style={{ color: 'var(--status-delayed)' }}>
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
                {!(localSettings.pms?.length) && (
                  <li className="text-center py-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Sin asesores. Añade el primero arriba.
                  </li>
                )}
              </ul>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            TAB: CORREOS AUTOMÁTICOS
        ═══════════════════════════════════════════════════════ */}
        {activeTab === 'emails' && (
          <div className="space-y-6">
            <div className="rounded-2xl p-5 flex items-start gap-3"
              style={{ background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.2)' }}>
              <Mail size={16} style={{ color: '#06b6d4', flexShrink: 0, marginTop: 1 }} />
              <div>
                <p className="text-sm font-bold" style={{ color: '#06b6d4' }}>Plantillas de Correo Automático</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Al ejecutar una acción desde el Kanban (Encuesta, Kick-off, Solicitud Data), Gmail se abre pre-llenado con estos textos.
                  Usa <code className="px-1 rounded text-[10px]" style={{ background: 'rgba(6,182,212,0.1)' }}>{'{{nombre_colegio}}'}</code> y{' '}
                  <code className="px-1 rounded text-[10px]" style={{ background: 'rgba(6,182,212,0.1)' }}>{'{{link_drive}}'}</code> como variables.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {[
                { key: 'encuesta', label: '📝 Encuesta de Bienvenida',     color: '#8b5cf6' },
                { key: 'kickoff',  label: '📅 Reunión Kick-off',           color: '#3b82f6' },
                { key: 'data',     label: '📤 Solicitud Carga de Data',    color: '#10b981' },
              ].map(({ key, label, color }) => (
                <div key={key} className="glass-panel p-6 space-y-4"
                  style={{ borderLeft: `4px solid ${color}` }}>
                  <h3 className="font-bold text-sm flex items-center gap-2" style={{ color }}>
                    {label}
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-bold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                        ASUNTO DEL CORREO
                      </label>
                      <input
                        value={localSettings.emailTemplates?.[key]?.subject || ''}
                        onChange={e => setLocalSettings(prev => ({
                          ...prev,
                          emailTemplates: {
                            ...prev.emailTemplates,
                            [key]: { ...(prev.emailTemplates?.[key] || {}), subject: e.target.value }
                          }
                        }))}
                        className="w-full text-sm px-3 py-2.5 rounded-xl outline-none"
                        style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }}
                        placeholder="Asunto del correo..."
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                        CUERPO DEL MENSAJE
                      </label>
                      <textarea
                        rows={6}
                        value={localSettings.emailTemplates?.[key]?.body || ''}
                        onChange={e => setLocalSettings(prev => ({
                          ...prev,
                          emailTemplates: {
                            ...prev.emailTemplates,
                            [key]: { ...(prev.emailTemplates?.[key] || {}), body: e.target.value }
                          }
                        }))}
                        className="w-full text-xs px-3 py-2.5 rounded-xl outline-none font-mono resize-y"
                        style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }}
                        placeholder="Cuerpo del mensaje..."
                      />
                    </div>
                    {key !== 'encuesta' && (
                      <div>
                        <label className="text-[11px] font-bold block mb-1" style={{ color: 'var(--text-secondary)' }}>
                          LINK / URL A INCLUIR
                        </label>
                        <input
                          value={localSettings.emailTemplates?.[key]?.linkDrive || ''}
                          onChange={e => setLocalSettings(prev => ({
                            ...prev,
                            emailTemplates: {
                              ...prev.emailTemplates,
                              [key]: { ...(prev.emailTemplates?.[key] || {}), linkDrive: e.target.value }
                            }
                          }))}
                          className="w-full text-xs px-3 py-2.5 rounded-xl outline-none"
                          style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }}
                          placeholder="https://..."
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Save footer ── */}
        <div className="flex items-center justify-between mt-8 pt-6" style={{ borderTop: '1px solid var(--panel-border)' }}>
          {saveMsg && (
            <span className="text-sm font-medium" style={{ color: saveMsg.startsWith('✅') ? '#10b981' : '#ef5350' }}>
              {saveMsg}
            </span>
          )}
          <div className="ml-auto">
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white transition-all disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)',
                       boxShadow: '0 4px 20px rgba(16,185,129,0.3)' }}>
              <Save size={16} />
              {saving ? 'Guardando...' : 'Guardar Configuración Global'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SettingsPage;
