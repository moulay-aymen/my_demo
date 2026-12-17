import { useEffect, useState } from 'react';
import { ShoppingBag, Sun, Moon, SplitSquareHorizontal, Menu, X } from 'lucide-react';
import { SITE_CONFIG } from '../config';

export default function Navbar({ cartCount, onOpenCart, onOpenDemo, theme, onToggleTheme }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { label: 'Histoire', href: '#about' },
    { label: 'Menu', href: '#menu' },
    { label: 'Galerie', href: '#gallery' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <header
      className={`fixed left-0 right-0 top-0 z-40 transition-all duration-500 ${
        scrolled ? 'glass py-3 shadow-2xl' : 'bg-transparent py-6'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 md:px-10">
        <a href="#hero" className="font-serif text-2xl tracking-[0.28em] text-amber-400">
          {SITE_CONFIG.brandName}
        </a>

        <nav className="hidden items-center gap-8 text-xs uppercase tracking-[0.2em] md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="transition hover:text-amber-400">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenDemo}
            className="hidden items-center gap-1.5 rounded-full border border-amber-400/40 px-3 py-1.5 text-[11px] uppercase tracking-wider text-amber-300 transition hover:bg-amber-400/15 lg:flex"
            title="Mode présentation client (Écran divisé)"
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            Démo Live
          </button>

          <button
            onClick={onToggleTheme}
            aria-label="Changer de thème"
            className="rounded-full border border-white/15 p-2 transition hover:border-amber-400 hover:text-amber-400"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            onClick={onOpenCart}
            aria-label="Ouvrir le panier"
            className="relative rounded-full border border-white/15 p-2 transition hover:border-amber-400 hover:text-amber-400"
          >
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-bold text-black">
                {cartCount}
              </span>
            )}
          </button>

          <a
            href="#reservation"
            className="hidden rounded-full bg-amber-400 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-black transition hover:bg-amber-300 sm:inline-block"
          >
            Réserver
          </a>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Menu mobile"
            className="rounded-full border border-white/15 p-2 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="glass mt-3 flex flex-col gap-4 px-6 py-5 md:hidden">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setMobileOpen(false)}
              className="text-sm uppercase tracking-widest hover:text-amber-400"
            >
              {l.label}
            </a>
          ))}
          <button
            onClick={() => {
              setMobileOpen(false);
              onOpenDemo();
            }}
            className="text-left text-sm uppercase tracking-widest text-amber-400"
          >
            Voir la démo live
          </button>
        </div>
      )}
    </header>
  );
}