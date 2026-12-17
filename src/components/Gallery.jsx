import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { SITE_CONFIG } from '../config';

export default function Gallery() {
  const [active, setActive] = useState(null);

  return (
    <section id="gallery" className="mx-auto max-w-7xl px-6 py-24 md:px-10">
      <div className="mb-12 text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-amber-400">Atmosphère</p>
        <h2 className="mt-2 font-serif text-4xl md:text-5xl">L’Expérience en Images</h2>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {SITE_CONFIG.gallery.map((img, i) => (
          <motion.button
            key={img.url}
            whileHover={{ scale: 1.02 }}
            onClick={() => setActive(img)}
            className={`group relative overflow-hidden rounded-xl ${i === 0 ? 'col-span-2 md:col-span-1 md:row-span-2' : ''}`}
          >
            <img
              src={img.url}
              alt={img.caption}
              loading="lazy"
              className="h-full min-h-[220px] w-full object-cover transition duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/75 via-transparent to-transparent p-4 opacity-0 transition group-hover:opacity-100">
              <span className="font-serif text-lg text-amber-200">{img.caption}</span>
            </div>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActive(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
          >
            <button onClick={() => setActive(null)} className="absolute right-6 top-6 text-white hover:text-amber-400">
              <X className="h-7 w-7" />
            </button>
            <img src={active.url} alt={active.caption} className="max-h-[85vh] rounded-xl object-contain" />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}