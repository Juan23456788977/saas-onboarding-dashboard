import React, { useState, useContext, useRef } from 'react';
import * as XLSX from 'xlsx';
import { AppContext } from '../context/AppContext';
import { Upload, CheckCircle2, XCircle, FileSpreadsheet, AlertTriangle, ChevronDown, Clock, User } from 'lucide-react';

const TYPE_ICONS = { estudiantes: '🎓', representantes: '👨‍👩‍👧', historica: '📚', competencias: '🏆', servicios: '💰' };

// ── Validadores de formato por tipo de columna ─────────────────────────────
const FORMAT_VALIDATORS = {
  cedula: (val) => {
    if (!val) return null;
    const v = String(val).trim();
    if (!/^[VEP]-\d+$/i.test(v)) {
      return `"${v}" no cumple el formato requerido (V-XXXXXXXX / E-XXXXXXXX / P-XXXXXXXX)`;
    }
    return null;
  },
  si_no: (val) => {
    if (!val) return null;
    const v = String(val).trim();
    if (!['Sí', 'Si', 'No', 'sí', 'si', 'no', 'SÍ', 'SI', 'NO'].includes(v)) {
      return `"${v}" no es válido. Solo se acepta "Sí" o "No"`;
    }
    return null;
  },
  genero: (val) => {
    if (!val) return null;
    const v = String(val).trim();
    if (!['m', 'f'].includes(v)) {
      return `"${v}" no es válido. Solo se acepta "m" (masculino) o "f" (femenino) en minúscula`;
    }
    return null;
  },
  fecha: (val) => {
    if (!val) return null;
    const v = String(val).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      return `"${v}" no cumple el formato AAAA-MM-DD (ej: 2006-06-15)`;
    }
    const d = new Date(v);
    if (isNaN(d.getTime())) return `"${v}" no es una fecha válida`;
    return null;
  },
  email_opcional: (val) => {
    if (!val || String(val).trim() === '') return null;
    const v = String(val).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      return `"${v}" no tiene un formato de correo válido`;
    }
    return null;
  },
};

const StatusBadge = ({ status }) => {
  if (status === 'accepted') return (
    <span style={{ background: 'rgba(0,137,123,0.15)', color: '#00897b', border: '1px solid rgba(0,137,123,0.3)' }}
      className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold">
      <CheckCircle2 size={12} /> Aceptada
    </span>
  );
  return (
    <span style={{ background: 'rgba(239,83,80,0.15)', color: '#ef5350', border: '1px solid rgba(239,83,80,0.3)' }}
      className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold">
      <XCircle size={12} /> Rechazada
    </span>
  );
};

const normalizeHeader = (h) =>
  String(h || '').trim().toLowerCase()
    .replace(/[áà]/g, 'a').replace(/[éè]/g, 'e').replace(/[íì]/g, 'i')
    .replace(/[óò]/g, 'o').replace(/[úù]/g, 'u').replace(/ñ/g, 'n')
    .replace(/[^a-z0-9\s]/g, '').trim();

const matchHeader = (fileHeader, colName) => {
  const fh = normalizeHeader(fileHeader);
  const cn = normalizeHeader(colName);
  return fh === cn || fh.includes(cn.split(' ')[0]) || cn.includes(fh.split(' ')[0]);
};

