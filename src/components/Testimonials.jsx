import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star } from 'lucide-react';
import { SITE_CONFIG } from '../config';

export default function Testimonials() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % SITE_CONFIG.testimonials.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const current = SITE_CONFIG.testimonials[index];

  return (
    <section className="mx-auto max-w-4xl px-6 py-24 text-center">
      <p className="text-xs uppercase tracking-[0.35em] text-amber-400">Témoignages</p>
      <div className="mt-6 flex justify-center gap-1 text-amber-400">
        {[...Array(5)].map((_, i) => (
          <Star key={i} className="h-4 w-4 fill-amber-400" />
        ))}
      </div>

      <div className="relative mt-6 min-h-[170px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.45 }}
          >
            <p className="font-serif text-2xl italic leading-relaxed md:text-3xl">“{current.text}”</p>
            <p className="mt-5 text-sm font-medium text-amber-300">{current.name}</p>
            <p className="text-xs uppercase tracking-widest opacity-60">{current.role}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-6 flex justify-center gap-2">
        {SITE_CONFIG.testimonials.map((_, i) => (
          <button
            key={i}
            onClick={() => setIndex(i)}
            aria-label={`Avis ${i + 1}`}
            className={`h-1.5 rounded-full transition-all ${i === index ? 'w-8 bg-amber-400' : 'w-2 bg-white/25'}`}
          />
        ))}
      </div>
    </section>
  );
}