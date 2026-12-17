import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, AlertCircle } from 'lucide-react';

export default function DishModal({ dish, onClose, onAddToCart }) {
  const [qty, setQty] = useState(1);

  return (
    <AnimatePresence>
      {dish && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="glass relative w-full max-w-2xl overflow-hidden rounded-2xl"
          >
            <button
              onClick={onClose}
              aria-label="Fermer"
              className="absolute right-4 top-4 z-10 rounded-full bg-black/60 p-2 text-white hover:text-amber-400"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid md:grid-cols-2">
              <img src={dish.image} alt={dish.name} className="h-64 w-full object-cover md:h-full" />
              <div className="flex flex-col justify-between p-6">
                <div>
                  <span className="text-[11px] uppercase tracking-widest text-amber-400">{dish.category}</span>
                  <h3 className="mt-1 font-serif text-3xl">{dish.name}</h3>
                  <p className="mt-3 text-sm leading-relaxed opacity-80">{dish.description}</p>

                  {dish.allergens?.length > 0 && (
                    <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-400/10 p-3 text-xs text-amber-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>Allergènes : {dish.allergens.join(', ')}</span>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
                  <div className="flex items-center gap-2 rounded-full border border-white/15 px-2 py-1">
                    <button onClick={() => setQty(Math.max(1, qty - 1))} className="p-1 hover:text-amber-400">
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-6 text-center text-sm font-medium">{qty}</span>
                    <button onClick={() => setQty(qty + 1)} className="p-1 hover:text-amber-400">
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      onAddToCart(dish, qty);
                      onClose();
                    }}
                    className="flex-1 rounded-full bg-amber-400 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black transition hover:bg-amber-300"
                  >
                    Ajouter · {dish.price * qty} €
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}