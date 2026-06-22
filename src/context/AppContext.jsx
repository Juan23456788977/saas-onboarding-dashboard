import React, { createContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  linkWithPopup,
  signInWithPopup
} from 'firebase/auth';
import {
  collection, doc, onSnapshot, setDoc, addDoc, updateDoc,
  query, orderBy, serverTimestamp, getDoc, writeBatch
} from 'firebase/firestore';
import {
  ref, uploadBytesResumable, getDownloadURL, deleteObject
} from 'firebase/storage';
import { auth, db, storage } from '../firebase';
import initialData from '../data.json';

export const AppContext = createContext();

// ── Settings por defecto (se suben a Firestore en el primer arranque) ──
const DEFAULT_SETTINGS = {
  notifyRedAlerts: true,
  autoAssignSurvey: true,
  diasRiesgo: 7,
  diasSeguimiento: 14,
  defaultModules: { mallaCurricular: true, competencias: true, induccionTecnica: true },
  pms: ['Juan Cortez', 'Maria Peraza', 'Luis Garcia'],
  templates: [
    {
      id: 'tpl-est-1',
      name: 'Estudiantes — Año Escolar 2024-25',
      type: 'estudiantes',
      createdAt: new Date().toISOString(),
      createdBy: 'sistema',
      sampleFileUrl: null,
      sampleFileName: null,
      columns: [
        { name: 'Cédula de Identidad', type: 'Cédula', required: true, formatValidator: 'cedula', formatHint: 'Formato: V-XXXXXXXX / E-XXXXXXXX / P-XXXXXXXX', formatExample: 'V-12345678' },
        { name: '¿Es cédula escolar?', type: 'Lista (Si/No)', required: true, formatValidator: 'si_no', formatHint: "Solo se acepta 'Sí' o 'No'", formatExample: 'Sí' },
        { name: 'Nombres', type: 'Texto', required: true },
        { name: 'Apellidos', type: 'Texto', required: true },
        { name: 'Correo electrónico', type: 'Email', required: false, formatValidator: 'email_opcional' },
        { name: 'Dirección de habitación', type: 'Texto', required: false },
        { name: 'Telefono móvil', type: 'Número', required: false },
        { name: 'Estado de nacimiento', type: 'Texto', required: true },
        { name: 'Municipio de nacimiento', type: 'Texto', required: true },
        { name: 'Género (m/f)', type: 'Lista', required: true, formatValidator: 'genero', formatHint: "Solo 'm' o 'f' en minúscula", formatExample: 'm' },
        { name: 'Fecha de Nacimiento (AAAA-MM-DD)', type: 'Fecha', required: true, formatValidator: 'fecha', formatHint: 'Formato obligatorio: AAAA-MM-DD', formatExample: '2006-06-15' }
      ]
    },
    {
      id: 'tpl-rep-1',
      name: 'Representantes — Año Escolar 2024-25',
      type: 'representantes',
      createdAt: new Date().toISOString(),
      createdBy: 'sistema',
      sampleFileUrl: null,
      sampleFileName: null,
      columns: [
        { name: 'Cédula del Estudiante', type: 'Número', required: true },
        { name: 'Tipo de Relación', type: 'Lista', required: true },
        { name: 'Cédula del Representante', type: 'Número', required: true },
        { name: 'Nombre', type: 'Texto', required: true },
        { name: 'Apellido', type: 'Texto', required: true },
        { name: 'Teléfono Móvil', type: 'Número', required: true },
        { name: 'Correo Electrónico', type: 'Email', required: false }
      ]
    }
  ],
  emailTemplates: {
    encuesta: {
      subject: 'Akdemia: Encuesta Inicial de Implementación - {{nombre_colegio}}',
      body: 'Hola equipo de {{nombre_colegio}},\n\n¡Bienvenidos a Akdemia! Para dar inicio formal a su implementación, necesitamos que completen nuestra breve encuesta inicial.\n\nPor favor, ingresen al siguiente enlace:\n{{link_drive}}\n\nSaludos,\nEquipo de Implementación Akdemia',
      linkDrive: 'https://forms.gle/default_encuesta'
    },
    kickoff: {
      subject: 'Akdemia: Agendamiento de Reunión Kick-off - {{nombre_colegio}}',
      body: 'Hola equipo de {{nombre_colegio}},\n\nEl siguiente paso es agendar nuestra reunión de Kick-off.\n\nPor favor seleccionen un horario en nuestro calendario:\n{{link_calendly}}\n\nSaludos,\nEquipo de Implementación Akdemia',
      linkDrive: 'https://calendly.com/default'
    },
    data: {
      subject: 'Ruta de Implementación Akdemia: Carga de Data Estudiantil - {{nombre_colegio}}',
      body: 'Colegio {{nombre_colegio}},\n\n¡El departamento de Satisfacción al Cliente les da la más cordial bienvenida!\n\nAdjunto encontrarán la plantilla oficial para la carga de data estudiantil.\n\nSaludos,\nEquipo Akdemia',
      linkDrive: 'https://drive.google.com/drive/folders/default'
    }
  }
};

