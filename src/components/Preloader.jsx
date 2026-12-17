import { motion } from 'framer-motion';
import { SITE_CONFIG } from '../config';

export default function Preloader() {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.7, ease: 'easeInOut' } }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#070707]"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, letterSpacing: '0.6em' }}
        animate={{ opacity: 1, scale: 1, letterSpacing: '0.35em' }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="font-serif text-4xl md:text-6xl text-amber-400 uppercase"
      >
        {SITE_CONFIG.brandName}
      </motion.div>
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.1, delay: 0.2, ease: 'easeInOut' }}
        className="mt-5 h-[1px] w-40 origin-left bg-gradient-to-r from-transparent via-amber-400 to-transparent"
      />
    </motion.div>
  );
}