const UploadManager = ({ tenantId, tenantName, compact = false }) => {
  const { settings, addUpload, tenants } = useContext(AppContext);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  const templates = settings?.templates || [];
  const tenant = tenants.find(t => String(t.id) === String(tenantId));
  const uploads = tenant?.uploads || [];
  const selectedTemplate = templates.find(t => t.id === selectedTemplateId);

  const processFile = (rawFile) => {
    if (!selectedTemplateId) {
      setResult({ status: 'error', message: 'Selecciona una plantilla antes de cargar el archivo.' });
      return;
    }
    const template = templates.find(t => t.id === selectedTemplateId);
    if (!template) return;

    setUploading(true);
    setResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

        if (json.length < 2) {
          finalize(template, rawFile, ['El archivo está vacío o solo tiene encabezados.'], 0);
          return;
        }

        const fileHeaders = (json[0] || []).map(h => String(h || '').trim());
        const dataRows = json.slice(1).filter(row => row.some(c => String(c).trim() !== ''));
        const rowCount = dataRows.length;

        // 1) Verificar columnas requeridas presentes
        const missingCols = template.columns
          .filter(c => c.required)
          .filter(col => !fileHeaders.some(fh => matchHeader(fh, col.name)));

        const structureErrors = missingCols.map(col =>
          `⚠️ Columna requerida no encontrada: "${col.name}"${col.formatHint ? ' — ' + col.formatHint : ''}`
        );

        // 2) Validar formato fila a fila
        const formatErrors = [];
        if (structureErrors.length === 0) {
          const colMap = {};
          template.columns.forEach(col => {
            if (!col.formatValidator) return;
            const idx = fileHeaders.findIndex(fh => matchHeader(fh, col.name));
            if (idx >= 0) colMap[idx] = col;
          });

          for (let r = 0; r < Math.min(dataRows.length, 500); r++) {
            const row = dataRows[r];
            Object.entries(colMap).forEach(([ci, col]) => {
              if (formatErrors.length >= 30) return;
              const cellVal = row[parseInt(ci)];
              const validator = FORMAT_VALIDATORS[col.formatValidator];
              if (validator) {
                const err = validator(cellVal, col.name);
                if (err) formatErrors.push(`Fila ${r + 2}, columna "${col.name}": ${err}`);
              }
            });
            if (formatErrors.length >= 30) break;
          }
        }

        const allErrors = [...structureErrors, ...formatErrors];
        finalize(template, rawFile, allErrors, rowCount);
      } catch {
        finalize(template, rawFile, ['No se pudo leer el archivo. Asegúrate de que sea .xlsx, .xls o .csv válido.'], 0);
      }
    };
    reader.readAsArrayBuffer(rawFile);
  };

  const finalize = (template, fileObj, errors, rowCount) => {
    const status = errors.length === 0 ? 'accepted' : 'rejected';
    const fileName = fileObj?.name || 'archivo';
    const uploadData = {
      templateId: template.id, templateName: template.name, templateType: template.type,
      fileName, rowCount, status, errors, tenantName,
    };
    // Pasar el archivo real a addUpload → va a Firebase Storage si es aceptado
    addUpload(tenantId, uploadData, status === 'accepted' ? fileObj : null);
    setResult(uploadData);
    setUploading(false);
  };

  return (
    <div className="space-y-4">
      {/* ── Upload Panel ── */}
      <div className="glass-panel p-5" style={{ border: '1px solid var(--panel-border)' }}>
        <h4 className="font-bold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <Upload size={16} style={{ color: 'var(--accent-color)' }} /> Cargar Nueva Data
        </h4>

        {/* 1. Selector de plantilla */}
        <div className="mb-4">
          <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--text-secondary)' }}>
            1. Selecciona la plantilla
          </label>
          <div className="relative">
            <select value={selectedTemplateId}
              onChange={e => { setSelectedTemplateId(e.target.value); setResult(null); }}
              className="w-full appearance-none rounded-lg px-3 py-2 text-sm pr-8 outline-none"
              style={{ background: 'var(--input-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-primary)' }}>
              <option value="">— Seleccionar plantilla —</option>
              {templates.map(t => (
                <option key={t.id} value={t.id}>{TYPE_ICONS[t.type] || '📄'} {t.name}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-secondary)' }} />
          </div>

          {/* Preview columnas */}
          {selectedTemplate && (
            <div className="mt-2 p-3 rounded-lg" style={{ background: 'rgba(33,150,243,0.04)', border: '1px solid rgba(33,150,243,0.12)' }}>
              <p className="text-[10px] font-bold mb-2" style={{ color: 'var(--accent-color)' }}>COLUMNAS Y FORMATO REQUERIDO:</p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {selectedTemplate.columns.map((col, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-[10px] shrink-0 font-bold w-3" style={{ color: col.required ? 'var(--accent-color)' : 'var(--text-secondary)' }}>
                      {col.required ? '★' : '○'}
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--text-primary)' }}>{col.name}</span>
                    {col.formatHint && (
                      <span className="text-[10px] ml-1" style={{ color: col.formatValidator ? '#f59e0b' : 'var(--text-secondary)' }}>
                        — {col.formatHint}
                        {col.formatExample && <span className="ml-1 px-1 rounded" style={{ background: 'rgba(33,150,243,0.1)', color: 'var(--accent-color)' }}>ej: {col.formatExample}</span>}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              {selectedTemplate.sampleFileUrl && (
                <a href={selectedTemplate.sampleFileUrl} target="_blank" rel="noreferrer"
                  className="mt-3 flex items-center gap-1 text-[11px] font-bold hover:underline"
                  style={{ color: 'var(--status-completed)' }}>
                  <FileSpreadsheet size={12}/> Descargar plantilla de muestra
                </a>
              )}
            </div>
          )}
        </div>

        {/* 2. Drop zone */}
        <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--text-secondary)' }}>
          2. Sube el archivo (.xlsx / .csv)
        </label>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) processFile(f); }}  // eslint-disable-line
          onClick={() => !uploading && fileRef.current?.click()}
          className="rounded-xl cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-2 py-8"
          style={{
            border: `2px dashed ${dragOver ? 'var(--accent-color)' : 'var(--panel-border)'}`,
            background: dragOver ? 'rgba(33,150,243,0.06)' : 'var(--input-bg)',
            opacity: uploading ? 0.7 : 1,
          }}>
          <FileSpreadsheet size={28} style={{ color: dragOver ? 'var(--accent-color)' : 'var(--text-secondary)' }} />
          {uploading
            ? <p className="text-sm font-medium animate-pulse" style={{ color: 'var(--accent-color)' }}>Validando archivo...</p>
            : <>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Arrastra el archivo aquí o haz clic</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>.xlsx · .xls · .csv</p>
              </>}
        </div>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden"
          onChange={(e) => { const f = e.target.files[0]; if (f) processFile(f); e.target.value = ''; }} />


        {/* Resultado */}
        {result && result.status !== 'error' && (
          <div className="mt-4 p-4 rounded-xl"
            style={{
              background: result.status === 'accepted' ? 'rgba(0,137,123,0.08)' : 'rgba(239,83,80,0.08)',
              border: `1px solid ${result.status === 'accepted' ? 'rgba(0,137,123,0.3)' : 'rgba(239,83,80,0.3)'}`,
            }}>
            <div className="flex items-center gap-3 mb-2">
              {result.status === 'accepted'
                ? <CheckCircle2 size={20} style={{ color: '#00897b' }} />
                : <XCircle size={20} style={{ color: '#ef5350' }} />}
              <div>
                <p className="font-bold text-sm" style={{ color: result.status === 'accepted' ? '#00897b' : '#ef5350' }}>
                  {result.status === 'accepted'
                    ? `✅ ¡Carga aceptada! ${result.rowCount?.toLocaleString() || 0} registros procesados`
                    : `❌ Archivo rechazado — ${result.errors?.length || 0} problema(s) encontrado(s)`}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{result.fileName}</p>
              </div>
            </div>
            {result.errors?.length > 0 && (
              <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
                {result.errors.slice(0, 20).map((err, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs p-2 rounded-lg" style={{ background: 'rgba(239,83,80,0.08)', color: '#ef5350' }}>
                    <AlertTriangle size={12} className="shrink-0 mt-0.5" /><span>{err}</span>
                  </div>
                ))}
                {result.errors.length > 20 && (
                  <p className="text-xs text-center mt-1" style={{ color: 'var(--text-secondary)' }}>
                    ... y {result.errors.length - 20} errores más. Corrige el archivo y vuelve a subirlo.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        {result?.status === 'error' && (
          <div className="mt-3 text-xs p-3 rounded-lg flex items-center gap-2"
            style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.2)' }}>
            <AlertTriangle size={14} /> {result.message}
          </div>
        )}
      </div>

      {/* ── Historial ── */}
      {uploads.length > 0 && (
        <div className="glass-panel p-5">
          <h4 className="font-bold text-sm mb-4" style={{ color: 'var(--text-primary)' }}>
            📋 Historial de Cargas ({uploads.length})
          </h4>
          <div className="space-y-3">
            {uploads.map((upl) => (
              <div key={upl.id} className="p-3 rounded-xl flex items-start gap-3"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--panel-border)' }}>
                <div className="text-xl shrink-0">{TYPE_ICONS[upl.templateType] || '📄'}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>{upl.fileName}</span>
                    <StatusBadge status={upl.status} />
                  </div>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                    {upl.templateName}{upl.rowCount > 0 && ` · ${upl.rowCount.toLocaleString()} registros`}
                  </p>
                  {upl.errors?.[0] && (
                    <p className="text-[11px] mt-1 line-clamp-1" style={{ color: '#ef5350' }}>
                      {upl.errors[0]}{upl.errors.length > 1 ? ` (+${upl.errors.length - 1} más)` : ''}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      <Clock size={10} />
                      {upl.uploadedAt ? new Date(upl.uploadedAt).toLocaleString('es-VE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                    <span className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      <User size={10} /> {upl.uploadedBy}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadManager;
