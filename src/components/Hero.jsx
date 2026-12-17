import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { SITE_CONFIG } from '../config';

function AnimatedLetters({ text, delay = 0 }) {
  return (
    <span className="inline-block">
      {text.split('').map((char, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: delay + i * 0.035, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block"
        >
          {char === ' ' ? '\u00A0' : char}
        </motion.span>
      ))}
    </span>
  );
}

export default function Hero() {
  return (
    <section id="hero" className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <motion.img
        src={SITE_CONFIG.hero.image}
        alt={SITE_CONFIG.brandName}
        initial={{ scale: 1.12 }}
        animate={{ scale: 1.0 }}
        transition={{ duration: 2.2, ease: 'easeOut' }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/50 to-[#0a0a0a]" />

      <div className="relative z-10 mx-auto max-w-5xl px-6 text-center text-[#f5f0e8]">
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-5 text-xs uppercase tracking-[0.4em] text-amber-400"
        >
          {SITE_CONFIG.hero.subtitle}
        </motion.p>

        <h1 className="font-serif text-5xl font-light leading-[1.05] tracking-tight sm:text-7xl md:text-8xl">
          <AnimatedLetters text={SITE_CONFIG.hero.titleLine1} delay={0.15} />
          <br />
          <span className="italic text-amber-300">
            <AnimatedLetters text={SITE_CONFIG.hero.titleLine2} delay={0.45} />
          </span>
        </h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0, duration: 0.7 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <motion.a
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            href="#reservation"
            className="rounded-full bg-amber-400 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-black shadow-lg shadow-amber-500/20 transition hover:bg-amber-300"
          >
            {SITE_CONFIG.hero.ctaPrimary}
          </motion.a>
          <motion.a
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            href="#menu"
            className="glass rounded-full px-8 py-3.5 text-xs uppercase tracking-[0.2em] transition hover:border-amber-400"
          >
            {SITE_CONFIG.hero.ctaSecondary}
          </motion.a>
        </motion.div>
      </div>

      <motion.a
        href="#about"
        aria-label="Défiler vers le bas"
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 text-amber-400/80"
      >
        <ArrowDown className="h-6 w-6" />
      </motion.a>
    </section>
  );
}