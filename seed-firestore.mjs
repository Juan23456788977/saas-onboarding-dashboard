#!/usr/bin/env node
/**
 * Seed script: puebla Firestore con settings iniciales y colegios de prueba
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, collection, addDoc, getDocs } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCfOybLdGsH1HLv56nOpbRTDRhe7gGkr5Q",
  authDomain: "akdemia-onboarding.firebaseapp.com",
  projectId: "akdemia-onboarding",
  storageBucket: "akdemia-onboarding.firebasestorage.app",
  messagingSenderId: "663798095244",
  appId: "1:663798095244:web:acfa4b8ab220fbea5dcaa9",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const DEFAULT_STEPS = [
  { id: 1, title: 'Bienvenida', type: 'auto', status: 'completed', completedAt: new Date().toISOString() },
  { id: 2, title: 'Envío de Encuesta de Registro', type: 'auto', status: 'completed', completedAt: new Date().toISOString() },
  { id: 3, title: 'Agendar Reunión Inicial / Kick-off', type: 'auto', status: 'pending', completedAt: null },
  { id: 4, title: 'Recopilación de Data Estudiantil y Representantes', type: 'manual', status: 'pending', completedAt: null },
  { id: 5, title: 'Validación y Carga de Data en Akdemia', type: 'manual', status: 'pending', completedAt: null },
  { id: 6, title: 'Configuración Académica (Malla, Competencias)', type: 'manual', status: 'pending', completedAt: null },
  { id: 7, title: 'Refuerzo de Control de Estudio', type: 'manual', status: 'pending', completedAt: null },
  { id: 8, title: 'Inducción Técnica a Administradores', type: 'manual', status: 'pending', completedAt: null },
  { id: 9, title: 'Inducción Técnica a Docentes', type: 'manual', status: 'pending', completedAt: null },
  { id: 10, title: 'Certificación de Reportes', type: 'manual', status: 'pending', completedAt: null },
  { id: 11, title: 'Integración de la Comunidad', type: 'manual', status: 'pending', completedAt: null }
];

const INITIAL_SETTINGS = {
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
        { name: 'Nombres', type: 'Texto', required: true, formatHint: 'Nombres completos del estudiante' },
        { name: 'Apellidos', type: 'Texto', required: true, formatHint: 'Apellidos completos del estudiante' },
        { name: 'Correo electrónico', type: 'Email', required: false, formatValidator: 'email_opcional', formatHint: 'Solo correo propio del estudiante' },
        { name: 'Dirección de habitación', type: 'Texto', required: false },
        { name: 'Telefono móvil', type: 'Número', required: false },
        { name: 'Estado de nacimiento', type: 'Texto', required: true },
        { name: 'Municipio de nacimiento', type: 'Texto', required: true },
        { name: 'Género (m/f)', type: 'Lista', required: true, formatValidator: 'genero', formatHint: "Solo 'm' o 'f'", formatExample: 'm' },
        { name: 'Fecha de Nacimiento (AAAA-MM-DD)', type: 'Fecha', required: true, formatValidator: 'fecha', formatHint: 'AAAA-MM-DD', formatExample: '2006-06-15' }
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
      body: 'Hola equipo de {{nombre_colegio}},\n\n¡Bienvenidos a Akdemia! Por favor completen nuestra encuesta inicial:\n{{link_drive}}\n\nSaludos,\nEquipo de Implementación Akdemia',
      linkDrive: 'https://forms.gle/default_encuesta'
    },
    kickoff: {
      subject: 'Akdemia: Agendamiento de Reunión Kick-off - {{nombre_colegio}}',
      body: 'Hola equipo de {{nombre_colegio}},\n\nAgenda tu reunión de Kick-off:\n{{link_calendly}}\n\nSaludos,\nEquipo Akdemia',
      linkDrive: 'https://calendly.com/default'
    },
    data: {
      subject: 'Ruta de Implementación Akdemia: Carga de Data Estudiantil - {{nombre_colegio}}',
      body: 'Colegio {{nombre_colegio}},\n\nAdjunto la plantilla para carga de data estudiantil.\n\nSaludos,\nEquipo Akdemia',
      linkDrive: 'https://drive.google.com/drive/folders/default'
    }
  }
};

const SAMPLE_TENANTS = [
  {
    name: 'U.E. Colegio San José',
    email: 'rectoria@sanjose.edu.ve',
    pm: 'Juan Cortez',
    pmEmail: 'jcortez@akdemia.com',
    students: 850,
    overallProgress: 18,
    dashDeployed: false,
    modules: { mallaCurricular: true, competencias: true, induccionTecnica: true },
    accessToken: 'tk_sanjose_' + Math.random().toString(36).substring(2,10),
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    lastContactAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    lastContactChannel: 'whatsapp',
    steps: DEFAULT_STEPS
  },
  {
    name: 'C.E.I. Los Pinos',
    email: 'direccion@lospinos.edu.ve',
    pm: 'Maria Peraza',
    pmEmail: 'mperaza@akdemia.com',
    students: 320,
    overallProgress: 45,
    dashDeployed: false,
    modules: { mallaCurricular: true, competencias: false, induccionTecnica: true },
    accessToken: 'tk_lospinos_' + Math.random().toString(36).substring(2,10),
    createdAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
    lastContactAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    lastContactChannel: 'email',
    steps: DEFAULT_STEPS.map((s, i) => i < 4 ? { ...s, status: 'completed', completedAt: new Date().toISOString() } : s)
  },
  {
    name: 'Liceo Bolivariano Norte',
    email: 'contacto@liceoboli.edu.ve',
    pm: 'Luis Garcia',
    pmEmail: 'lgarcia@akdemia.com',
    students: 1200,
    overallProgress: 72,
    dashDeployed: true,
    modules: { mallaCurricular: true, competencias: true, induccionTecnica: true },
    accessToken: 'tk_liceoboli_' + Math.random().toString(36).substring(2,10),
    createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
    lastContactAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    lastContactChannel: 'email',
    steps: DEFAULT_STEPS.map((s, i) => i < 8 ? { ...s, status: 'completed', completedAt: new Date().toISOString() } : s)
  }
];

async function seed() {
  console.log('🌱 Akdemia Firestore Seeder\n');

  // Login
  const cred = await signInWithEmailAndPassword(auth, 'jcortez@akdemia.com', 'AkdemiaCEO2025!');
  console.log(`✅ Autenticado como ${cred.user.email}\n`);

  // Seed settings
  console.log('📋 Sembrando settings...');
  await setDoc(doc(db, 'settings', 'global'), INITIAL_SETTINGS);
  console.log('   ✅ Settings global creado');

  // Seed tenants (solo si no hay)
  const existing = await getDocs(collection(db, 'tenants'));
  if (existing.empty) {
    console.log('\n🏫 Sembrando colegios de demostración...');
    for (const tenant of SAMPLE_TENANTS) {
      const ref = await addDoc(collection(db, 'tenants'), tenant);
      console.log(`   ✅ ${tenant.name} → ID: ${ref.id}`);
    }
  } else {
    console.log(`\n🏫 Ya existen ${existing.size} colegio(s) — no se sobreescribe`);
  }

  // Seed CEO user profile
  console.log('\n👤 Sembrando perfil CEO...');
  await setDoc(doc(db, 'users', cred.user.uid), {
    email: 'jcortez@akdemia.com',
    name: 'Juan Cortez',
    role: 'ceo',
    createdAt: new Date().toISOString()
  }, { merge: true });
  console.log('   ✅ Perfil CEO: Juan Cortez (jcortez@akdemia.com)');

  // Log inicial
  await addDoc(collection(db, 'logs'), {
    date: new Date().toISOString(),
    college: 'Sistema',
    user: 'jcortez@akdemia.com',
    action: 'Inicialización del sistema Akdemia Onboarding con Firebase',
    status: 'Éxito'
  });
  console.log('\n📝 Log inicial creado');

  console.log('\n══════════════════════════════════════════');
  console.log('🎉 Seeding completo. La app está lista.');
  console.log('══════════════════════════════════════════\n');
  process.exit(0);
}

seed().catch(e => {
  console.error('Error en seeder:', e.code, e.message);
  process.exit(1);
});
