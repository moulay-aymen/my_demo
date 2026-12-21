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

const DEFAULT_DISH_IMAGE =
  'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80';

// Mot de passe admin vérifié UNIQUEMENT côté serveur (configurable via variable d'environnement)
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin2026';

// Stockage en mémoire des tokens de session valides
const activeSessions = new Set();

// Clients connectés au flux temps réel (Server-Sent Events)
let sseClients = [];

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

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

function sanitizeImage(rawImage) {
  if (typeof rawImage !== 'string') return DEFAULT_DISH_IMAGE;
  const trimmed = rawImage.trim();
  if (!trimmed) return DEFAULT_DISH_IMAGE;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) return trimmed;
  return DEFAULT_DISH_IMAGE;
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

// Liste publique des commandes en cours (sans téléphone)
app.get('/api/orders', (req, res) => {
  const db = readDB();
  res.json(
    db.orders.map((o) => ({
      id: o.id,
      customerName: o.customerName,
      mode: o.mode,
      address: o.address || '',
      total: o.total,
      status: o.status,
      createdAt: o.createdAt,
    }))
  );
});

// Créer une commande client
app.post('/api/orders', (req, res) => {
  const { customerName, phone, mode, address = '', items } = req.body;
  const normalizedMode = ['sur place', 'emporter', 'livraison'].includes(mode) ? mode : 'emporter';
  const trimmedAddress = typeof address === 'string' ? address.trim() : '';

  if (!customerName || !phone || !Array.isArray(items) || items.length === 0) {
    return res
      .status(400)
      .json({ error: 'Veuillez renseigner tous les champs et ajouter au moins un plat.' });
  }

  if (normalizedMode === 'livraison' && !trimmedAddress) {
    return res.status(400).json({ error: 'Veuillez renseigner l’adresse de livraison.' });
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
    mode: normalizedMode,
    address: normalizedMode === 'livraison' ? trimmedAddress : '',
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
  res.json({
    id: order.id,
    customerName: order.customerName,
    status: order.status,
    total: order.total,
    mode: order.mode,
    address: order.address || '',
    items: order.items,
    createdAt: order.createdAt,
  });
});

// Retirer / annuler une commande côté client
app.delete('/api/orders/:id', (req, res) => {
  const db = readDB();
  const exists = db.orders.some((o) => o.id === req.params.id);
  if (!exists) return res.status(404).json({ error: 'Commande introuvable.' });

  db.orders = db.orders.filter((o) => o.id !== req.params.id);
  writeDB(db);
  broadcastEvent('order_deleted', { id: req.params.id });
  res.json({ ok: true });
});

// Liste publique des réservations en cours (sans téléphone ni email)
app.get('/api/reservations', (req, res) => {
  const db = readDB();
  res.json(
    db.reservations.map((r) => ({
      id: r.id,
      name: r.name,
      date: r.date,
      time: r.time,
      guests: r.guests,
      status: r.status,
      createdAt: r.createdAt,
    }))
  );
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

// Suivre le statut d'une réservation côté client
app.get('/api/reservations/:id', (req, res) => {
  const db = readDB();
  const reservation = db.reservations.find((r) => r.id === req.params.id);
  if (!reservation) return res.status(404).json({ error: 'Réservation introuvable.' });
  res.json({
    id: reservation.id,
    name: reservation.name,
    date: reservation.date,
    time: reservation.time,
    guests: reservation.guests,
    status: reservation.status,
    createdAt: reservation.createdAt,
  });
});

// Retirer / annuler une réservation côté client
app.delete('/api/reservations/:id', (req, res) => {
  const db = readDB();
  const exists = db.reservations.some((r) => r.id === req.params.id);
  if (!exists) return res.status(404).json({ error: 'Réservation introuvable.' });

  db.reservations = db.reservations.filter((r) => r.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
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

// Créer une commande en présentiel (sur place / à emporter / livraison)
app.post('/api/admin/orders', requireAuth, (req, res) => {
  const { customerName, phone = '', mode = 'sur place', address = '', items = [] } = req.body ?? {};

  if (!customerName || typeof customerName !== 'string' || !customerName.trim()) {
    return res.status(400).json({ error: 'Le nom du client ou le numéro de table est requis.' });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Au moins un plat est requis.' });
  }

  const db = readDB();

  const normalizedItems = items
    .map((raw) => {
      const dish = db.menu.find((d) => String(d.id) === String(raw.id));
      const qty = Math.max(1, Number.parseInt(raw.quantity ?? 1, 10) || 1);
      if (!dish) return null;
      return {
        id: dish.id,
        name: dish.name,
        price: Number(dish.price),
        quantity: qty,
      };
    })
    .filter(Boolean);

  if (normalizedItems.length === 0) {
    return res.status(400).json({ error: 'Aucun plat valide trouvé dans la carte.' });
  }

  const total = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const normalizedMode = ['sur place', 'emporter', 'livraison'].includes(
    String(mode).toLowerCase()
  )
    ? String(mode).toLowerCase()
    : 'sur place';
  const trimmedAddress = typeof address === 'string' ? address.trim() : '';

  for (const item of normalizedItems) {
    const dish = db.menu.find((d) => d.id === item.id);
    if (dish) dish.sales = Number(dish.sales || 0) + item.quantity;
  }

  const newOrder = {
    id: `ORD-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    customerName: customerName.trim(),
    phone: typeof phone === 'string' ? phone.trim() : '',
    mode: normalizedMode,
    address: normalizedMode === 'livraison' ? trimmedAddress : '',
    items: normalizedItems,
    total,
    status: 'Reçue',
    createdAt: new Date().toISOString(),
  };

  db.orders.unshift(newOrder);
  writeDB(db);

  broadcastEvent('new_order', newOrder);
  res.status(201).json(newOrder);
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
  const price = Number(req.body.price);
  const newDish = {
    id: `dish-${crypto.randomUUID().slice(0, 6)}`,
    name:
      typeof req.body.name === 'string' && req.body.name.trim()
        ? req.body.name.trim()
        : 'Nouveau plat',
    category: req.body.category || 'Plats',
    price: Number.isFinite(price) && price >= 0 ? price : 20,
    description: typeof req.body.description === 'string' ? req.body.description.trim() : '',
    image: sanitizeImage(req.body.image),
    badges: Array.isArray(req.body.badges) ? req.body.badges : [],
    dietary: Array.isArray(req.body.dietary) ? req.body.dietary : [],
    allergens: Array.isArray(req.body.allergens) ? req.body.allergens : [],
    available: true,
    sales: 0,
  };
  db.menu.push(newDish);
  writeDB(db);
  broadcastEvent('menu_updated', db.menu);
  res.status(201).json(newDish);
});

app.patch('/api/admin/menu/:id', requireAuth, (req, res) => {
  const db = readDB();
  const dish = db.menu.find((d) => d.id === req.params.id);
  if (!dish) return res.status(404).json({ error: 'Plat introuvable.' });

  const { name, category, price, description, image, badges, dietary, allergens, available } =
    req.body ?? {};
  if (typeof name === 'string') dish.name = name.trim();
  if (typeof category === 'string') dish.category = category;
  if (price !== undefined) dish.price = Number(price);
  if (typeof description === 'string') dish.description = description.trim();
  if (image !== undefined) dish.image = sanitizeImage(image);
  if (Array.isArray(badges)) dish.badges = badges;
  if (Array.isArray(dietary)) dish.dietary = dietary;
  if (Array.isArray(allergens)) dish.allergens = allergens;
  if (typeof available === 'boolean') dish.available = available;

  writeDB(db);
  broadcastEvent('menu_updated', db.menu);
  res.json(dish);
});

app.delete('/api/admin/menu/:id', requireAuth, (req, res) => {
  const db = readDB();
  const before = db.menu.length;
  db.menu = db.menu.filter((d) => d.id !== req.params.id);
  if (db.menu.length === before) {
    return res.status(404).json({ error: 'Plat introuvable.' });
  }
  writeDB(db);
  broadcastEvent('menu_updated', db.menu);
  res.json({ ok: true, id: req.params.id });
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