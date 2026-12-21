import { useEffect, useState, useCallback } from 'react';
import { PackageCheck, CalendarCheck, Trash2 } from 'lucide-react';

const ORDER_STEPS = ['Reçue', 'Prête'];
const RES_STEPS = ['En attente', 'Confirmée'];

const HIDDEN_ORDERS_KEY = 'hidden_client_order_ids';
const HIDDEN_RES_KEY = 'hidden_client_reservation_ids';

function readHiddenIds(storageKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(raw) ? raw : []);
  } catch {
    return new Set();
  }
}

function addHiddenId(storageKey, id) {
  const next = readHiddenIds(storageKey);
  next.add(id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...next]));
  } catch {
    // Ignore si stockage indisponible
  }
}

export default function LiveStatusTracker({
  orderIds = [],
  reservationIds = [],
  onRemoveOrderId,
  onRemoveReservationId,
}) {
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [hiddenOrderIds, setHiddenOrderIds] = useState(() => readHiddenIds(HIDDEN_ORDERS_KEY));
  const [hiddenResIds, setHiddenResIds] = useState(() => readHiddenIds(HIDDEN_RES_KEY));

  const visibleOrderIds = orderIds.filter((id) => !hiddenOrderIds.has(id));
  const visibleReservationIds = reservationIds.filter((id) => !hiddenResIds.has(id));

  const loadMine = useCallback(async () => {
    try {
      const orderPromises = visibleOrderIds.map(async (id) => {
        const res = await fetch(`/api/orders/${encodeURIComponent(id)}`);
        if (res.status === 404) return { __missing: true, id };
        if (!res.ok) return null;
        return res.json();
      });

      const resPromises = visibleReservationIds.map(async (id) => {
        const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`);
        if (res.status === 404) return { __missing: true, id };
        if (!res.ok) return null;
        return res.json();
      });

      const [orderResults, resResults] = await Promise.all([
        Promise.all(orderPromises),
        Promise.all(resPromises),
      ]);

      orderResults
        .filter((item) => item?.__missing)
        .forEach((item) => onRemoveOrderId?.(item.id));
      resResults
        .filter((item) => item?.__missing)
        .forEach((item) => onRemoveReservationId?.(item.id));

      setOrders(
        orderResults.filter((item) => item && !item.__missing && !hiddenOrderIds.has(item.id))
      );
      setReservations(
        resResults.filter((item) => item && !item.__missing && !hiddenResIds.has(item.id))
      );
    } catch {
      // Ignore coupure ponctuelle
    }
  }, [
    visibleOrderIds,
    visibleReservationIds,
    hiddenOrderIds,
    hiddenResIds,
    onRemoveOrderId,
    onRemoveReservationId,
  ]);

  useEffect(() => {
    if (visibleOrderIds.length === 0 && visibleReservationIds.length === 0) {
      setOrders([]);
      setReservations([]);
      return;
    }

    loadMine();
    const timer = setInterval(loadMine, 4000);
    return () => clearInterval(timer);
  }, [visibleOrderIds.length, visibleReservationIds.length, loadMine]);

  // Masquage local uniquement : ne supprime jamais côté serveur / AdminDashboard
  function hideOrder(id) {
    addHiddenId(HIDDEN_ORDERS_KEY, id);
    setHiddenOrderIds((prev) => new Set([...prev, id]));
    setOrders((prev) => prev.filter((o) => o.id !== id));
    onRemoveOrderId?.(id);
  }

  function hideReservation(id) {
    addHiddenId(HIDDEN_RES_KEY, id);
    setHiddenResIds((prev) => new Set([...prev, id]));
    setReservations((prev) => prev.filter((r) => r.id !== id));
    onRemoveReservationId?.(id);
  }

  const hasItems = orders.length > 0 || reservations.length > 0;

  return (
    <section
      id="suivi-direct"
      aria-label="Suivi en direct"
      className="relative z-10 mx-auto mt-14 w-full max-w-6xl border-t border-white/10 px-4 pt-10 pb-4 sm:px-6"
    >
      <div className="mb-5 text-center">
        <p className="font-serif text-2xl text-amber-400">Mes suivis en direct</p>
        <p className="mt-1 text-xs opacity-65">
          {hasItems
            ? 'Suivez en temps réel vos commandes et réservations effectuées sur cet appareil.'
            : 'Aucune commande ni réservation en cours sur cet appareil. Après validation, votre suivi apparaîtra ici.'}
        </p>
      </div>

      {hasItems && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Mes commandes */}
          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-amber-300">
              <PackageCheck className="h-4 w-4" />
              Mes commandes ({orders.length})
            </div>

            {orders.length === 0 ? (
              <p className="text-xs opacity-50">Aucune commande en cours.</p>
            ) : (
              <div className="space-y-2.5">
                {orders.map((order) => {
                  const orderIndex = ORDER_STEPS.indexOf(order.status);
                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-3 text-xs transition"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-amber-400">{order.id}</span> ·{' '}
                          <strong>{order.customerName}</strong> ({order.mode})
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-serif text-base text-amber-300">{order.total} €</span>
                          <button
                            type="button"
                            onClick={() => hideOrder(order.id)}
                            className="flex items-center gap-1 rounded-full border border-red-400/40 px-2.5 py-0.5 text-[10px] text-red-400 hover:bg-red-500/15"
                          >
                            <Trash2 className="h-3 w-3" /> Retirer
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {ORDER_STEPS.map((step, i) => (
                          <span
                            key={step}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] ${
                              i <= orderIndex && orderIndex !== -1
                                ? 'bg-amber-400 font-semibold text-black'
                                : 'border border-white/15 opacity-45'
                            }`}
                          >
                            {step}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mes réservations */}
          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-amber-300">
              <CalendarCheck className="h-4 w-4" />
              Mes réservations ({reservations.length})
            </div>

            {reservations.length === 0 ? (
              <p className="text-xs opacity-50">Aucune réservation en cours.</p>
            ) : (
              <div className="space-y-2.5">
                {reservations.map((r) => {
                  const resIndex = RES_STEPS.indexOf(r.status);
                  return (
                    <div
                      key={r.id}
                      className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-3 text-xs transition"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-amber-400">{r.id}</span> ·{' '}
                          <strong>{r.name}</strong> ({r.guests} pers.)
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="opacity-70">
                            {r.date} à {r.time}
                          </span>
                          <button
                            type="button"
                            onClick={() => hideReservation(r.id)}
                            className="flex items-center gap-1 rounded-full border border-red-400/40 px-2.5 py-0.5 text-[10px] text-red-400 hover:bg-red-500/15"
                          >
                            <Trash2 className="h-3 w-3" /> Retirer
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {RES_STEPS.map((step, i) => (
                          <span
                            key={step}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] ${
                              i <= resIndex && resIndex !== -1
                                ? 'bg-amber-400 font-semibold text-black'
                                : 'border border-white/15 opacity-45'
                            }`}
                          >
                            {step}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}