import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Plus, Minus, CheckCircle2 } from 'lucide-react';

export default function CartDrawer({ open, onClose, cart, onUpdateQty, onRemove, onClearCart }) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [mode, setMode] = useState('emporter');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Suivi en direct de la commande validée (polling léger)
  useEffect(() => {
    if (!trackedOrder) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${trackedOrder.id}`);
        if (res.ok) {
          const data = await res.json();
          setTrackedOrder(data);
        }
      } catch {
        // Silence si le serveur est momentanément indisponible
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [trackedOrder]);

  async function handleOrder(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName, phone, mode, items: cart }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la commande.');
      setTrackedOrder(data);
      onClearCart();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const steps = ['Reçue', 'En préparation', 'Prête'];
  const currentStepIdx = trackedOrder ? Math.max(0, steps.indexOf(trackedOrder.status)) : 0;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="glass fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col p-6"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-serif text-2xl">Votre Commande</h3>
              <button onClick={onClose} aria-label="Fermer le panier" className="hover:text-amber-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-5">
              {trackedOrder ? (
                <div className="py-6 text-center">
                  <CheckCircle2 className="mx-auto h-12 w-12 text-amber-400" />
                  <h4 className="mt-3 font-serif text-2xl">Commande Reçue !</h4>
                  <p className="mt-1 text-xs opacity-70">Suivi : <strong className="text-amber-400">{trackedOrder.id}</strong></p>

                  <div className="mt-8 space-y-4 text-left">
                    {steps.map((s, idx) => (
                      <div key={s} className="flex items-center gap-3">
                        <div
                          className={`h-3.5 w-3.5 rounded-full transition ${
                            idx <= currentStepIdx ? 'bg-amber-400 shadow-lg shadow-amber-400/50' : 'bg-white/20'
                          }`}
                        />
                        <span className={`text-sm ${idx <= currentStepIdx ? 'font-medium text-amber-300' : 'opacity-40'}`}>
                          {s}
                        </span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setTrackedOrder(null)}
                    className="mt-8 rounded-full border border-white/15 px-5 py-2 text-xs uppercase tracking-wider"
                  >
                    Passer une autre commande
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <p className="py-20 text-center text-sm opacity-50">Votre panier est vide.</p>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 p-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-lg">{item.name}</p>
                        <p className="text-xs text-amber-400">{item.price * item.quantity} €</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => onUpdateQty(item.id, item.quantity - 1)} className="p-1 hover:text-amber-400">
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs">{item.quantity}</span>
                        <button onClick={() => onUpdateQty(item.id, item.quantity + 1)} className="p-1 hover:text-amber-400">
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => onRemove(item.id)} className="ml-1 text-red-400/80 hover:text-red-400">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!trackedOrder && cart.length > 0 && (
              <form onSubmit={handleOrder} className="space-y-3 border-t border-white/10 pt-4">
                <div className="flex gap-2">
                  {['sur place', 'emporter', 'livraison'].map((m) => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setMode(m)}
                      className={`flex-1 rounded-full py-1.5 text-[10px] uppercase tracking-wider transition ${
                        mode === m ? 'bg-amber-400 font-semibold text-black' : 'border border-white/15'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  required
                  placeholder="Votre nom"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-xs focus:border-amber-400 focus:outline-none"
                />
                <input
                  required
                  placeholder="Téléphone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-xs focus:border-amber-400 focus:outline-none"
                />
                {error && <p className="text-xs text-red-400">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-amber-400 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-black hover:bg-amber-300"
                >
                  {loading ? 'Envoi...' : `Commander · ${total} €`}
                </button>
              </form>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}