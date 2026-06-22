import express from 'express';
import cors from 'cors';
import fs from 'fs';
import cron from 'node-cron';

const app = express();
app.use(cors());
app.use(express.json());

const DB_FILE = './backend/db.json';

// Helper to read DB
const readDB = () => {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch(e) {
    return { tenants: [], logs: [], settings: {} };
  }
};

// Helper to write DB
const writeDB = (data) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

// GET all data
app.get('/api/data', (req, res) => {
  res.json(readDB());
});

// POST to update entire DB (for simplicity)
app.post('/api/data', (req, res) => {
  writeDB(req.body);
  res.json({ success: true });
});

// Webhook to auto-complete "Carga de Data" (Paso 4)
app.post('/api/webhook/carga-data', (req, res) => {
  const { tenantId } = req.body;
  const db = readDB();
  
  const tenantIndex = db.tenants.findIndex(t => t.id == tenantId);
  if (tenantIndex !== -1) {
    const stepIndex = db.tenants[tenantIndex].steps.findIndex(s => s.id === 4);
    if(stepIndex !== -1) {
      db.tenants[tenantIndex].steps[stepIndex].status = 'completed';
      db.tenants[tenantIndex].steps[stepIndex].completedAt = new Date().toISOString();
      
      db.logs.unshift({
        id: Date.now(),
        date: new Date().toISOString(),
        college: db.tenants[tenantIndex].name,
        user: "Sistema (Webhook API)",
        action: "Autocompletar: Carga de Data",
        status: "Éxito"
      });
      
      writeDB(db);
      return res.json({ success: true, message: "Carga de data actualizada automáticamente" });
    }
  }
  res.status(404).json({ error: "Colegio no encontrado" });
});

// Endpoint para verificar correos en Gmail usando conexión MCP
app.post('/api/gmail/check', async (req, res) => {
  const { tenantId, emailContacto } = req.body;
  const db = readDB();
  
  const tenant = db.tenants.find(t => t.id == tenantId);
  if (!tenant) return res.status(404).json({ error: "Colegio no encontrado" });

  console.log(`[MCP] Conectando con servidor MCP Gmail para buscar correos de: ${emailContacto || tenant.email}`);
  
  // Simulación de la respuesta del MCP: Buscando "search_emails"
  // En un entorno de producción, aquí se inicializaría el @modelcontextprotocol/sdk/client/stdio
  // conectado a /home/akdemia/.gemini/antigravity/mcp/gmail
  
  setTimeout(() => {
    // Simular que encontró respuesta
    const encontroRespuesta = Math.random() > 0.3; // 70% de probabilidad de éxito para la demo
    
    if (encontroRespuesta) {
      db.logs.unshift({
        id: Date.now(),
        date: new Date().toISOString(),
        college: tenant.name,
        user: "Sistema (MCP Gmail)",
        action: `Verificación exitosa: Respuesta recibida de ${emailContacto || tenant.email}`,
        status: "Éxito"
      });
      writeDB(db);
      res.json({ success: true, message: "¡Se encontró una respuesta del cliente con la data requerida!", hasReply: true });
    } else {
      db.logs.unshift({
        id: Date.now(),
        date: new Date().toISOString(),
        college: tenant.name,
        user: "Sistema (MCP Gmail)",
        action: `Verificación fallida: Sin respuesta de ${emailContacto || tenant.email}`,
        status: "Fallo"
      });
      writeDB(db);
      res.json({ success: true, message: "Aún no hay respuestas de este contacto.", hasReply: false });
    }
  }, 1500);
});

// Endpoint para sincronizar el estado del colegio con Odoo (CRM / Facturación)
app.post('/api/odoo/sync', async (req, res) => {
  const { tenantId } = req.body;
  const db = readDB();
  
  const tenant = db.tenants.find(t => t.id == tenantId);
  if (!tenant) return res.status(404).json({ error: "Colegio no encontrado" });

  console.log(`[ODOO API] Sincronizando datos de ${tenant.name} con Odoo ERP...`);
  
  // Simular conexión y retraso de API
  setTimeout(() => {
    const odooId = tenant.odooId || `ODOO-${Math.floor(Math.random() * 100000)}`;
    
    const tenantIndex = db.tenants.findIndex(t => t.id == tenantId);
    db.tenants[tenantIndex].odooId = odooId;
    db.tenants[tenantIndex].lastOdooSync = new Date().toISOString();
    
    db.logs.unshift({
      id: Date.now(),
      date: new Date().toISOString(),
      college: tenant.name,
      user: "Sistema (Odoo Integration)",
      action: `Sincronización con Odoo ERP exitosa (ID: ${odooId})`,
      status: "Éxito"
    });
    
    writeDB(db);
    res.json({ success: true, message: `Sincronización exitosa con Odoo. ID Asignado: ${odooId}` });
  }, 2000);
});

// Cron Job: Ejecuta cada minuto para testing (en prod sería "0 8 * * *")
cron.schedule('* * * * *', () => {
  console.log('[CRON] Revisando salud de proyectos para Alertas Automáticas...');
  const db = readDB();
  if(!db.settings.notifyRedAlerts) return;

  const hoy = new Date();
  let modified = false;

  db.tenants.forEach(tenant => {
    // Si no tiene 100%
    if(tenant.overallProgress < 100) {
      const logsColegio = db.logs.filter(l => l.college === tenant.name);
      const ultimaActividad = logsColegio.length > 0 ? new Date(logsColegio[0].date) : new Date();
      const diasInactivo = Math.floor((hoy - ultimaActividad) / (1000 * 60 * 60 * 24));

      if (diasInactivo > 7) {
        // Enviar Alerta simulada si no se ha alertado hoy
        const alertAlreadySentToday = db.logs.find(l => 
          l.college === tenant.name && 
          l.action === "Alerta Automática (Proyecto Inactivo)" &&
          Math.floor((hoy - new Date(l.date)) / (1000 * 60 * 60 * 24)) === 0
        );

        if(!alertAlreadySentToday) {
          console.log(`[ALERTA ENVIADA] Correo enviado a PM de ${tenant.name} por inactividad de ${diasInactivo} días.`);
          db.logs.unshift({
            id: Date.now() + Math.random(),
            date: new Date().toISOString(),
            college: tenant.name,
            user: "Cron Job Automático",
            action: "Alerta Automática (Proyecto Inactivo)",
            status: "Éxito"
          });
          modified = true;
        }
      }
    }
  });

  if(modified) writeDB(db);
});

app.listen(4000, () => {
  console.log('API Webhook & Cron Server corriendo en http://localhost:4000');
});
