import React, { useContext, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import {
  CheckCircle2, XCircle, Clock, AlertTriangle, FileSpreadsheet,
  Mail, Lock, Info, Download, ChevronDown, ChevronUp
} from 'lucide-react';

/* ── Estado visual de cada paso del onboarding ── */
const STEP_STATUS = {
  completed: { label: 'Completado', color: '#00897b', bg: 'rgba(0,137,123,0.12)', icon: '✅' },
  in_progress: { label: 'En proceso', color: '#2196f3', bg: 'rgba(33,150,243,0.12)', icon: '⚙️' },
  pending: { label: 'Pendiente', color: '#8bafc4', bg: 'rgba(139,175,196,0.08)', icon: '⏳' },
};

const StepCard = ({ step, idx }) => {
  const info = STEP_STATUS[step.status] || STEP_STATUS.pending;
  return (
    <div className="flex items-start gap-3 p-4 rounded-xl transition-colors"
      style={{ background: info.bg, border: `1px solid ${info.color}30` }}>
      <div className="text-xl shrink-0 mt-0.5">{info.icon}</div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
          Paso {idx + 1}: {step.title}
        </p>
        {step.status === 'completed' && step.completedAt && (
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Completado el {new Date(step.completedAt).toLocaleDateString('es-VE', { day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        )}
        {step.status === 'pending' && (
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Estamos coordinando este paso. Te avisaremos pronto.
          </p>
        )}
      </div>
      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0"
        style={{ color: info.color, background: info.bg }}>
        {info.label}
      </span>
    </div>
  );
};

const UploadHistoryItem = ({ upl, idx }) => {
  const [expanded, setExpanded] = useState(false);
  const accepted = upl.status === 'accepted';
  const TYPE_ICONS = { estudiantes: '🎓', representantes: '👨‍👩‍👧', historica: '📚', competencias: '🏆', servicios: '💰' };

  return (
    <div className="p-4 rounded-xl" style={{
      background: accepted ? 'rgba(0,137,123,0.06)' : 'rgba(239,83,80,0.06)',
      border: `1px solid ${accepted ? 'rgba(0,137,123,0.2)' : 'rgba(239,83,80,0.2)'}`,
    }}>
      <div className="flex items-start gap-3">
        <div className="text-xl shrink-0">{TYPE_ICONS[upl.templateType] || '📄'}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{upl.fileName}</span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1`}
              style={{
                color: accepted ? '#00897b' : '#ef5350',
                background: accepted ? 'rgba(0,137,123,0.12)' : 'rgba(239,83,80,0.12)'
              }}>
              {accepted ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
              {accepted ? 'Aceptada' : 'Rechazada'}
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {upl.templateName}{upl.rowCount > 0 ? ` · ${upl.rowCount.toLocaleString()} registros` : ''}
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            📅 {upl.uploadedAt
              ? new Date(upl.uploadedAt).toLocaleString('es-VE', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
              : '—'}
          </p>

          {/* Errores expandibles */}
          {!accepted && upl.errors?.length > 0 && (
            <div className="mt-2">
              <button onClick={() => setExpanded(!expanded)}
                className="flex items-center gap-1 text-xs font-medium"
                style={{ color: '#ef5350' }}>
                <AlertTriangle size={12} />
                Ver {upl.errors.length} error(es) encontrado(s)
                {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
              {expanded && (
                <div className="mt-2 space-y-1 p-3 rounded-lg max-h-48 overflow-y-auto"
                  style={{ background: 'rgba(239,83,80,0.06)', border: '1px solid rgba(239,83,80,0.15)' }}>
                  {upl.errors.map((err, i) => (
                    <div key={i} className="flex items-start gap-2 text-[11px]" style={{ color: '#ef5350' }}>
                      <AlertTriangle size={11} className="shrink-0 mt-0.5" />
                      <span>{err}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const EmailItem = ({ email }) => (
  <div className="flex items-start gap-3 p-3 rounded-xl"
    style={{ background: 'rgba(33,150,243,0.05)', border: '1px solid rgba(33,150,243,0.12)' }}>
    <Mail size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--accent-color)' }} />
    <div className="flex-1 min-w-0">
      <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{email.subject || 'Correo de Akdemia'}</p>
      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
        📅 {email.date ? new Date(email.date).toLocaleDateString('es-VE', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'}
      </p>
    </div>
    <span className="text-[10px] px-2 py-0.5 rounded-full shrink-0" style={{ background: 'rgba(33,150,243,0.1)', color: 'var(--accent-color)' }}>
      Enviado
    </span>
  </div>
);

export default function ClientPortal() {
  const { id } = useParams();
  const { tenants, settings } = useContext(AppContext);
  const [activeTab, setActiveTab] = useState('progreso');
  const [passwordInput, setPasswordInput] = useState('');
  const [isAuthenticatedClient, setIsAuthenticatedClient] = useState(false);
  const [loginError, setLoginError] = useState(false);

  const tenant = tenants.find(t => String(t.id) === String(id));

  if (!tenant) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-color)' }}>
      <div className="text-center p-8">
        <p className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Colegio no encontrado</p>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Verifica que el enlace sea correcto o contacta a soporte@akdemia.com</p>
      </div>
    </div>
  );

  const handleLogin = (e) => {
    e.preventDefault();
    if (passwordInput === tenant.portalPassword) {
      setIsAuthenticatedClient(true);
      setLoginError(false);
    } else {
      setLoginError(true);
    }
  };

  if (tenant.portalAccessMode === 'credentials' && !isAuthenticatedClient) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans" style={{ background: 'var(--bg-color)', color: 'var(--text-primary)' }}>
        <div className="w-full max-w-sm p-8 rounded-2xl border" style={{ background: 'var(--panel-bg)', borderColor: 'var(--panel-border)' }}>
          <div className="text-center mb-6">
            <Lock size={40} className="mx-auto mb-4" style={{ color: 'var(--accent-color)' }}/>
            <h2 className="text-2xl font-bold mb-2 text-white">Acceso Restringido</h2>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Ingresa la contraseña para acceder al portal de {tenant.name}</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input 
                type="password" 
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Contraseña"
                className="w-full px-4 py-3 rounded-xl border focus:outline-none transition-colors"
                style={{ background: 'var(--bg-color)', borderColor: loginError ? '#ef5350' : 'var(--panel-border)', color: 'white' }}
              />
              {loginError && <p className="text-xs text-red-500 mt-2 text-center">Contraseña incorrecta</p>}
            </div>
            <button type="submit" className="w-full py-3 rounded-xl font-bold text-white transition-opacity hover:opacity-90" style={{ background: 'var(--accent-color)' }}>
              Acceder al Portal
            </button>
          </form>
        </div>
      </div>
    );
  }

  const uploads = tenant.uploads || [];
  const steps = tenant.steps || [];
  const completedSteps = steps.filter(s => s.status === 'completed').length;

  // Correos enviados: consolidados desde timestamps guardados
  const sentEmails = [];
  if (tenant.emailSentAt_encuesta) sentEmails.push({ subject: 'Encuesta Inicial de Implementación', date: tenant.emailSentAt_encuesta });
  if (tenant.emailSentAt_kickoff) sentEmails.push({ subject: 'Agendamiento de Reunión Kick-off', date: tenant.emailSentAt_kickoff });
  if (tenant.emailSentAt_data) sentEmails.push({ subject: 'Solicitud de Carga de Data Estudiantil', date: tenant.emailSentAt_data });

  // Archivos de muestra disponibles
  const sampleFiles = (settings?.templates || []).filter(t => t.sampleFileUrl);

  const TABS = [
    { id: 'progreso', label: '📋 Progreso', count: null },
    { id: 'data', label: '📂 Cargas de Data', count: uploads.length || null },
    { id: 'correos', label: '✉️ Correos Recibidos', count: sentEmails.length || null },
    { id: 'plantillas', label: '📥 Plantillas de Muestra', count: sampleFiles.length || null },
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-color)', color: 'var(--text-primary)', fontFamily: 'var(--font-family)' }}>

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 px-6 py-4"
        style={{ background: 'var(--topbar-bg)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--panel-border)' }}>
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #1565c0, #00897b)' }}>
              {tenant.name?.charAt(0)}
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight" style={{ color: 'var(--text-primary)' }}>{tenant.name}</h1>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Portal de Seguimiento — Akdemia Onboarding</p>
            </div>
          </div>

          {/* Aviso solo lectura */}
          <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg"
            style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: '#f59e0b' }}>
            <Lock size={12} />
            Vista de solo lectura
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 space-y-6">

        {/* ── Resumen de progreso ── */}
        <div className="glass-panel p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Tu progreso de implementación</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {completedSteps} de {steps.length} etapas completadas
              </p>
            </div>
            <div className="text-3xl font-bold" style={{ color: tenant.overallProgress >= 100 ? '#00897b' : 'var(--accent-color)' }}>
              {tenant.overallProgress || 0}%
            </div>
          </div>
          {/* Barra de progreso */}
          <div className="h-3 rounded-full overflow-hidden mb-2" style={{ background: 'var(--panel-border)' }}>
            <div className="h-full rounded-full transition-all duration-1000"
              style={{
                width: `${tenant.overallProgress || 0}%`,
                background: tenant.overallProgress >= 100
                  ? 'linear-gradient(90deg, #00897b, #00bcd4)'
                  : 'linear-gradient(90deg, #1565c0, #2196f3)'
              }} />
          </div>
          {tenant.overallProgress >= 100 ? (
            <p className="text-sm font-bold mt-2" style={{ color: '#00897b' }}>
              🎉 ¡Felicitaciones! Su implementación ha sido completada exitosamente.
            </p>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Su asesor asignado es <strong style={{ color: 'var(--text-primary)' }}>{tenant.pm || 'Sin asignar'}</strong>.
              Ante cualquier duda, contacte a{' '}
              <a href="mailto:soporte@akdemia.com" className="underline" style={{ color: 'var(--accent-color)' }}>soporte@akdemia.com</a>
              {' '}de lunes a viernes de 7:00am a 4:00pm.
            </p>
          )}
        </div>

        {/* ── Aviso importante: solo lectura ── */}
        <div className="flex items-start gap-3 p-4 rounded-xl"
          style={{ background: 'rgba(33,150,243,0.06)', border: '1px solid rgba(33,150,243,0.15)' }}>
          <Info size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--accent-color)' }} />
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Esta vista es <strong style={{ color: 'var(--text-primary)' }}>solo de lectura</strong>. Los estados del onboarding
            son gestionados exclusivamente por su asesor de Akdemia. Para cargar datos o reportar inconvenientes,
            responda al correo que le fue enviado o escriba a{' '}
            <a href="mailto:soporte@akdemia.com" className="underline" style={{ color: 'var(--accent-color)' }}>soporte@akdemia.com</a>.
          </p>
        </div>

        {/* ── Tabs ── */}
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--panel-bg)', border: '1px solid var(--panel-border)' }}>
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="flex-1 text-xs py-2.5 px-2 rounded-lg font-medium transition-all text-center"
              style={{
                background: activeTab === tab.id ? 'var(--accent-color)' : 'transparent',
                color: activeTab === tab.id ? 'white' : 'var(--text-secondary)',
              }}>
              {tab.label}
              {tab.count !== null && tab.count > 0 && (
                <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold`}
                  style={{
                    background: activeTab === tab.id ? 'rgba(255,255,255,0.25)' : 'rgba(33,150,243,0.15)',
                    color: activeTab === tab.id ? 'white' : 'var(--accent-color)',
                  }}>{tab.count}</span>
              )}
            </button>
          ))}
        </div>

        {/* ── Contenido de cada tab ── */}

        {/* PROGRESO */}
        {activeTab === 'progreso' && (
          <div className="space-y-3">
            {steps.length === 0 ? (
              <div className="glass-panel p-8 text-center">
                <p style={{ color: 'var(--text-secondary)' }}>No hay etapas configuradas todavía.</p>
              </div>
            ) : steps.map((step, idx) => (
              <StepCard key={step.id || idx} step={step} idx={idx} />
            ))}
          </div>
        )}

        {/* CARGAS DE DATA */}
        {activeTab === 'data' && (
          <div className="space-y-3">
            {/* Aviso sobre la carga */}
            <div className="p-4 rounded-xl flex items-start gap-3"
              style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <AlertTriangle size={16} className="shrink-0 mt-0.5" style={{ color: '#f59e0b' }} />
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                <p><strong style={{ color: 'var(--text-primary)' }}>Para cargar datos</strong>, responda al correo de solicitud que le enviamos,
                  adjuntando el archivo Excel completado según las indicaciones.</p>
                <p className="mt-1">Su asesor procesará la carga y verá el resultado aquí reflejado.</p>
              </div>
            </div>

            {uploads.length === 0 ? (
              <div className="glass-panel p-8 text-center">
                <FileSpreadsheet size={40} className="mx-auto mb-3 opacity-20" style={{ color: 'var(--text-secondary)' }} />
                <p className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Sin cargas registradas aún</p>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Cuando su equipo envíe los archivos y sean procesados, verá el resultado aquí.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {uploads.map((upl, i) => <UploadHistoryItem key={upl.id || i} upl={upl} idx={i} />)}
              </div>
            )}
          </div>
        )}

        {/* CORREOS RECIBIDOS */}
        {activeTab === 'correos' && (
          <div className="space-y-3">
            {sentEmails.length === 0 ? (
              <div className="glass-panel p-8 text-center">
                <Mail size={40} className="mx-auto mb-3 opacity-20" style={{ color: 'var(--text-secondary)' }} />
                <p className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Sin correos registrados todavía</p>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Los correos enviados por Akdemia a través del sistema aparecerán aquí.
                </p>
              </div>
            ) : sentEmails.map((email, i) => (
              <EmailItem key={i} email={email} />
            ))}
            <div className="p-3 rounded-xl text-xs flex items-center gap-2"
              style={{ background: 'rgba(33,150,243,0.04)', border: '1px solid rgba(33,150,243,0.1)', color: 'var(--text-secondary)' }}>
              <Info size={12} />
              Solo se muestran correos enviados desde el sistema. Los correos directos entre su equipo y el asesor no se registran aquí.
            </div>
          </div>
        )}

        {/* PLANTILLAS DE MUESTRA */}
        {activeTab === 'plantillas' && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl flex items-start gap-3"
              style={{ background: 'rgba(0,137,123,0.06)', border: '1px solid rgba(0,137,123,0.2)' }}>
              <Info size={16} className="shrink-0 mt-0.5" style={{ color: '#00897b' }} />
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Descarga las plantillas de muestra, complétalas siguiendo las instrucciones de cada correo recibido,
                y envíalas al correo de su asesor o a soporte@akdemia.com.
                <strong style={{ color: 'var(--text-primary)' }}> No alteres las columnas ni el encabezado.</strong>
              </p>
            </div>

            {sampleFiles.length === 0 ? (
              <div className="glass-panel p-8 text-center">
                <Download size={40} className="mx-auto mb-3 opacity-20" style={{ color: 'var(--text-secondary)' }} />
                <p className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Sin plantillas disponibles aún</p>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Su asesor publicará aquí los archivos de muestra cuando estén listos.
                </p>
              </div>
            ) : sampleFiles.map((tpl) => (
              <div key={tpl.id} className="glass-panel p-4 flex items-center gap-4"
                style={{ border: '1px solid var(--panel-border)' }}>
                <div className="text-2xl">
                  {{ estudiantes: '🎓', representantes: '👨‍👩‍👧', historica: '📚', competencias: '🏆', servicios: '💰' }[tpl.type] || '📄'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{tpl.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {tpl.columns?.length || 0} columnas · {tpl.columns?.filter(c => c.required).length || 0} obligatorias
                  </p>
                </div>
                <a href={tpl.sampleFileUrl} target="_blank" rel="noreferrer"
                  className="flex items-center gap-2 text-sm font-bold px-4 py-2 rounded-lg text-white transition-opacity hover:opacity-80"
                  style={{ background: 'var(--status-completed)' }}>
                  <Download size={14} /> Descargar
                </a>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
