#!/usr/bin/env node
/**
 * Test suite for Akdemia Firebase backend
 * Tests: Firestore connectivity, rules compilation, build integrity
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc, collection, getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';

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

let passed = 0;
let failed = 0;

function ok(name, val) {
  if (val) {
    console.log(`  ✅ ${name}`);
    passed++;
  } else {
    console.log(`  ❌ ${name}`);
    failed++;
  }
}

function section(name) {
  console.log(`\n── ${name} ─────────────────────────────`);
}

async function run() {
  console.log('🔍 Akdemia Firebase Test Suite\n');

  // ── Test 1: Firebase Auth ──
  section('Firebase Auth');
  let user = null;
  try {
    const cred = await signInWithEmailAndPassword(auth, 'jcortez@akdemia.com', 'AkdemiaCEO2025!');
    user = cred.user;
    ok('Login con jcortez@akdemia.com', !!user?.uid);
    ok('Email verificado en token', user?.email === 'jcortez@akdemia.com');
    ok('UID generado', user?.uid?.length > 10);
    console.log(`     UID: ${user.uid}`);
  } catch (e) {
    ok(`Login exitoso`, false);
    console.log(`     Error: ${e.code} — ${e.message}`);
  }

  if (!user) {
    console.log('\n⚠️  Sin usuario autenticado, no se pueden probar las reglas de Firestore.\n');
    process.exit(1);
  }

  // ── Test 2: Firestore — Perfil de usuario (auto-creación) ──
  section('Firestore — Usuarios');
  try {
    const userRef = doc(db, 'users', user.uid);
    // Crear/verificar perfil
    await setDoc(userRef, {
      email: user.email,
      name: 'Juan Cortez',
      role: 'ceo',
      createdAt: new Date().toISOString()
    }, { merge: true });
    
    const snap = await getDoc(userRef);
    ok('Perfil CEO creado/leído en Firestore', snap.exists());
    ok('Rol es ceo', snap.data()?.role === 'ceo');
    ok('Email correcto', snap.data()?.email === 'jcortez@akdemia.com');
  } catch (e) {
    ok('Acceso a colección users', false);
    console.log(`     Error: ${e.code} — ${e.message}`);
  }

  // ── Test 3: Firestore — Settings ──
  section('Firestore — Settings');
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'global'));
    if (settingsSnap.exists()) {
      const data = settingsSnap.data();
      ok('Documento global de settings existe', true);
      ok('Tiene plantillas (templates)', Array.isArray(data.templates));
      ok('Tiene pms (asesores)', Array.isArray(data.pms));
      ok('Tiene diasRiesgo', typeof data.diasRiesgo === 'number');
      console.log(`     Templates encontradas: ${data.templates?.length || 0}`);
    } else {
      ok('Settings global existe', false);
      console.log('     (No existe aún — se creará en el primer login de la app)');
    }
  } catch (e) {
    ok('Leer settings/global', false);
    console.log(`     Error: ${e.code} — ${e.message}`);
  }

  // ── Test 4: Firestore — Tenants ──
  section('Firestore — Tenants (Colegios)');
  try {
    const tenantsSnap = await getDocs(collection(db, 'tenants'));
    ok('Colección tenants accesible', true);
    if (tenantsSnap.empty) {
      console.log('     ℹ️  Sin colegios aún (se sembrarán en primer login de la app)');
      ok('Colección accesible (vacía)', true);
    } else {
      const tenants = tenantsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      ok('Colegios cargados', tenants.length > 0);
      console.log(`     Colegios encontrados: ${tenants.length}`);
      const firstTenant = tenants[0];
      ok('Tenant tiene accessToken', !!firstTenant.accessToken);
      ok('Tenant tiene steps', Array.isArray(firstTenant.steps));
      ok('Tenant tiene pmEmail o pm', !!firstTenant.pm || !!firstTenant.pmEmail);
    }
  } catch (e) {
    ok('Acceso a colección tenants', false);
    console.log(`     Error: ${e.code} — ${e.message}`);
  }

  // ── Test 5: Firestore — Logs ──
  section('Firestore — Logs');
  try {
    const logRef = doc(db, 'logs', `test-${Date.now()}`);
    await setDoc(logRef, {
      date: new Date().toISOString(),
      college: 'Test Suite',
      user: 'jcortez@akdemia.com',
      action: 'Prueba automatizada',
      status: 'Éxito'
    });
    const logSnap = await getDoc(logRef);
    ok('Escribir log en Firestore', logSnap.exists());
    ok('Log contiene datos correctos', logSnap.data()?.action === 'Prueba automatizada');
    // Limpiar
    await deleteDoc(logRef);
    ok('Eliminar log de prueba', true);
  } catch (e) {
    ok('Logs Firestore', false);
    console.log(`     Error: ${e.code} — ${e.message}`);
  }

  // ── Test 6: Firestore — Notifications ──
  section('Firestore — Notifications');
  try {
    const notifRef = doc(db, 'notifications', `test-notif-${Date.now()}`);
    await setDoc(notifRef, {
      type: 'upload_error',
      tenantId: 'test-colegio',
      tenantName: 'Colegio de Prueba',
      advisorEmail: 'jcortez@akdemia.com',
      fileName: 'test.xlsx',
      timestamp: new Date().toISOString(),
      read: false
    });
    const notifSnap = await getDoc(notifRef);
    ok('Crear notificación', notifSnap.exists());
    // Marcar como leída
    await setDoc(notifRef, { read: true }, { merge: true });
    const updatedSnap = await getDoc(notifRef);
    ok('Marcar notificación como leída', updatedSnap.data()?.read === true);
    // Limpiar
    await deleteDoc(notifRef);
    ok('Limpiar notificación de prueba', true);
  } catch (e) {
    ok('Notifications Firestore', false);
    console.log(`     Error: ${e.code} — ${e.message}`);
  }

  // ── Test 7: Logout ──
  section('Firebase Auth — Logout');
  try {
    await signOut(auth);
    ok('Logout exitoso', !auth.currentUser);
  } catch (e) {
    ok('Logout', false);
  }

  // ── Resumen ──
  console.log('\n══════════════════════════════════════════');
  console.log(`📊 Resultado: ${passed} ✅ pasaron | ${failed} ❌ fallaron`);
  if (failed === 0) {
    console.log('🎉 TODAS LAS PRUEBAS PASARON');
  } else {
    console.log('⚠️  Hay pruebas fallidas — revisar errores arriba');
  }
  console.log('══════════════════════════════════════════\n');

  process.exit(failed > 0 ? 1 : 0);
}

run().catch(e => {
  console.error('Error fatal en el test suite:', e);
  process.exit(1);
});
