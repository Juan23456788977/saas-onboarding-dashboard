import React, { useContext, useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import {
  ChevronLeft, Mail, Calendar, CheckCircle, Clock, AlertCircle,
  Plus, FileText, Edit3, Download, Search, RefreshCw, Send,
  Users, BookOpen, MessageSquare, Star, Loader, Cloud
} from 'lucide-react';

// ============================================================
// GMAIL TIMELINE MODULE - Lee correos reales vía MCP
// ============================================================
const GmailTimeline = ({ tenantEmail, tenantName }) => {
  const { workspaceToken, connectGoogleWorkspace } = useContext(AppContext);
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [authError, setAuthError] = useState(false);

  const fetchEmails = async () => {
    if (!workspaceToken) {
      setAuthError(true);
      return;
    }
    setLoading(true);
    setSearched(true);
    setAuthError(false);
    try {
      // 1. Buscar correos
      const searchRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(`to:${tenantEmail} OR from:${tenantEmail}`)}&maxResults=5`, {
        headers: { Authorization: `Bearer ${workspaceToken}` }
      });
      if (searchRes.status === 401) {
        setAuthError(true);
        setLoading(false);
        return;
      }
      const searchData = await searchRes.json();
      
      if (!searchData.messages) {
        setEmails([]);
        setLoading(false);
        return;
      }

      // 2. Traer detalle de cada correo
      const fullEmails = await Promise.all(searchData.messages.map(async (msg) => {
        const msgRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}`, {
          headers: { Authorization: `Bearer ${workspaceToken}` }
        });
        const msgData = await msgRes.json();
        
        const headers = msgData.payload?.headers || [];
        const subject = headers.find(h => h.name === 'Subject')?.value || 'Sin Asunto';
        const from = headers.find(h => h.name === 'From')?.value || 'Desconocido';
        const to = headers.find(h => h.name === 'To')?.value || '';
        
        // Inferir tipo según asunto
        let type = 'reply';
        if (from.includes(tenantEmail)) type = 'reply';
        else if (subject.toLowerCase().includes('data')) type = 'data_request';
        else if (subject.toLowerCase().includes('kick')) type = 'kickoff';
        else if (subject.toLowerCase().includes('encuesta')) type = 'survey';

        return {
          id: msgData.id,
          subject,
          from,
          to,
          date: new Date(parseInt(msgData.internalDate)).toISOString(),
          type,
          snippet: msgData.snippet
        };
      }));
      
      // Ordenar descendente por fecha
      fullEmails.sort((a,b) => new Date(b.date) - new Date(a.date));
      setEmails(fullEmails);
    } catch (err) {
      console.error('Error fetching Gmail:', err);
      setAuthError(true);
    }
    setLoading(false);
  };

  const getTypeStyle = (type) => {
    const map = {
      data_request: { color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/30', label: '📎 Solicitud Data', icon: <FileText size={14}/> },
      kickoff: { color: 'text-accent-color', bg: 'bg-accent-color/10 border-accent-color/30', label: '🚀 Kick-off', icon: <Calendar size={14}/> },
      reply: { color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', label: '↩️ Respuesta Colegio', icon: <Mail size={14}/> },
      survey: { color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/30', label: '📋 Encuesta', icon: <CheckCircle size={14}/> },
    };
    return map[type] || { color: 'text-text-secondary', bg: 'bg-panel-bg border-panel-border', label: 'Correo', icon: <Mail size={14}/> };
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-white flex items-center gap-2"><Mail className="text-accent-color" size={18}/> Timeline de Comunicaciones Gmail</h3>
          <p className="text-xs text-text-secondary mt-1">Lectura en tiempo real del historial de correos con este colegio</p>
        </div>
        <button onClick={fetchEmails} disabled={loading} className="flex items-center gap-2 text-sm bg-accent-color hover:bg-accent-hover text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-60">
          {loading ? <Loader size={15} className="animate-spin"/> : <Search size={15}/>}
          {searched ? 'Actualizar Gmail' : 'Cargar desde Gmail'}
        </button>
      </div>

      {!workspaceToken && (
        <div className="p-8 text-center bg-panel-bg border border-blue-500/30 rounded-xl">
          <Mail size={32} className="mx-auto mb-3 text-blue-500 opacity-80"/>
          <p className="font-bold text-white mb-2">Conecta tu cuenta de Google Workspace</p>
          <p className="text-xs text-text-secondary mb-4">
            Para ver el historial real de correos, necesitas vincular tu cuenta de Google (Gmail).
          </p>
          <button onClick={async () => {
             const res = await connectGoogleWorkspace();
             if (res.success) fetchEmails();
          }} className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-5 py-2 rounded-lg font-bold transition-colors">
            Conectar con Google
          </button>
        </div>
      )}

      {workspaceToken && !searched && (
        <div className="p-8 text-center bg-panel-bg border border-panel-border rounded-xl text-text-secondary">
          <Mail size={32} className="mx-auto mb-3 opacity-30"/>
          <p className="font-medium">Cuenta vinculada. Haz clic en "Cargar desde Gmail" para leer el historial.</p>
          <p className="text-xs mt-1">Se buscará automáticamente los últimos correos con {tenantEmail}</p>
        </div>
      )}

      {authError && workspaceToken && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-center">
          <p className="text-sm text-red-400 font-bold mb-2">La sesión de Google ha expirado o hubo un error.</p>
          <button onClick={connectGoogleWorkspace} className="bg-red-500/20 text-red-400 text-xs px-3 py-1.5 rounded font-bold">
            Volver a conectar
          </button>
        </div>
      )}

      {loading && (
        <div className="p-8 text-center">
          <Loader size={28} className="mx-auto animate-spin text-accent-color mb-3"/>
          <p className="text-text-secondary text-sm">Conectando con Gmail MCP y buscando correos...</p>
        </div>
      )}

      {!loading && searched && emails.length > 0 && (
        <div className="relative">
          <div className="absolute left-5 top-0 bottom-0 w-px bg-panel-border"></div>
          <div className="space-y-4">
            {emails.map((email) => {
              const ts = getTypeStyle(email.type);
              const isFromUs = email.from.includes('akdemia.com');
              return (
                <div key={email.id} className="flex gap-4 pl-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 z-10 border ${ts.bg} ${ts.color}`}>
                    {ts.icon}
                  </div>
                  <div className={`flex-1 glass-panel p-4 border transition-colors ${ts.bg}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${ts.bg} ${ts.color}`}>{ts.label}</span>
                          <span className={`text-xs ${isFromUs ? 'text-accent-color' : 'text-emerald-400'}`}>
                            {isFromUs ? '↑ Enviado por Akdemia' : '↓ Respuesta del Colegio'}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-white">{email.subject}</h4>
                        <p className="text-xs text-text-secondary mt-1 line-clamp-2">{email.snippet}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-text-secondary">
                          <span>De: {email.from}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-text-secondary">{new Date(email.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                        <p className="text-xs text-text-secondary">{new Date(email.date).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================
// MEETING TRACKER MODULE
// ============================================================
const MeetingTracker = ({ tenantId, tenantName, tenantEmail }) => {
  const { workspaceToken, connectGoogleWorkspace } = useContext(AppContext);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', date: '', status: 'pendiente', attendees: '', notes: '' });
  const [authError, setAuthError] = useState(false);

  const fetchMeetings = async () => {
    if (!workspaceToken) {
      setAuthError(true);
      return;
    }
    setLoading(true);
    setSearched(true);
    setAuthError(false);
    try {
      const timeMin = new Date(Date.now() - 30 * 24 * 3600000).toISOString(); // Ultimos 30 dias
      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?q=${encodeURIComponent(tenantEmail)}&timeMin=${timeMin}&orderBy=startTime&singleEvents=true&maxResults=10`, {
        headers: { Authorization: `Bearer ${workspaceToken}` }
      });
      if (res.status === 401) {
        setAuthError(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (data.items) {
        const events = data.items.map(ev => {
          let status = 'pendiente';
          const eventDate = new Date(ev.start?.dateTime || ev.start?.date);
          if (eventDate < new Date()) status = 'realizada';
          if (ev.status === 'cancelled') status = 'cancelada';

          return {
            id: ev.id,
            title: ev.summary || 'Sin Título',
            date: ev.start?.dateTime || ev.start?.date,
            status,
            attendees: (ev.attendees || []).map(a => a.email).join(', '),
            notes: ev.description || ''
          };
        });
        setMeetings(events.sort((a,b) => new Date(b.date) - new Date(a.date)));
      }
    } catch (err) {
      console.error('Error fetching Calendar:', err);
      setAuthError(true);
    }
    setLoading(false);
  };

  const addMeeting = () => {
    if (!form.title || !form.date) return;
    setMeetings([...meetings, { ...form, id: Date.now() }]);
    setForm({ title: '', date: '', status: 'pendiente', attendees: '', notes: '' });
    setShowForm(false);
  };

  const STATUS_MAP = {
    realizada: { label: 'Realizada', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
    pendiente: { label: 'Pendiente', color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/30' },
    cancelada: { label: 'Cancelada', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30' },
    reagendada: { label: 'Reagendada', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/30' },
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-white flex items-center gap-2"><Calendar className="text-accent-color" size={18}/> Reuniones en Google Calendar</h3>
          <p className="text-xs text-text-secondary mt-1">{meetings.filter(m => m.status === 'realizada').length} pasadas · {meetings.filter(m => m.status === 'pendiente').length} próximas</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchMeetings} disabled={loading} className="flex items-center gap-2 text-sm bg-panel-bg border border-panel-border hover:bg-sidebar-item-hover text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-60">
            {loading ? <Loader size={15} className="animate-spin"/> : <Search size={15}/>}
            Sincronizar
          </button>
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 text-sm bg-accent-color hover:bg-accent-hover text-white px-4 py-2 rounded-lg transition-colors">
            <Plus size={15}/> Nueva Reunión
          </button>
        </div>
      </div>

      {!workspaceToken && (
        <div className="p-8 text-center bg-panel-bg border border-blue-500/30 rounded-xl">
          <Calendar size={32} className="mx-auto mb-3 text-blue-500 opacity-80"/>
          <p className="font-bold text-white mb-2">Conecta tu cuenta de Google Workspace</p>
          <p className="text-xs text-text-secondary mb-4">Para ver tu agenda sincronizada, necesitas vincular tu cuenta.</p>
          <button onClick={async () => {
             const res = await connectGoogleWorkspace();
             if (res.success) fetchMeetings();
          }} className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-5 py-2 rounded-lg font-bold transition-colors">
            Conectar con Google
          </button>
        </div>
      )}

      {authError && workspaceToken && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-center">
          <p className="text-sm text-red-400 font-bold mb-2">La sesión de Google ha expirado o hubo un error.</p>
          <button onClick={connectGoogleWorkspace} className="bg-red-500/20 text-red-400 text-xs px-3 py-1.5 rounded font-bold">
            Volver a conectar
          </button>
        </div>
      )}

      {workspaceToken && !searched && meetings.length === 0 && (
        <div className="p-8 text-center bg-panel-bg border border-panel-border rounded-xl text-text-secondary">
          <Calendar size={32} className="mx-auto mb-3 opacity-30"/>
          <p className="font-medium">Haz clic en "Sincronizar" para buscar eventos con {tenantEmail}</p>
        </div>
      )}

      {showForm && (
        <div className="glass-panel p-6 border border-accent-color/30 bg-accent-color/5 space-y-4">
          <h4 className="font-bold text-white">Registrar Reunión</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-text-secondary mb-1 block">Título / Motivo</label>
              <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Ej: Reunión de Kick-off" className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color"/>
            </div>
            <div>
              <label className="text-xs text-text-secondary mb-1 block">Fecha y Hora</label>
              <input type="datetime-local" value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color"/>
            </div>
            <div>
              <label className="text-xs text-text-secondary mb-1 block">Estado</label>
              <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none">
                <option value="pendiente">Pendiente</option>
                <option value="realizada">Realizada</option>
                <option value="cancelada">Cancelada</option>
                <option value="reagendada">Reagendada</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-text-secondary mb-1 block">Asistentes</label>
              <input value={form.attendees} onChange={e => setForm({...form, attendees: e.target.value})} placeholder="Ej: Directora + Asesor" className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color"/>
            </div>
          </div>
          <div>
            <label className="text-xs text-text-secondary mb-1 block">Notas / Acuerdos</label>
            <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={3} placeholder="Puntos tratados, acuerdos alcanzados..." className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color resize-none"/>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowForm(false)} className="flex-1 bg-panel-bg border border-panel-border text-white py-2 rounded text-sm">Cancelar</button>
            <button onClick={addMeeting} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded text-sm font-bold">Registrar Reunión</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {meetings.map(meeting => {
          const sc = STATUS_MAP[meeting.status] || STATUS_MAP['pendiente'];
          return (
            <div key={meeting.id} className={`glass-panel p-5 border ${sc.bg}`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${sc.bg} ${sc.color}`}>{sc.label}</span>
                  </div>
                  <h4 className="font-semibold text-white">{meeting.title}</h4>
                  {meeting.date && <p className="text-xs text-accent-color mt-1 flex items-center gap-1"><Calendar size={11}/>{new Date(meeting.date).toLocaleString('es-ES', { day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' })}</p>}
                  {meeting.attendees && <p className="text-xs text-text-secondary mt-1 flex items-center gap-1"><Users size={11}/>{meeting.attendees}</p>}
                  {meeting.notes && <p className="text-xs text-text-secondary mt-2 bg-black/20 p-2 rounded border border-white/5">{meeting.notes}</p>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================
// MINUTA GENERATOR MODULE
// ============================================================
const MinutaGenerator = ({ tenantName, tenantEmail }) => {
  const { workspaceToken, connectGoogleWorkspace } = useContext(AppContext);
  const [minutas, setMinutas] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [uploadingDrive, setUploadingDrive] = useState(false);
  const [form, setForm] = useState({
    fecha: new Date().toISOString().slice(0,10),
    tipo: 'kick-off',
    asistentes: '',
    acuerdos: '',
    compromisos: '',
    proximos_pasos: '',
    firmado: false
  });

  const TIPOS = {
    'kick-off': '🚀 Reunión Kick-off',
    'seguimiento': '📋 Reunión de Seguimiento',
    'entrega-data': '📦 Entrega de Data',
    'induccion': '🎓 Inducción Técnica',
    'cierre': '✅ Cierre de Implementación',
  };

  const generateMinuta = () => {
    if (!form.acuerdos) return;
    const newMinuta = {
      id: Date.now(),
      ...form,
      colegio: tenantName,
      createdAt: new Date().toISOString(),
      numero: `MIN-${String(minutas.length + 1).padStart(3, '0')}`
    };
    setMinutas([newMinuta, ...minutas]);
    setForm({ fecha: new Date().toISOString().slice(0,10), tipo: 'kick-off', asistentes: '', acuerdos: '', compromisos: '', proximos_pasos: '', firmado: false });
    setShowForm(false);
  };

  const downloadMinuta = (minuta) => {
    const content = `
MINUTA DE REUNIÓN ${minuta.numero}
=====================================
Fecha: ${new Date(minuta.fecha).toLocaleDateString('es-ES', { day:'numeric', month:'long', year:'numeric' })}
Colegio: ${minuta.colegio}
Correo: ${tenantEmail}
Tipo: ${TIPOS[minuta.tipo]}
Asistentes: ${minuta.asistentes}

ACUERDOS ALCANZADOS:
${minuta.acuerdos}

COMPROMISOS ADQUIRIDOS:
${minuta.compromisos}

PRÓXIMOS PASOS:
${minuta.proximos_pasos}

---
Generado por Akdemia Onboarding Platform
${new Date(minuta.createdAt).toLocaleString('es-ES')}
Estado de firma: ${minuta.firmado ? '✅ ACEPTADO POR EL COLEGIO' : '⏳ Pendiente de confirmación'}
=====================================
    `.trim();

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${minuta.numero}_${minuta.colegio.replace(/\s/g, '_')}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  const uploadToDrive = async (minuta) => {
    if (!workspaceToken) {
      alert("Debes conectar tu cuenta de Google Workspace primero.");
      return;
    }
    setUploadingDrive(true);
    try {
      const content = `MINUTA DE REUNIÓN ${minuta.numero}\n=====================================\nFecha: ${minuta.fecha}\nColegio: ${minuta.colegio}\n\nACUERDOS:\n${minuta.acuerdos}`;
      
      const metadata = {
        name: `Minuta_${minuta.numero}_${minuta.colegio.replace(/\s/g, '_')}.txt`,
        mimeType: 'text/plain'
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', new Blob([content], { type: 'text/plain' }));

      const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { Authorization: `Bearer ${workspaceToken}` },
        body: form
      });
      
      if (res.ok) {
        alert("¡Minuta guardada en tu Google Drive exitosamente!");
      } else {
        throw new Error("Error al subir a Drive");
      }
    } catch (err) {
      console.error(err);
      alert("Error al subir el archivo a Drive.");
    }
    setUploadingDrive(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-white flex items-center gap-2"><FileText className="text-accent-color" size={18}/> Minutas de Reunión</h3>
          <p className="text-xs text-text-secondary mt-1">Documentos formales de acuerdos con el colegio · {minutas.length} minutas registradas</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 text-sm bg-accent-color hover:bg-accent-hover text-white px-4 py-2 rounded-lg transition-colors">
          <Plus size={15}/> Nueva Minuta
        </button>
      </div>

      {showForm && (
        <div className="glass-panel p-6 border border-accent-color/30 bg-accent-color/5 space-y-4">
          <h4 className="font-bold text-white">Generar Minuta Oficial</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-text-secondary mb-1 block">Fecha de la Reunión</label>
              <input type="date" value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color"/>
            </div>
            <div>
              <label className="text-xs text-text-secondary mb-1 block">Tipo de Reunión</label>
              <select value={form.tipo} onChange={e => setForm({...form, tipo: e.target.value})} className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none">
                {Object.entries(TIPOS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-text-secondary mb-1 block">Asistentes</label>
            <input value={form.asistentes} onChange={e => setForm({...form, asistentes: e.target.value})} placeholder="Ej: Lcda. María Pérez (Directora), Juan Cortez (Asesor Akdemia)" className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color"/>
          </div>
          <div>
            <label className="text-xs text-text-secondary mb-1 block">Acuerdos Alcanzados *</label>
            <textarea value={form.acuerdos} onChange={e => setForm({...form, acuerdos: e.target.value})} rows={3} placeholder="1. Se acordó que la data estudiantil se entregará antes del 30/06/2026..." className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color resize-none"/>
          </div>
          <div>
            <label className="text-xs text-text-secondary mb-1 block">Compromisos Adquiridos</label>
            <textarea value={form.compromisos} onChange={e => setForm({...form, compromisos: e.target.value})} rows={2} placeholder="Colegio: Entregar plantilla de estudiantes antes del 30/06..." className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color resize-none"/>
          </div>
          <div>
            <label className="text-xs text-text-secondary mb-1 block">Próximos Pasos</label>
            <textarea value={form.proximos_pasos} onChange={e => setForm({...form, proximos_pasos: e.target.value})} rows={2} placeholder="1. Revisión de plantilla enviada · 2. Agendar inducción para el 10/07..." className="w-full bg-panel-bg border border-panel-border rounded px-3 py-2 text-sm text-white outline-none focus:border-accent-color resize-none"/>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="firmado" checked={form.firmado} onChange={e => setForm({...form, firmado: e.target.checked})} className="w-4 h-4 accent-accent-color"/>
            <label htmlFor="firmado" className="text-sm text-text-primary">El colegio confirmó los acuerdos de esta reunión</label>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowForm(false)} className="flex-1 bg-panel-bg border border-panel-border text-white py-2 rounded text-sm">Cancelar</button>
            <button onClick={generateMinuta} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded text-sm font-bold flex items-center justify-center gap-2"><FileText size={14}/> Generar Minuta</button>
          </div>
        </div>
      )}

      {minutas.length === 0 && !showForm && (
        <div className="p-8 text-center bg-panel-bg border border-panel-border rounded-xl text-text-secondary">
          <FileText size={32} className="mx-auto mb-3 opacity-30"/>
          <p>No hay minutas generadas aún. Crea la primera después de tu próxima reunión.</p>
        </div>
      )}

      <div className="space-y-3">
        {minutas.map(minuta => (
          <div key={minuta.id} className={`glass-panel p-5 border ${minuta.firmado ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-panel-border'}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-mono font-bold text-accent-color bg-accent-color/10 px-2 py-0.5 rounded border border-accent-color/30">{minuta.numero}</span>
                  <span className="text-xs text-text-secondary">{TIPOS[minuta.tipo]}</span>
                  {minuta.firmado ? (
                    <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">✅ Confirmada</span>
                  ) : (
                    <span className="text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 px-2 py-0.5 rounded-full">⏳ Sin confirmar</span>
                  )}
                </div>
                <p className="text-sm text-white">{new Date(minuta.fecha).toLocaleDateString('es-ES', { day:'numeric', month:'long', year:'numeric' })}</p>
                {minuta.asistentes && <p className="text-xs text-text-secondary mt-1 flex items-center gap-1"><Users size={11}/> {minuta.asistentes}</p>}
                {minuta.acuerdos && (
                  <div className="mt-3 p-3 bg-black/20 rounded border border-white/5">
                    <p className="text-xs font-semibold text-accent-color mb-1">Acuerdos:</p>
                    <p className="text-xs text-text-secondary whitespace-pre-wrap">{minuta.acuerdos}</p>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <button onClick={() => downloadMinuta(minuta)} className="flex items-center gap-1 text-xs bg-panel-bg border border-panel-border hover:bg-sidebar-item-hover text-white px-3 py-1.5 rounded transition-colors">
                  <Download size={12}/> Descargar
                </button>
                {workspaceToken && (
                  <button onClick={() => uploadToDrive(minuta)} disabled={uploadingDrive} className="flex items-center gap-1 text-xs bg-blue-500/20 border border-blue-500/30 hover:bg-blue-500/30 text-blue-400 px-3 py-1.5 rounded transition-colors disabled:opacity-50">
                    <Cloud size={12}/> {uploadingDrive ? 'Subiendo...' : 'Subir a Drive'}
                  </button>
                )}
                {!minuta.firmado && (
                  <button onClick={() => setMinutas(minutas.map(m => m.id === minuta.id ? {...m, firmado: true} : m))} className="flex items-center gap-1 text-xs bg-emerald-500/20 border border-emerald-500/30 hover:bg-emerald-500/30 text-emerald-400 px-3 py-1.5 rounded transition-colors">
                    <CheckCircle size={12}/> Confirmar
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================
// MAIN PAGE: CollegeCommunications
// ============================================================
const CollegeCommunications = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tenants } = useContext(AppContext);
  const [activeTab, setActiveTab] = useState('gmail');

  const tenant = tenants.find(t => String(t.id) === String(id));
  if (!tenant) return <div className="p-10 text-center text-text-primary">Colegio no encontrado. <button onClick={() => navigate('/')} className="text-accent-color">Volver</button></div>;

  const tabs = [
    { id: 'gmail', label: 'Timeline Gmail', icon: <Mail size={16}/> },
    { id: 'meetings', label: 'Reuniones', icon: <Calendar size={16}/> },
    { id: 'minutas', label: 'Minutas', icon: <FileText size={16}/> },
  ];

  return (
    <div className="min-h-screen bg-bg-color font-sans text-text-primary">
      <header className="sticky top-0 z-20 px-6 py-4 border-b border-panel-border bg-bg-surface/90 backdrop-blur-md shadow-md">
        <div className="max-w-5xl mx-auto flex items-center gap-4">
          <button onClick={() => navigate(`/colegios/${id}`)} className="w-10 h-10 rounded-lg flex items-center justify-center bg-panel-bg hover:bg-sidebar-item-hover text-text-secondary border border-panel-border transition-colors">
            <ChevronLeft size={20}/>
          </button>
          <div>
            <h1 className="text-xl font-bold text-white">Comunicaciones — {tenant.name}</h1>
            <p className="text-sm text-text-secondary">{tenant.email}</p>
          </div>
        </div>
      </header>

      <div className="px-6 border-b border-panel-border bg-bg-surface">
        <div className="max-w-5xl mx-auto flex gap-1">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.id ? 'border-accent-color text-accent-color' : 'border-transparent text-text-secondary hover:text-white'}`}>
              {tab.icon}{tab.label}
            </button>
          ))}
        </div>
      </div>

      <main className="p-6 max-w-5xl mx-auto">
        {activeTab === 'gmail' && <GmailTimeline tenantEmail={tenant.email} tenantName={tenant.name}/>}
        {activeTab === 'meetings' && <MeetingTracker tenantId={tenant.id} tenantName={tenant.name} tenantEmail={tenant.email}/>}
        {activeTab === 'minutas' && <MinutaGenerator tenantName={tenant.name} tenantEmail={tenant.email}/>}
      </main>
    </div>
  );
};

export default CollegeCommunications;
