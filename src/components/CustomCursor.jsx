import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function CustomCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const move = (e) => setPos({ x: e.clientX, y: e.clientY });
    const over = (e) => {
      if (e.target.closest('button, a, input, select, textarea, [data-cursor="pointer"]')) {
        setHovering(true);
      }
    };
    const out = () => setHovering(false);

    window.addEventListener('mousemove', move);
    window.addEventListener('mouseover', over);
    window.addEventListener('mouseout', out);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseover', over);
      window.removeEventListener('mouseout', out);
    };
  }, []);

  return (
    <motion.div
      aria-hidden="true"
      animate={{
        x: pos.x - (hovering ? 20 : 8),
        y: pos.y - (hovering ? 20 : 8),
        scale: hovering ? 1.25 : 1,
      }}
      transition={{ type: 'spring', stiffness: 500, damping: 32, mass: 0.4 }}
      className="pointer-events-none fixed left-0 top-0 z-[90] hidden h-4 w-4 rounded-full border border-amber-400/80 mix-blend-difference md:block"
      style={{
        width: hovering ? 40 : 16,
        height: hovering ? 40 : 16,
        backgroundColor: hovering ? 'rgba(212,163,89,0.18)' : 'transparent',
      }}
    />
  );
}