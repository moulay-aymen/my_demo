import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { getInitialData } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'database.json');
const PORT = process.env.PORT || 3001;

// Mot de passe admin vérifié UNIQUEMENT côté serveur (configurable via variable d'environnement)
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin2026';

// Stockage en mémoire des tokens de session valides
const activeSessions = new Set();

// Clients connectés au flux temps réel (Server-Sent Events)
let sseClients = [];

const app = express();
app.use(cors());
app.use(express.json());

// Lecture / écriture du fichier database.json
function readDB() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = getInitialData();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function broadcastEvent(eventType, payload) {
  const data = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
  sseClients.forEach((client) => client.res.write(data));
}

// Middleware d'authentification admin
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : req.query.token;
  if (!token || !activeSessions.has(token)) {
    return res.status(401).json({ error: 'Accès non autorisé. Session invalide ou expirée.' });
  }
  next();
}

// Initialisation de la base au démarrage
readDB();

// --- ROUTES PUBLIQUES ---

// Récupérer le menu visible côté client
app.get('/api/menu', (req, res) => {
  const db = readDB();
  res.json(db.menu.filter((item) => item.available));
});

// Créer une commande client
app.post('/api/orders', (req, res) => {
  const { customerName, phone, mode, items } = req.body;
  if (!customerName || !phone || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Veuillez renseigner tous les champs et ajouter au moins un plat.' });
  }

  const db = readDB();
  const total = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

  // Mise à jour des ventes par plat
  items.forEach((orderedItem) => {
    const dish = db.menu.find((d) => d.id === orderedItem.id);
    if (dish) dish.sales = (dish.sales || 0) + Number(orderedItem.quantity);
  });

  const newOrder = {
    id: `ORD-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    customerName: customerName.trim(),
    phone: phone.trim(),
    mode: ['sur place', 'emporter', 'livraison'].includes(mode) ? mode : 'emporter',
    items,
    total,
    status: 'Reçue',
    createdAt: new Date().toISOString(),
  };

  db.orders.unshift(newOrder);
  writeDB(db);

  // Diffusion temps réel au dashboard manager
  broadcastEvent('new_order', newOrder);
  res.status(201).json(newOrder);
});

// Suivre le statut d'une commande côté client
app.get('/api/orders/:id', (req, res) => {
  const db = readDB();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Commande introuvable.' });
  res.json({ id: order.id, status: order.status, total: order.total, mode: order.mode, createdAt: order.createdAt });
});

// Créer une réservation client
app.post('/api/reservations', (req, res) => {
  const { name, email, phone, date, time, guests, notes } = req.body;
  if (!name || !phone || !date || !time || !guests) {
    return res.status(400).json({ error: 'Informations de réservation incomplètes.' });
  }

  const db = readDB();
  const newRes = {
    id: `RES-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    name: name.trim(),
    email: (email || '').trim(),
    phone: phone.trim(),
    date,
    time,
    guests: Number(guests),
    notes: (notes || '').trim(),
    status: 'En attente',
    createdAt: new Date().toISOString(),
  };

  db.reservations.unshift(newRes);
  writeDB(db);

  broadcastEvent('new_reservation', newRes);
  res.status(201).json(newRes);
});

// --- AUTHENTIFICATION ADMIN ---

app.post('/api/auth/login', (req, res) => {
  const { password } = req.body;
  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Mot de passe incorrect.' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  activeSessions.add(token);
  res.json({ token });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  const token = (req.headers.authorization || '').slice(7);
  activeSessions.delete(token);
  res.json({ ok: true });
});

// --- ROUTES ADMIN PROTÉGÉES ---

// Flux Server-Sent Events (temps réel)
app.get('/api/admin/stream', requireAuth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const clientId = crypto.randomUUID();
  sseClients.push({ id: clientId, res });

  req.on('close', () => {
    sseClients = sseClients.filter((c) => c.id !== clientId);
  });
});

// Vue globale du dashboard (commandes, réservations, menu complet, stats)
app.get('/api/admin/overview', requireAuth, (req, res) => {
  const db = readDB();
  const revenue = db.orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const topDish = [...db.menu].sort((a, b) => (b.sales || 0) - (a.sales || 0))[0] || null;

  res.json({
    orders: db.orders,
    reservations: db.reservations,
    menu: db.menu,
    stats: {
      ordersCount: db.orders.length,
      revenue,
      reservationsCount: db.reservations.length,
      topDish: topDish ? { name: topDish.name, sales: topDish.sales } : { name: '—', sales: 0 },
    },
  });
});

// Mettre à jour le statut d'une commande
app.patch('/api/admin/orders/:id', requireAuth, (req, res) => {
  const { status } = req.body;
  const db = readDB();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Commande introuvable.' });

  order.status = status;
  writeDB(db);
  broadcastEvent('order_updated', order);
  res.json(order);
});

app.delete('/api/admin/orders/:id', requireAuth, (req, res) => {
  const db = readDB();
  db.orders = db.orders.filter((o) => o.id !== req.params.id);
  writeDB(db);
  broadcastEvent('order_deleted', { id: req.params.id });
  res.json({ ok: true });
});

// Mettre à jour / supprimer une réservation
app.patch('/api/admin/reservations/:id', requireAuth, (req, res) => {
  const { status } = req.body;
  const db = readDB();
  const reservation = db.reservations.find((r) => r.id === req.params.id);
  if (!reservation) return res.status(404).json({ error: 'Réservation introuvable.' });

  reservation.status = status;
  writeDB(db);
  res.json(reservation);
});

app.delete('/api/admin/reservations/:id', requireAuth, (req, res) => {
  const db = readDB();
  db.reservations = db.reservations.filter((r) => r.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

// CRUD Menu
app.post('/api/admin/menu', requireAuth, (req, res) => {
  const db = readDB();
  const newDish = {
    id: `dish-${crypto.randomUUID().slice(0, 6)}`,
    name: req.body.name || 'Nouveau plat',
    category: req.body.category || 'Plats',
    price: Number(req.body.price) || 20,
    description: req.body.description || '',
    image: req.body.image || 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80',
    badges: req.body.badges || [],
    dietary: req.body.dietary || [],
    allergens: req.body.allergens || [],
    available: true,
    sales: 0,
  };
  db.menu.push(newDish);
  writeDB(db);
  res.status(201).json(newDish);
});

app.patch('/api/admin/menu/:id', requireAuth, (req, res) => {
  const db = readDB();
  const dish = db.menu.find((d) => d.id === req.params.id);
  if (!dish) return res.status(404).json({ error: 'Plat introuvable.' });

  Object.assign(dish, req.body);
  if (req.body.price !== undefined) dish.price = Number(req.body.price);
  writeDB(db);
  res.json(dish);
});

app.delete('/api/admin/menu/:id', requireAuth, (req, res) => {
  const db = readDB();
  db.menu = db.menu.filter((d) => d.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

// Réinitialiser la démo
app.post('/api/admin/reset', requireAuth, (req, res) => {
  const initial = getInitialData();
  writeDB(initial);
  broadcastEvent('demo_reset', {});
  res.json({ ok: true, message: 'Base de données réinitialisée.' });
});

// --- SERVIR LE SITE REACT (build Vite) EN PRODUCTION ---
const DIST_PATH = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST_PATH)) {
  app.use(express.static(DIST_PATH));
  // Toute route non-API renvoie index.html (évite "Cannot GET /")
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(DIST_PATH, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Serveur L'AUREA lancé sur http://localhost:${PORT}`);
});
