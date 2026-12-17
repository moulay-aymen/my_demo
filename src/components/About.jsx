import { motion } from 'framer-motion';
import { SITE_CONFIG } from '../config';

export default function About() {
  return (
    <section id="about" className="mx-auto max-w-7xl px-6 py-28 md:px-10">
      <div className="grid items-center gap-14 md:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8 }}
          className="relative"
        >
          <div className="overflow-hidden rounded-2xl border border-amber-400/20">
            <img
              src={SITE_CONFIG.chef.image}
              alt={SITE_CONFIG.chef.name}
              loading="lazy"
              className="h-[460px] w-full object-cover transition duration-700 hover:scale-105"
            />
          </div>
          <div className="glass absolute -bottom-6 -right-4 rounded-xl px-6 py-4 md:-right-8">
            <p className="font-serif text-xl text-amber-400">{SITE_CONFIG.chef.name}</p>
            <p className="text-xs uppercase tracking-widest opacity-75">{SITE_CONFIG.chef.role}</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          <p className="mb-3 text-xs uppercase tracking-[0.35em] text-amber-400">Notre Philosophie</p>
          <h2 className="font-serif text-4xl font-light md:text-5xl">
            L’exigence du geste, <span className="italic text-amber-300">la pureté du goût</span>
          </h2>
          <p className="mt-6 leading-relaxed opacity-80">{SITE_CONFIG.chef.story}</p>

          <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-8">
            {SITE_CONFIG.chef.stats.map((stat) => (
              <div key={stat.label}>
                <p className="font-serif text-4xl text-amber-400">
                  {stat.value}
                  {stat.suffix}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wider opacity-65">{stat.label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}