import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus } from 'lucide-react';
import DishModal from './DishModal';

const CATEGORIES = ['Tous', 'Entrées', 'Plats', 'Desserts', 'Boissons'];
const DIETARY = ['Tous', 'Végétarien', 'Vegan', 'Sans gluten'];

export default function MenuSection({ menu, onAddToCart, error }) {
  const [category, setCategory] = useState('Tous');
  const [diet, setDiet] = useState('Tous');
  const [search, setSearch] = useState('');
  const [selectedDish, setSelectedDish] = useState(null);

  const filtered = useMemo(() => {
    return menu.filter((item) => {
      const matchCat = category === 'Tous' || item.category === category;
      const matchDiet = diet === 'Tous' || item.dietary?.includes(diet);
      const matchSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchDiet && matchSearch;
    });
  }, [menu, category, diet, search]);

  return (
    <section id="menu" className="mx-auto max-w-7xl px-6 py-24 md:px-10">
      <div className="mb-12 text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-amber-400">La Carte</p>
        <h2 className="mt-2 font-serif text-4xl md:text-6xl">Créations de Saison</h2>
      </div>

      {error && (
        <div className="mb-8 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-center text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Filtres et recherche */}
      <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs uppercase tracking-wider transition ${
                category === cat
                  ? 'bg-amber-400 font-semibold text-black'
                  : 'border border-white/15 hover:border-amber-400/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={diet}
            onChange={(e) => setDiet(e.target.value)}
            className="rounded-full border border-white/15 bg-transparent px-4 py-2 text-xs focus:border-amber-400 focus:outline-none"
          >
            {DIETARY.map((d) => (
              <option key={d} value={d} className="bg-[#141414]">
                {d === 'Tous' ? 'Tous régimes' : d}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un plat..."
              className="w-48 rounded-full border border-white/15 bg-transparent py-2 pl-9 pr-4 text-xs focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Grille de plats */}
      <motion.div layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((dish) => (
            <motion.article
              layout
              key={dish.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35 }}
              onClick={() => setSelectedDish(dish)}
              data-cursor="pointer"
              className="glass group cursor-pointer overflow-hidden rounded-2xl transition hover:border-amber-400/50"
            >
              <div className="relative h-56 overflow-hidden">
                <img
                  src={dish.image}
                  alt={dish.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                />
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  {dish.badges?.map((b) => (
                    <span
                      key={b}
                      className="rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-amber-300 backdrop-blur"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif text-2xl leading-tight">{dish.name}</h3>
                  <span className="font-serif text-xl text-amber-400">{dish.price} €</span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed opacity-70">{dish.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-[10px] uppercase tracking-widest opacity-55">{dish.category}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToCart(dish, 1);
                    }}
                    className="flex items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1.5 text-[11px] font-medium text-amber-300 transition hover:bg-amber-400 hover:text-black"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Ajouter
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>

      <DishModal dish={selectedDish} onClose={() => setSelectedDish(null)} onAddToCart={onAddToCart} />
    </section>
  );
}