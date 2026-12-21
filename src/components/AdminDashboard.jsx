import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  ArrowLeft,
  RotateCcw,
  Bell,
  Trash2,
  Eye,
  EyeOff,
  Plus,
  Sun,
  Moon,
  LogOut,
  Printer,
} from 'lucide-react';
import { playOrderChime } from '../utils/sound';
import { printOrderTicket } from '../utils/printTicket';

export default function AdminDashboard({
  open = true,
  onClose,
  onBack,
  embedded = false,
  theme = 'dark',
  onToggleTheme,
}) {
  const [token, setToken] = useState(() => sessionStorage.getItem('admin_token') || '');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState('orders');
  const [overview, setOverview] = useState(null);
  const [banner, setBanner] = useState(null);
  const [unreadOrders, setUnreadOrders] = useState(0);
  const [newDish, setNewDish] = useState({
    name: '',
    category: 'Plats',
    price: '',
    description: '',
    image: '',
  });
  const [imageError, setImageError] = useState('');
  const [menuError, setMenuError] = useState('');

  // Commande en présentiel
  const [orderFormOpen, setOrderFormOpen] = useState(false);
  const [walkIn, setWalkIn] = useState({ phone: '', mode: 'Sur place', address: '' });
  const [draftItems, setDraftItems] = useState([]);
  const [dishCategory, setDishCategory] = useState('Tout');
  const [dishSearch, setDishSearch] = useState('');
  const [orderFeedback, setOrderFeedback] = useState('');

  const prevOverviewRef = useRef(null);
  const handleBack = onBack || onClose;

  const fetchOverview = useCallback(async (activeToken) => {
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        sessionStorage.removeItem('admin_token');
        setToken('');
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      }
    } catch {
      // Silence en cas de coupure ponctuelle
    }
  }, []);

  useEffect(() => {
    if (!open || !token) return;
    fetchOverview(token);

    const es = new EventSource(`/api/admin/stream?token=${encodeURIComponent(token)}`);

    es.addEventListener('new_order', (e) => {
      const order = JSON.parse(e.data);
      playOrderChime();
      setBanner(`Nouvelle commande ${order.id} — ${order.customerName} (${order.total} €)`);
      setUnreadOrders((n) => n + 1);
      setOverview((prev) => {
        if (!prev) return prev;
        if (prev.orders.some((o) => o.id === order.id)) return prev;
        const nextOrders = [order, ...prev.orders];
        const revenue = nextOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
        return {
          ...prev,
          orders: nextOrders,
          stats: { ...prev.stats, ordersCount: nextOrders.length, revenue },
        };
      });
      setTimeout(() => setBanner(null), 5000);
    });

    es.addEventListener('new_reservation', (e) => {
      const reservation = JSON.parse(e.data);
      setOverview((prev) => {
        if (!prev) return prev;
        if (prev.reservations.some((r) => r.id === reservation.id)) return prev;
        const nextReservations = [reservation, ...prev.reservations];
        return {
          ...prev,
          reservations: nextReservations,
          stats: { ...prev.stats, reservationsCount: nextReservations.length },
        };
      });
    });

    es.addEventListener('order_updated', (e) => {
      const updated = JSON.parse(e.data);
      setOverview((prev) =>
        prev
          ? { ...prev, orders: prev.orders.map((o) => (o.id === updated.id ? updated : o)) }
          : prev
      );
    });

    es.addEventListener('order_deleted', (e) => {
      const { id } = JSON.parse(e.data);
      setOverview((prev) => {
        if (!prev) return prev;
        const nextOrders = prev.orders.filter((o) => o.id !== id);
        const revenue = nextOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
        return {
          ...prev,
          orders: nextOrders,
          stats: { ...prev.stats, ordersCount: nextOrders.length, revenue },
        };
      });
    });

    es.addEventListener('menu_updated', (e) => {
      const updatedMenu = JSON.parse(e.data);
      setOverview((prev) => (prev ? { ...prev, menu: updatedMenu } : prev));
    });

    es.addEventListener('demo_reset', () => {
      fetchOverview(token);
    });

    return () => es.close();
  }, [open, token, fetchOverview]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Connexion refusée');
      sessionStorage.setItem('admin_token', data.token);
      setToken(data.token);
      setPassword('');
    } catch (err) {
      setAuthError(err.message);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('admin_token');
    setToken('');
    setOverview(null);
  }

  const availableMenu = (overview?.menu || []).filter((d) => d.available !== false);
  const draftTotal = draftItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );

  function addDraftDish(dish) {
    if (!dish) return;
    setDraftItems((prev) => {
      const existing = prev.find((i) => i.id === dish.id);
      if (existing) {
        return prev.map((i) => (i.id === dish.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { id: dish.id, name: dish.name, price: Number(dish.price), quantity: 1 }];
    });
  }

  function updateDraftQty(id, delta) {
    setDraftItems((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }

  async function createWalkInOrder(e) {
    e.preventDefault();
    setOrderFeedback('');
    if (draftItems.length === 0) {
      setOrderFeedback('Ajoutez au moins un plat.');
      return;
    }

    const isDelivery = walkIn.mode.toLowerCase() === 'livraison';
    const trimmedAddress = walkIn.address.trim();
    if (isDelivery && !trimmedAddress) {
      setOrderFeedback('Veuillez renseigner l’adresse de livraison.');
      return;
    }

    const payload = {
      customerName: `Comptoir (${walkIn.mode})`,
      phone: walkIn.phone.trim(),
      mode: walkIn.mode,
      address: isDelivery ? trimmedAddress : '',
      items: draftItems,
    };

    try {
      const res = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });

      let created = null;
      if (res.ok) {
        created = await res.json();
      } else {
        created = {
          id: `ORD-${Date.now().toString().slice(-6)}`,
          ...payload,
          status: 'Reçue',
          total: draftTotal,
          createdAt: new Date().toISOString(),
        };
      }

      setOverview((prev) => {
        if (!prev) return prev;
        if (prev.orders.some((o) => o.id === created.id)) return prev;
        const nextOrders = [created, ...prev.orders];
        const revenue = nextOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
        return {
          ...prev,
          orders: nextOrders,
          stats: { ...prev.stats, ordersCount: nextOrders.length, revenue },
        };
      });

      setWalkIn({ phone: '', mode: 'Sur place', address: '' });
      setDraftItems([]);
      setDishCategory('Tout');
      setDishSearch('');
      setOrderFormOpen(false);
    } catch {
      setOrderFeedback('Erreur réseau lors de la création de la commande.');
    }
  }

  async function updateOrderStatus(order, status) {
    prevOverviewRef.current = overview;

    setOverview((prev) =>
      prev
        ? { ...prev, orders: prev.orders.map((o) => (o.id === order.id ? { ...o, status } : o)) }
        : prev
    );

    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      if (!res.ok && prevOverviewRef.current) setOverview(prevOverviewRef.current);
    } catch {
      if (prevOverviewRef.current) setOverview(prevOverviewRef.current);
    }
  }

  async function deleteOrder(id) {
    prevOverviewRef.current = overview;
    setOverview((prev) => {
      if (!prev) return prev;
      const nextOrders = prev.orders.filter((o) => o.id !== id);
      const revenue = nextOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
      return {
        ...prev,
        orders: nextOrders,
        stats: { ...prev.stats, ordersCount: nextOrders.length, revenue },
      };
    });

    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && prevOverviewRef.current) setOverview(prevOverviewRef.current);
    } catch {
      if (prevOverviewRef.current) setOverview(prevOverviewRef.current);
    }
  }

  async function updateResStatus(id, status) {
    prevOverviewRef.current = overview;
    setOverview((prev) =>
      prev
        ? { ...prev, reservations: prev.reservations.map((r) => (r.id === id ? { ...r, status } : r)) }
        : prev
    );
    try {
      const res = await fetch(`/api/admin/reservations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      if (!res.ok && prevOverviewRef.current) setOverview(prevOverviewRef.current);
    } catch {
      if (prevOverviewRef.current) setOverview(prevOverviewRef.current);
    }
  }

  async function deleteReservation(id) {
    prevOverviewRef.current = overview;
    setOverview((prev) => {
      if (!prev) return prev;
      const nextReservations = prev.reservations.filter((r) => r.id !== id);
      return {
        ...prev,
        reservations: nextReservations,
        stats: { ...prev.stats, reservationsCount: nextReservations.length },
      };
    });

    try {
      const res = await fetch(`/api/admin/reservations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && prevOverviewRef.current) setOverview(prevOverviewRef.current);
    } catch {
      if (prevOverviewRef.current) setOverview(prevOverviewRef.current);
    }
  }

  async function toggleDish(dish) {
    prevOverviewRef.current = overview;
    setMenuError('');
    setOverview((prev) =>
      prev
        ? {
            ...prev,
            menu: prev.menu.map((d) => (d.id === dish.id ? { ...d, available: !d.available } : d)),
          }
        : prev
    );
    try {
      const res = await fetch(`/api/admin/menu/${encodeURIComponent(dish.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ available: !dish.available }),
      });
      if (!res.ok && prevOverviewRef.current) setOverview(prevOverviewRef.current);
    } catch {
      if (prevOverviewRef.current) setOverview(prevOverviewRef.current);
    }
  }

  async function deleteDish(id) {
    prevOverviewRef.current = overview;
    setMenuError('');
    setOverview((prev) =>
      prev ? { ...prev, menu: prev.menu.filter((d) => d.id !== id) } : prev
    );
    try {
      const res = await fetch(`/api/admin/menu/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && prevOverviewRef.current) {
        setOverview(prevOverviewRef.current);
        setMenuError('Impossible de supprimer ce plat côté serveur.');
      }
    } catch {
      if (prevOverviewRef.current) setOverview(prevOverviewRef.current);
      setMenuError('Erreur réseau lors de la suppression.');
    }
  }

  function handleDishImageChange(e) {
    const file = e.target.files?.[0];
    setImageError('');
    setMenuError('');
    if (!file) {
      setNewDish((prev) => ({ ...prev, image: '' }));
      return;
    }
    if (!file.type.startsWith('image/')) {
      setImageError('Veuillez sélectionner une image valide.');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setImageError('Image trop lourde (max 1,5 Mo).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setNewDish((prev) => ({ ...prev, image: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  }

  async function addDish(e) {
    e.preventDefault();
    setImageError('');
    setMenuError('');
    try {
      const res = await fetch('/api/admin/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...newDish,
          price: Number(newDish.price),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMenuError(
          data.error || `Erreur ajout (${res.status}). Vérifiez la limite JSON du serveur (5mb).`
        );
        return;
      }
      setOverview((prev) => (prev ? { ...prev, menu: [...prev.menu, data] } : prev));
      setNewDish({ name: '', category: 'Plats', price: '', description: '', image: '' });
    } catch {
      setMenuError('Erreur réseau lors de l’ajout du plat.');
    }
  }

  async function resetDemo() {
    const res = await fetch('/api/admin/reset', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      fetchOverview(token);
    }
  }

  if (!open) return null;

  const isLight = theme === 'light';

  return (
    <div
      className={`flex min-h-[100dvh] w-full flex-col overflow-x-hidden transition-colors duration-300 ${
        isLight ? 'bg-[#f7f2e8] text-[#1a1612]' : 'bg-[#0a0a0a] text-[#f5f0e8]'
      }`}
    >
      {/* En-tête pleine page */}
      <header
        className={`sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 backdrop-blur-md sm:px-8 ${
          isLight ? 'border-black/10 bg-[#f7f2e8]/90' : 'border-white/10 bg-[#0d0d0d]/90'
        }`}
      >
        <div className="flex items-center gap-3">
          {!embedded && handleBack && (
            <button
              type="button"
              onClick={handleBack}
              className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition ${
                isLight
                  ? 'border-black/15 hover:bg-black/5'
                  : 'border-white/15 hover:border-amber-400 hover:text-amber-300'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Retour au site</span>
            </button>
          )}
          <div>
            <p className="font-serif text-xl text-amber-400">Dashboard Manager</p>
            <p className="text-[10px] uppercase tracking-widest opacity-55">
              Page dédiée · Temps réel · Ctrl+Shift+A
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Changer le thème"
              className="rounded-full border border-white/15 p-2 hover:border-amber-400 hover:text-amber-300"
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          )} */}
          {token && (
            <>
              <button
                type="button"
                onClick={resetDemo}
                className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[11px] hover:border-amber-400 hover:text-amber-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Réinitialiser</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-full border border-red-400/30 px-3 py-1.5 text-[11px] text-red-400 hover:bg-red-500/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            </>
          )}
        </div>
      </header>

      {!token ? (
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
          <form
            onSubmit={handleLogin}
            className="space-y-4 rounded-2xl border border-amber-400/25 bg-white/[0.03] p-7 text-center shadow-xl"
          >
            <Lock className="mx-auto h-8 w-8 text-amber-400" />
            <h1 className="font-serif text-2xl">Accès Sécurisé</h1>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe administrateur"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm focus:border-amber-400 focus:outline-none"
            />
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-full bg-amber-400 py-2.5 text-xs font-semibold uppercase tracking-wider text-black"
            >
              Se connecter
            </button>
          </form>
        </main>
      ) : (
        <main className="w-full flex-1 px-3 py-4 sm:mx-auto sm:max-w-6xl sm:px-8 sm:py-6">
          <AnimatePresence>
            {banner && (
              <motion.div
                initial={{ opacity: 0, y: -15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-5 flex items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-400/15 px-4 py-3 text-xs text-amber-200"
              >
                <Bell className="h-4 w-4 animate-bounce text-amber-400" />
                {banner}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Statistiques */}
          {overview && (
            <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] uppercase tracking-wider opacity-55">Commandes</p>
                <p className="mt-1 font-serif text-2xl text-amber-400">{overview.stats.ordersCount}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] uppercase tracking-wider opacity-55">Chiffre d’affaires</p>
                <p className="mt-1 font-serif text-2xl text-amber-400">{overview.stats.revenue} €</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] uppercase tracking-wider opacity-55">Réservations</p>
                <p className="mt-1 font-serif text-2xl text-amber-400">{overview.stats.reservationsCount}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] uppercase tracking-wider opacity-55">Top plat</p>
                <p className="mt-1 truncate text-xs font-medium text-amber-300">
                  {overview.stats?.topDish?.name ?? '—'}
                </p>
              </div>
            </div>
          )}

          {/* Onglets */}
          <div className="mb-5 flex gap-2 overflow-x-auto border-b border-white/10 pb-3">
            {[
              { id: 'orders', label: 'Commandes', badge: unreadOrders },
              { id: 'reservations', label: 'Réservations' },
              { id: 'menu', label: 'Menu' },
            ].map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => {
                  setTab(t.id);
                  if (t.id === 'orders') setUnreadOrders(0);
                }}
                className={`relative shrink-0 rounded-full px-4 py-1.5 text-xs uppercase tracking-wider ${
                  tab === t.id ? 'bg-amber-400 font-semibold text-black' : 'border border-white/15'
                }`}
              >
                {t.label}
                {t.badge > 0 && (
                  <span className="ml-1.5 rounded-full bg-red-500 px-1.5 py-0.5 text-[9px] text-white">
                    {t.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Contenu des onglets */}
          {tab === 'orders' && overview && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setOrderFormOpen((v) => !v)}
                  className="flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-semibold text-black transition hover:bg-amber-300"
                >
                  <Plus className="h-4 w-4" />
                  {orderFormOpen ? 'Fermer le formulaire' : 'Nouvelle commande (Présentiel)'}
                </button>
              </div>

              {orderFormOpen && (
                <form
                  onSubmit={createWalkInOrder}
                  className="space-y-4 rounded-xl border border-amber-400/30 bg-white/[0.03] p-4 text-xs sm:p-5"
                >
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      placeholder="Téléphone (optionnel)"
                      value={walkIn.phone}
                      onChange={(e) => setWalkIn({ ...walkIn, phone: e.target.value })}
                      className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm"
                    />
                    <select
                      value={walkIn.mode}
                      onChange={(e) => setWalkIn({ ...walkIn, mode: e.target.value })}
                      className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm"
                    >
                      <option className="bg-[#141414]" value="Sur place">Sur place</option>
                      <option className="bg-[#141414]" value="À emporter">À emporter</option>
                      <option className="bg-[#141414]" value="Livraison">Livraison</option>
                    </select>
                  </div>

                  {walkIn.mode.toLowerCase() === 'livraison' && (
                    <input
                      required
                      placeholder="Adresse / localisation de livraison..."
                      value={walkIn.address}
                      onChange={(e) => setWalkIn({ ...walkIn, address: e.target.value })}
                      className="w-full rounded-lg border border-amber-400/40 bg-black/40 px-3 py-2 text-sm"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {['Tout', 'Entrées', 'Plats', 'Desserts', 'Boissons'].map((cat) => (
                        <button
                          type="button"
                          key={cat}
                          onClick={() => setDishCategory(cat)}
                          className={`rounded-full px-3 py-1 text-xs transition ${
                            dishCategory === cat
                              ? 'bg-amber-400 font-semibold text-black'
                              : 'border border-white/15 hover:border-amber-400/60'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <input
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                      placeholder="Rechercher un plat..."
                      className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs sm:w-56"
                    />
                  </div>

                  <div className="grid max-h-80 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {availableMenu
                      .filter((d) => (dishCategory === 'Tout' ? true : d.category === dishCategory))
                      .filter((d) =>
                        !dishSearch.trim()
                          ? true
                          : d.name.toLowerCase().includes(dishSearch.trim().toLowerCase())
                      )
                      .map((dish) => {
                        const inDraft = draftItems.find((i) => i.id === dish.id);
                        const qty = inDraft?.quantity || 0;
                        return (
                          <div
                            key={dish.id}
                            className={`flex flex-col justify-between rounded-xl border p-3 transition ${
                              qty > 0
                                ? 'border-amber-400/70 bg-amber-400/10'
                                : 'border-white/10 bg-black/30 hover:border-white/25'
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-semibold">{dish.name}</p>
                                <span className="shrink-0 font-serif text-sm font-semibold text-amber-300">
                                  {dish.price} €
                                </span>
                              </div>
                              {dish.category && (
                                <p className="mt-0.5 text-[10px] uppercase tracking-wider opacity-55">
                                  {dish.category}
                                </p>
                              )}
                              {dish.description && (
                                <p className="mt-1 line-clamp-2 text-[11px] opacity-70">
                                  {dish.description}
                                </p>
                              )}
                            </div>

                            <div className="mt-3 flex items-center justify-end gap-1.5">
                              {qty === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => addDraftDish(dish)}
                                  className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-400 hover:text-black"
                                >
                                  + Ajouter
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateDraftQty(dish.id, -1)}
                                    className="h-7 w-7 rounded-full border border-white/20 text-sm font-bold"
                                  >
                                    -
                                  </button>
                                  <span className="w-6 text-center font-mono text-sm font-semibold text-amber-300">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateDraftQty(dish.id, 1)}
                                    className="h-7 w-7 rounded-full bg-amber-400 text-sm font-bold text-black"
                                  >
                                    +
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {draftItems.length > 0 && (
                    <div className="space-y-1.5 rounded-lg border border-white/10 bg-black/30 p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                        Sélection actuelle ({draftItems.reduce((s, i) => s + i.quantity, 0)} articles)
                      </p>
                      {draftItems.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                          <span>
                            <strong>{item.quantity}x</strong> {item.name}
                          </span>
                          <span className="font-mono text-amber-300">
                            {(Number(item.price) * Number(item.quantity)).toFixed(2)} €
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {orderFeedback && <p className="text-red-400">{orderFeedback}</p>}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="font-serif text-lg text-amber-300">
                      Total : {draftTotal.toFixed(2)} €
                    </span>
                    <button
                      type="submit"
                      className="rounded-full bg-amber-400 px-5 py-2 text-xs font-semibold text-black hover:bg-amber-300"
                    >
                      Valider la commande
                    </button>
                  </div>
                </form>
              )}

              {overview.orders.map((order) => {
                const orderLocation =
                  order.address || order.location || order.deliveryAddress || '';
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold text-amber-400">{order.id}</span> ·{' '}
                        <strong>{order.customerName}</strong>{' '}
                        <span className="opacity-70">({order.mode})</span>
                      </div>
                      <span className="font-serif text-lg font-semibold text-amber-300">
                        {order.total} €
                      </span>
                    </div>

                    {order.phone && (
                      <p className="mt-1 text-sm font-medium text-amber-200/90">
                        Tél. : {order.phone}
                      </p>
                    )}

                    {String(order.mode || '').toLowerCase() === 'livraison' && orderLocation && (
                      <p className="mt-1 text-sm text-amber-300/90">
                        Localisation : {orderLocation}
                      </p>
                    )}

                    <ul className="mt-2.5 space-y-1 border-t border-white/10 pt-2.5 text-sm">
                      {(order.items || []).map((item, idx) => (
                        <li key={`${item.id ?? item.name}-${idx}`} className="flex items-baseline gap-2">
                          <span className="font-semibold text-amber-400">{item.quantity}x</span>
                          <span>{item.name}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order, 'Reçue')}
                        className={`rounded-full px-3 py-1.5 text-xs ${
                          order.status === 'Reçue'
                            ? 'bg-amber-400 font-semibold text-black'
                            : 'border border-white/15'
                        }`}
                      >
                        Reçue
                      </button>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order, 'Prête')}
                        className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                          order.status === 'Prête'
                            ? 'bg-amber-400 text-black'
                            : 'border border-white/25 hover:border-amber-400 hover:text-amber-300'
                        }`}
                      >
                        Prête
                      </button>
                      <button
                        type="button"
                        onClick={() => printOrderTicket(order)}
                        className="flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-400/10 px-4 py-2 text-sm font-semibold text-amber-300 transition hover:bg-amber-400/20"
                      >
                        <Printer className="h-4 w-4" />
                        Ticket
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOrder(order.id)}
                        aria-label="Supprimer la commande"
                        className="ml-auto p-1 text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'reservations' && overview && (
            <div className="space-y-3">
              {overview.reservations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm"
                >
                  <div>
                    <p className="text-base">
                      <strong>{r.name}</strong> · <span className="text-amber-300">{r.guests} pers.</span>
                    </p>
                    <p className="mt-1 text-sm opacity-75">
                      {r.date} à {r.time} · {r.phone}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {['En attente', 'Confirmée'].map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => updateResStatus(r.id, s)}
                        className={`rounded-full px-3.5 py-1.5 text-xs sm:text-sm ${
                          r.status === s
                            ? 'bg-amber-400 font-semibold text-black'
                            : 'border border-white/15 hover:border-amber-400 hover:text-amber-300'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => deleteReservation(r.id)}
                      aria-label="Supprimer la réservation"
                      className="ml-1 p-1 text-red-400/85 transition hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'menu' && overview && (
            <div className="space-y-4">
              <form
                onSubmit={addDish}
                className="space-y-2.5 rounded-xl border border-white/10 p-3 text-xs"
              >
                <div className="grid gap-2 sm:grid-cols-4">
                  <input
                    required
                    placeholder="Nom du plat"
                    value={newDish.name}
                    onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
                    className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5"
                  />
                  <select
                    value={newDish.category}
                    onChange={(e) => setNewDish({ ...newDish, category: e.target.value })}
                    className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5"
                  >
                    <option className="bg-[#141414]">Entrées</option>
                    <option className="bg-[#141414]">Plats</option>
                    <option className="bg-[#141414]">Desserts</option>
                    <option className="bg-[#141414]">Boissons</option>
                  </select>
                  <input
                    required
                    type="number"
                    step="0.01"
                    placeholder="Prix (€)"
                    value={newDish.price}
                    onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                    className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5"
                  />
                  <button
                    type="submit"
                    className="flex items-center justify-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 font-semibold text-black"
                  >
                    <Plus className="h-3.5 w-3.5" /> Ajouter
                  </button>
                </div>

                <input
                  placeholder="Description du plat (optionnel)"
                  value={newDish.description}
                  onChange={(e) => setNewDish({ ...newDish, description: e.target.value })}
                  className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs"
                />

                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer rounded-lg border border-dashed border-amber-400/50 bg-black/30 px-3 py-1.5 text-amber-300 hover:bg-amber-400/10">
                    Choisir une image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleDishImageChange}
                      className="hidden"
                    />
                  </label>

                  {newDish.image && (
                    <div className="flex items-center gap-2">
                      <img
                        src={newDish.image}
                        alt="Aperçu du plat"
                        className="h-10 w-10 rounded-lg border border-white/15 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setNewDish((prev) => ({ ...prev, image: '' }))}
                        className="text-[11px] text-red-400 hover:underline"
                      >
                        Retirer
                      </button>
                    </div>
                  )}

                  {imageError && <span className="text-red-400">{imageError}</span>}
                </div>

                {menuError && <p className="text-red-400">{menuError}</p>}
              </form>

              {overview.menu.map((dish) => (
                <div
                  key={dish.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 px-4 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    {dish.image && (
                      <img
                        src={dish.image}
                        alt={dish.name}
                        className="h-10 w-10 rounded-lg border border-white/10 object-cover"
                      />
                    )}
                    <div>
                      <p className={dish.available ? '' : 'line-through opacity-40'}>
                        {dish.name} — <strong className="text-amber-400">{dish.price} €</strong>
                      </p>
                      {dish.description && (
                        <p className="mt-0.5 text-[11px] opacity-65">{dish.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleDish(dish)}
                      aria-label={dish.available ? 'Masquer le plat' : 'Afficher le plat'}
                      className="p-1 text-amber-300"
                    >
                      {dish.available ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4 opacity-50" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDish(dish.id)}
                      aria-label="Supprimer le plat"
                      className="p-1 text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}