import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, ArrowLeft, RotateCcw, Bell, Trash2, Eye, EyeOff, Plus, Sun, Moon, LogOut } from 'lucide-react';
import { playOrderChime } from '../utils/sound';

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
  const [newDish, setNewDish] = useState({ name: '', category: 'Plats', price: '', description: '' });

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

    es.addEventListener('demo_reset', () => fetchOverview(token));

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

  async function updateOrderStatus(id, status) {
    prevOverviewRef.current = overview;
    setOverview((prev) =>
      prev ? { ...prev, orders: prev.orders.map((o) => (o.id === id ? { ...o, status } : o)) } : prev
    );
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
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
      const res = await fetch(`/api/admin/orders/${id}`, {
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
      const res = await fetch(`/api/admin/reservations/${id}`, {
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
      const res = await fetch(`/api/admin/reservations/${id}`, {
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
    setOverview((prev) =>
      prev
        ? {
            ...prev,
            menu: prev.menu.map((d) => (d.id === dish.id ? { ...d, available: !d.available } : d)),
          }
        : prev
    );
    try {
      const res = await fetch(`/api/admin/menu/${dish.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ available: !dish.available }),
      });
      if (!res.ok && prevOverviewRef.current) setOverview(prevOverviewRef.current);
    } catch {
      if (prevOverviewRef.current) setOverview(prevOverviewRef.current);
    }
  }

  async function addDish(e) {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newDish),
      });
      if (res.ok) {
        const created = await res.json();
        setOverview((prev) => (prev ? { ...prev, menu: [...prev.menu, created] } : prev));
        setNewDish({ name: '', category: 'Plats', price: '', description: '' });
      }
    } catch {
      // Ignore si erreur réseau
    }
  }

  async function resetDemo() {
    const res = await fetch('/api/admin/reset', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) fetchOverview(token);
  }

  if (!open) return null;

  const isLight = theme === 'light';

  return (
    <div
      className={`flex min-h-[100dvh] w-full flex-col overflow-x-hidden transition-colors duration-300 ${
        isLight ? 'bg-[#f7f2e8] text-[#1a1612]' : 'bg-[#0a0a0a] text-[#f5f0e8]'
      }`}
    >
      {/* En-tête pleine page adapté mobile */}
      <header
        className={`sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-3 backdrop-blur-md sm:px-8 sm:py-4 ${
          isLight ? 'border-black/10 bg-[#f7f2e8]/95' : 'border-white/10 bg-[#0d0d0d]/95'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-3">
          {!embedded && handleBack && (
            <button
              type="button"
              onClick={handleBack}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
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
            <p className="font-serif text-lg leading-tight text-amber-400 sm:text-xl">Dashboard Manager</p>
            <p className="text-[10px] uppercase tracking-widest opacity-55">
              Page dédiée · Temps réel
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Changer le thème"
              className="rounded-full border border-white/15 p-2 hover:border-amber-400 hover:text-amber-300"
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          )}
          {token && (
            <>
              <button
                type="button"
                onClick={resetDemo}
                aria-label="Réinitialiser"
                className="flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-1.5 text-[11px] hover:border-amber-400 hover:text-amber-300 sm:px-3"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Réinitialiser</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Déconnexion"
                className="flex items-center gap-1.5 rounded-full border border-red-400/30 px-2.5 py-1.5 text-[11px] text-red-400 hover:bg-red-500/10 sm:px-3"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            </>
          )}
        </div>
      </header>

      {!token ? (
        <main className="flex w-full flex-1 flex-col items-center justify-center px-4 py-10">
          <form
            onSubmit={handleLogin}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-amber-400/25 bg-white/[0.03] p-6 text-center shadow-xl sm:p-7"
          >
            <Lock className="mx-auto h-8 w-8 text-amber-400" />
            <h1 className="font-serif text-2xl">Accès Sécurisé</h1>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe administrateur"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm focus:border-amber-400 focus:outline-none"
            />
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-full bg-amber-400 py-3 text-xs font-semibold uppercase tracking-wider text-black"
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
                className="mb-4 flex items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-400/15 px-3 py-3 text-xs text-amber-200 sm:px-4"
              >
                <Bell className="h-4 w-4 shrink-0 animate-bounce text-amber-400" />
                <span className="truncate">{banner}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Statistiques */}
          {overview && (
            <div className="mb-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4">
                <p className="text-[10px] uppercase tracking-wider opacity-55">Commandes</p>
                <p className="mt-1 font-serif text-xl text-amber-400 sm:text-2xl">{overview.stats.ordersCount}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4">
                <p className="text-[10px] uppercase tracking-wider opacity-55">Chiffre d’affaires</p>
                <p className="mt-1 font-serif text-xl text-amber-400 sm:text-2xl">{overview.stats.revenue} €</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4">
                <p className="text-[10px] uppercase tracking-wider opacity-55">Réservations</p>
                <p className="mt-1 font-serif text-xl text-amber-400 sm:text-2xl">{overview.stats.reservationsCount}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 sm:p-4">
                <p className="text-[10px] uppercase tracking-wider opacity-55">Top plat</p>
                <p className="mt-1 truncate text-xs font-medium text-amber-300">
                  {overview.stats?.topDish?.name ?? '—'}
                </p>
              </div>
            </div>
          )}

          {/* Onglets */}
          <div className="mb-4 flex gap-2 overflow-x-auto border-b border-white/10 pb-3">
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
              {overview.orders.map((order) => (
                <div key={order.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-amber-400">{order.id}</span> · <strong>{order.customerName}</strong> ({order.mode})
                    </div>
                    <span className="font-serif text-lg text-amber-300">{order.total} €</span>
                  </div>
                  <p className="mt-1 opacity-65">
                    {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {['Reçue', 'En préparation', 'Prête'].map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => updateOrderStatus(order.id, s)}
                        className={`rounded-full px-2.5 py-1 text-[10px] ${
                          order.status === s ? 'bg-amber-400 font-semibold text-black' : 'border border-white/15'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => deleteOrder(order.id)}
                      aria-label="Supprimer la commande"
                      className="ml-auto text-red-400 hover:underline"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'reservations' && overview && (
            <div className="space-y-3">
              {overview.reservations.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3.5 text-xs sm:p-4"
                >
                  <div>
                    <p>
                      <strong>{r.name}</strong> · {r.guests} pers.
                    </p>
                    <p className="opacity-65">
                      {r.date} à {r.time} · {r.phone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {['En attente', 'Confirmée'].map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => updateResStatus(r.id, s)}
                        className={`rounded-full px-3 py-1 text-[10px] ${
                          r.status === s ? 'bg-amber-400 font-semibold text-black' : 'border border-white/15'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => deleteReservation(r.id)}
                      aria-label="Supprimer la réservation"
                      className="ml-1 text-red-400/80 transition hover:text-red-400"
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
              <form onSubmit={addDish} className="grid gap-2 rounded-xl border border-white/10 p-3 sm:grid-cols-4">
                <input
                  required
                  placeholder="Nom du plat"
                  value={newDish.name}
                  onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs"
                />
                <select
                  value={newDish.category}
                  onChange={(e) => setNewDish({ ...newDish, category: e.target.value })}
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs"
                >
                  <option className="bg-[#141414]">Entrées</option>
                  <option className="bg-[#141414]">Plats</option>
                  <option className="bg-[#141414]">Desserts</option>
                  <option className="bg-[#141414]">Boissons</option>
                </select>
                <input
                  required
                  type="number"
                  placeholder="Prix (€)"
                  value={newDish.price}
                  onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center gap-1 rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-black"
                >
                  <Plus className="h-3.5 w-3.5" /> Ajouter
                </button>
              </form>

              {overview.menu.map((dish) => (
                <div
                  key={dish.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 px-3.5 py-2.5 text-xs sm:px-4"
                >
                  <span className={dish.available ? '' : 'line-through opacity-40'}>
                    {dish.name} — <strong className="text-amber-400">{dish.price} €</strong>
                  </span>
                  <button type="button" onClick={() => toggleDish(dish)} className="text-amber-300">
                    {dish.available ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4 opacity-50" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