const DEFAULT_STEPS = [
  { id: 1, title: 'Bienvenida', type: 'auto' },
  { id: 2, title: 'Envío de Encuesta de Registro', type: 'auto' },
  { id: 3, title: 'Agendar Reunión Inicial / Kick-off', type: 'auto' },
  { id: 4, title: 'Recopilación de Data Estudiantil y Representantes', type: 'manual' },
  { id: 5, title: 'Validación y Carga de Data en Akdemia', type: 'manual' },
  { id: 6, title: 'Configuración Académica (Malla, Competencias)', type: 'manual' },
  { id: 7, title: 'Refuerzo de Control de Estudio', type: 'manual' },
  { id: 8, title: 'Inducción Técnica a Administradores', type: 'manual' },
  { id: 9, title: 'Inducción Técnica a Docentes', type: 'manual' },
  { id: 10, title: 'Certificación de Reportes', type: 'manual' },
  { id: 11, title: 'Integración de la Comunidad', type: 'manual' }
];

export const AppProvider = ({ children }) => {
  // ── Auth state ──
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [workspaceToken, setWorkspaceToken] = useState(() => sessionStorage.getItem('gw_token') || null);

  // ── Data state ──
  const [tenants, setTenants] = useState([]);
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [notifications, setNotifications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [firestoreReady, setFirestoreReady] = useState(false);

  // ── Theme (always local) ──
  const [theme, setTheme] = useState(() => localStorage.getItem('akdemia_theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('akdemia_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  // ── Firebase Auth listener ──
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        setIsAuthenticated(true);
        // Load user profile from Firestore
        try {
          const profileSnap = await getDoc(doc(db, 'users', user.uid));
          if (profileSnap.exists()) {
            setUserProfile(profileSnap.data());
          } else {
            // Default profile — first time
            const defaultProfile = {
              email: user.email,
              name: user.displayName || user.email.split('@')[0],
              role: user.email === 'jcortez@akdemia.com' ? 'ceo' : 'advisor',
              createdAt: new Date().toISOString()
            };
            await setDoc(doc(db, 'users', user.uid), defaultProfile);
            setUserProfile(defaultProfile);
          }
        } catch (err) {
          console.warn('Could not load user profile:', err.message);
          setUserProfile({ email: user.email, name: user.email, role: 'advisor' });
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        setIsAuthenticated(false);
      }
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  // ── Firestore: real-time listeners (only when authenticated) ──
  useEffect(() => {
    if (!isAuthenticated) return;

    // 1. Settings
    const settingsUnsub = onSnapshot(doc(db, 'settings', 'global'), async (snap) => {
      if (snap.exists()) {
        setSettingsState(snap.data());
      } else {
        // First run: seed settings to Firestore
        try {
          await setDoc(doc(db, 'settings', 'global'), DEFAULT_SETTINGS);
        } catch (e) {
          console.warn('Could not seed settings:', e.message);
        }
      }
      setFirestoreReady(true);
    }, (err) => {
      console.warn('Settings snapshot error:', err.message);
      // Fallback to localStorage
      const saved = localStorage.getItem('akdemia_settings_v4');
      if (saved) setSettingsState(JSON.parse(saved));
      setFirestoreReady(true);
    });

    // 2. Tenants
    const tenantsUnsub = onSnapshot(collection(db, 'tenants'), async (snap) => {
      if (snap.empty) {
        // First run: seed initial tenants from data.json
        try {
          const batch = writeBatch(db);
          initialData.forEach(tenant => {
            const accessToken = Math.random().toString(36).substring(2, 15);
            const tenantRef = doc(db, 'tenants', String(tenant.id));
            batch.set(tenantRef, { ...tenant, accessToken });
          });
          await batch.commit();
        } catch (e) {
          console.warn('Could not seed tenants:', e.message);
          // Fallback to localStorage
          const saved = localStorage.getItem('akdemia_tenants_v4');
          setTenants(saved ? JSON.parse(saved) : initialData);
        }
      } else {
        setTenants(snap.docs.map(d => ({ ...d.data(), id: d.id })));
      }
    }, (err) => {
      console.warn('Tenants snapshot error:', err.message);
      const saved = localStorage.getItem('akdemia_tenants_v4');
      setTenants(saved ? JSON.parse(saved) : initialData);
    });

    // 3. Notifications
    const notifUnsub = onSnapshot(
      query(collection(db, 'notifications'), orderBy('timestamp', 'desc')),
      (snap) => {
        setNotifications(snap.docs.map(d => ({ ...d.data(), id: d.id })));
      },
      (err) => {
        console.warn('Notifications snapshot error:', err.message);
        const saved = localStorage.getItem('akdemia_notifications_v1');
        setNotifications(saved ? JSON.parse(saved) : []);
      }
    );

    // 4. Logs
    const logsUnsub = onSnapshot(
      query(collection(db, 'logs'), orderBy('date', 'desc')),
      (snap) => {
        if (!snap.empty) {
          setLogs(snap.docs.map(d => ({ ...d.data(), id: d.id })));
        }
      },
      (err) => {
        console.warn('Logs snapshot error:', err.message);
        const saved = localStorage.getItem('akdemia_logs_v4');
        setLogs(saved ? JSON.parse(saved) : []);
      }
    );

    return () => {
      settingsUnsub();
      tenantsUnsub();
      notifUnsub();
      logsUnsub();
    };
  }, [isAuthenticated]);

  // ── Sub-colección uploads: listener por cada tenant ──
  // Necesario porque Firestore no incluye sub-colecciones al leer el doc padre
  useEffect(() => {
    if (!isAuthenticated || tenants.length === 0) return;

    const unsubs = tenants.map(tenant => {
      const uploadsRef = query(
        collection(db, 'tenants', String(tenant.id), 'uploads'),
        orderBy('uploadedAt', 'desc')
      );
      return onSnapshot(uploadsRef, (snap) => {
        const uploads = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        setTenants(prev => prev.map(t =>
          String(t.id) === String(tenant.id)
            ? { ...t, uploads }
            : t
        ));
      }, (err) => {
        console.warn(`Uploads listener error for tenant ${tenant.id}:`, err.message);
      });
    });

    return () => unsubs.forEach(u => u());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, tenants.length]);


  // ── Auth functions ──
  const login = async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email.toLowerCase().trim(), password);
      return { success: true };
    } catch (err) {
      // Friendly error messages
      const msg = err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential'
        ? 'Correo o contraseña incorrectos'
        : err.code === 'auth/too-many-requests'
          ? 'Demasiados intentos. Intenta en unos minutos.'
          : err.message;
      return { success: false, error: msg };
    }
  };

  const connectGoogleWorkspace = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('https://www.googleapis.com/auth/gmail.readonly');
      provider.addScope('https://www.googleapis.com/auth/calendar.readonly');
      provider.addScope('https://www.googleapis.com/auth/drive.readonly');
      
      let result;
      if (currentUser) {
        // Link to existing user if logged in
        result = await linkWithPopup(currentUser, provider).catch(async (error) => {
          if (error.code === 'auth/credential-already-in-use' || error.code === 'auth/provider-already-linked') {
             // If already linked, just sign in with popup to get a fresh token
             return await signInWithPopup(auth, provider);
          }
          throw error;
        });
      } else {
        result = await signInWithPopup(auth, provider);
      }
      
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      if (token) {
        sessionStorage.setItem('gw_token', token);
        setWorkspaceToken(token);
        return { success: true };
      } else {
        return { success: false, error: 'No se obtuvo token de acceso' };
      }
    } catch (error) {
      console.error('Error connecting Google Workspace:', error);
      return { success: false, error: error.message };
    }
  };

  const disconnectGoogleWorkspace = () => {
    sessionStorage.removeItem('gw_token');
    setWorkspaceToken(null);
  };

  const logout = async () => {
    await signOut(auth);
  };

  // ── Firestore helpers ──
  const addLog = useCallback(async (college, action, status) => {
    const newLog = {
      date: new Date().toISOString(),
      college,
      user: currentUser?.email || 'Auto',
      action,
      status
    };
    try {
      await addDoc(collection(db, 'logs'), newLog);
    } catch {
      setLogs(prev => [{ id: Date.now(), ...newLog }, ...prev]);
    }
  }, [currentUser]);

  const updateSettings = async (newSettings) => {
    try {
      await setDoc(doc(db, 'settings', 'global'), newSettings);
    } catch (e) {
      console.warn('Settings write error:', e.message);
      setSettingsState(newSettings);
      localStorage.setItem('akdemia_settings_v4', JSON.stringify(newSettings));
    }
    addLog('Sistema', 'Configuraciones globales actualizadas', 'Éxito');
  };

  const updateStepStatus = async (tenantId, stepId, status) => {
    const tenant = tenants.find(t => String(t.id) === String(tenantId));
    if (!tenant) return;

    const updatedSteps = tenant.steps.map(step => {
      if (step.id === stepId) {
        if (step.status !== status) {
          addLog(tenant.name, `'${step.title}' cambió de '${step.status}' a '${status}'`, 'Éxito');
        }
        return { ...step, status, completedAt: status === 'completed' ? new Date().toISOString() : null };
      }
      return step;
    });

    const completedSteps = updatedSteps.filter(s => s.status === 'completed').length;
    const overallProgress = Math.round((completedSteps / updatedSteps.length) * 100);

    try {
      await updateDoc(doc(db, 'tenants', String(tenantId)), { steps: updatedSteps, overallProgress });
    } catch (e) {
      console.warn('Step update error:', e.message);
      setTenants(prev => prev.map(t => String(t.id) === String(tenantId)
        ? { ...t, steps: updatedSteps, overallProgress } : t));
    }
  };

  const toggleModule = async (tenantId, moduleKey) => {
    const tenant = tenants.find(t => String(t.id) === String(tenantId));
    if (!tenant) return;
    const newValue = !tenant.modules[moduleKey];
    try {
      await updateDoc(doc(db, 'tenants', String(tenantId)), {
        [`modules.${moduleKey}`]: newValue
      });
    } catch (e) {
      setTenants(prev => prev.map(t => String(t.id) === String(tenantId)
        ? { ...t, modules: { ...t.modules, [moduleKey]: newValue } } : t));
    }
    addLog(tenant.name, `Módulo ${moduleKey} → ${newValue ? 'Activado' : 'Desactivado'}`, 'Éxito');
  };

  const executeAction = async (tenantId, actionName) => {
    const tenant = tenants.find(t => String(t.id) === String(tenantId));
    if (!tenant) return;

    const actionMap = {
      'Envío de Encuesta': { tmpl: settings.emailTemplates?.encuesta, stepId: 2, type: 'encuesta' },
      'Reunión Kick-off Agendada': { tmpl: settings.emailTemplates?.kickoff, stepId: 3, type: 'kickoff' },
      'Solicitud Carga Data': { tmpl: settings.emailTemplates?.data, stepId: 4, type: 'data' }
    };
    const action = actionMap[actionName];
    if (!action?.tmpl) return;

    const subject = action.tmpl.subject.replace(/{{nombre_colegio}}/g, tenant.name);
    const body = action.tmpl.body
      .replace(/{{nombre_colegio}}/g, tenant.name)
      .replace(/{{link_drive}}/g, action.tmpl.linkDrive || '')
      .replace(/{{link_calendly}}/g, action.tmpl.linkDrive || '');

    window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${tenant.email}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank');

    const timestamp = new Date().toISOString();
    try {
      await updateDoc(doc(db, 'tenants', String(tenantId)), {
        [`emailSentAt_${action.type}`]: timestamp
      });
    } catch (e) {
      setTenants(prev => prev.map(t => String(t.id) === String(tenantId)
        ? { ...t, [`emailSentAt_${action.type}`]: timestamp } : t));
    }

    if (action.stepId) updateStepStatus(tenantId, action.stepId, 'completed');
    addLog(tenant.name, `Acción: ${actionName} (Gmail abierto)`, 'Éxito');
  };

  // ── Upload a archivo real → Firebase Storage ──
  const addUpload = async (tenantId, uploadData, file) => {
    const tenant = tenants.find(t => String(t.id) === String(tenantId));
    const uploadRecord = {
      ...uploadData,
      uploadedAt: new Date().toISOString(),
      uploadedBy: currentUser?.email || userProfile?.email || 'Colegio',
      storageRef: null,
      downloadUrl: null
    };

    // Si la carga fue aceptada Y hay un archivo real, lo subimos a Storage
    if (uploadData.status === 'accepted' && file) {
      try {
        const storageRef = ref(storage, `uploads/${tenantId}/${Date.now()}_${file.name}`);
        const snapshot = await uploadBytesResumable(storageRef, file);
        const downloadUrl = await getDownloadURL(snapshot.ref);
        uploadRecord.storageRef = snapshot.ref.fullPath;
        uploadRecord.downloadUrl = downloadUrl;
      } catch (e) {
        console.warn('Storage upload error:', e.message);
      }
    }

    try {
      await addDoc(collection(db, 'tenants', String(tenantId), 'uploads'), uploadRecord);
    } catch (e) {
      console.warn('Upload record error:', e.message);
      setTenants(prev => prev.map(t => {
        if (String(t.id) !== String(tenantId)) return t;
        return { ...t, uploads: [{ id: `upl-${Date.now()}`, ...uploadRecord }, ...(t.uploads || [])] };
      }));
    }

    addLog(uploadData.tenantName || tenant?.name || '', `Carga: ${uploadData.fileName} — ${uploadData.status === 'accepted' ? 'Aceptada ✅' : 'Rechazada ❌'}`, uploadData.status === 'accepted' ? 'Éxito' : 'Error');

    if (uploadData.status === 'rejected') {
      addNotification({
        type: 'upload_error',
        tenantId,
        tenantName: uploadData.tenantName || tenant?.name || 'Colegio',
        advisorEmail: tenant?.pmEmail || '',
        asesor: tenant?.pm || 'Sin Asignar',
        fileName: uploadData.fileName,
        templateName: uploadData.templateName,
        errors: uploadData.errors || [],
        timestamp: new Date().toISOString(),
        read: false
      });
    }
  };

  const addNotification = async (notif) => {
    const newNotif = { ...notif, timestamp: new Date().toISOString(), read: false };
    try {
      await addDoc(collection(db, 'notifications'), newNotif);
    } catch (e) {
      setNotifications(prev => [{ id: `notif-${Date.now()}`, ...newNotif }, ...prev]);
    }
  };

  const markNotificationRead = async (notifId) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch {
      setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, read: true } : n));
    }
  };

  const clearNotifications = async () => {
    try {
      const batch = writeBatch(db);
      notifications.forEach(n => batch.delete(doc(db, 'notifications', n.id)));
      await batch.commit();
    } catch {
      setNotifications([]);
    }
  };

  // ── Upload de plantilla de muestra a Storage ──
  const uploadSampleFile = async (templateId, file) => {
    const storageRef = ref(storage, `samples/${templateId}/${file.name}`);
    const snapshot = await uploadBytesResumable(storageRef, file);
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return { downloadUrl, fileName: file.name, storageRef: snapshot.ref.fullPath };
  };

  const addTenant = async (name, studentsCount, pmName) => {
    let initialSteps = DEFAULT_STEPS.map(s => ({ ...s, status: 'pending', completedAt: null }));
    if (settings.autoAssignSurvey) {
      initialSteps = initialSteps.map(s =>
        s.id === 2 ? { ...s, status: 'completed', completedAt: new Date().toISOString() } : s
      );
    }

    const accessToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const newTenant = {
      name,
      email: 'contacto@nuevo.edu',
      pm: pmName || 'Sin Asignar',
      pmEmail: '',
      students: parseInt(studentsCount) || 0,
      overallProgress: settings.autoAssignSurvey ? Math.round((1 / 11) * 100) : 0,
      steps: initialSteps,
      modules: { ...settings.defaultModules },
      dashDeployed: false,
      accessToken,
      createdAt: new Date().toISOString()
    };

    try {
      const docRef = await addDoc(collection(db, 'tenants'), newTenant);
      addLog(name, `Colegio Registrado (${parseInt(studentsCount) || 0} estudiantes)`, 'Éxito');
      return docRef.id;
    } catch (e) {
      console.warn('Add tenant error:', e.message);
      const newId = String(Date.now());
      setTenants(prev => [...prev, { id: newId, ...newTenant }]);
      addLog(name, `Colegio Registrado (modo offline)`, 'Éxito');
      return newId;
    }
  };

  // El currentUser consolidado para el resto de la app
  const currentUserMerged = currentUser ? {
    uid: currentUser.uid,
    email: currentUser.email,
    name: userProfile?.name || currentUser.displayName || currentUser.email,
    role: userProfile?.role || 'advisor',
    initials: (userProfile?.name || currentUser.email || '?').substring(0, 2).toUpperCase()
  } : null;

  return (
    <AppContext.Provider value={{
      // Data
      tenants, logs, settings, notifications,
      // Auth
      isAuthenticated, authLoading, currentUser: currentUserMerged, login, logout,
      workspaceToken, connectGoogleWorkspace, disconnectGoogleWorkspace,
      // Actions
      updateStepStatus, toggleModule, executeAction, addTenant,
      addUpload, addNotification, markNotificationRead, clearNotifications,
      updateSettings, uploadSampleFile,
      // UI
      theme, toggleTheme,
      // Status
      firestoreReady
    }}>
      {children}
    </AppContext.Provider>
  );
};
