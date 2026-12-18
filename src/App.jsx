import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import Preloader from './components/Preloader';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import MenuSection from './components/MenuSection';
import Gallery from './components/Gallery';
import Testimonials from './components/Testimonials';
import Reservation from './components/Reservation';
import Contact from './components/Contact';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState('dark');
  const [menu, setMenu] = useState([]);
  const [menuError, setMenuError] = useState('');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [adminPage, setAdminPage] = useState(() => window.location.hash === '#/admin');

  // Écran d'intro cinématographique
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1400);
    return () => clearTimeout(t);
  }, []);

  // Thème clair / sombre
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  // Synchronisation avec #/admin + raccourci Ctrl+Shift+A
  useEffect(() => {
    const onHashChange = () => {
      setAdminPage(window.location.hash === '#/admin');
    };

    const onKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        window.location.hash = window.location.hash === '#/admin' ? '' : '#/admin';
      }
    };

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Chargement du menu depuis l'API Express
  useEffect(() => {
    fetch('/api/menu')
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => setMenu(data))
      .catch(() =>
        setMenuError('Impossible de charger la carte (vérifiez que le serveur backend est démarré).')
      );
  }, []);

  function addToCart(dish, qty = 1) {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === dish.id);
      if (existing) {
        return prev.map((i) => (i.id === dish.id ? { ...i, quantity: i.quantity + qty } : i));
      }
      return [...prev, { id: dish.id, name: dish.name, price: dish.price, quantity: qty }];
    });
    setCartOpen(true);
  }

  function updateQty(id, qty) {
    if (qty <= 0) return removeFromCart(id);
    setCart((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)));
  }

  function removeFromCart(id) {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  // Page complète Admin Dashboard
  if (adminPage) {
    return (
      <AdminDashboard
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onBack={() => {
          window.location.hash = '';
        }}
      />
    );
  }

  return (
    <div
      className={`min-h-screen overflow-x-hidden transition-colors duration-500 ${
        theme === 'dark' ? 'bg-[#0a0a0a] text-[#f5f0e8]' : 'bg-[#f7f2e8] text-[#1a1612]'
      }`}
    >
      <AnimatePresence>{loading && <Preloader />}</AnimatePresence>

      {/* Petit lien discret en haut pour accéder à la page Admin */}
      <div
        className={`flex justify-end border-b px-4 py-1 text-[11px] sm:px-8 ${
          theme === 'dark'
            ? 'border-white/5 bg-[#0d0d0d] text-[#f5f0e8]/70'
            : 'border-black/5 bg-[#efe8db] text-[#1a1612]/70'
        }`}
      >
        <a href="#/admin" className="transition hover:text-amber-400 hover:underline">
          Admin →
        </a>
      </div>

      <Navbar
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <main>
        <Hero />
        <About />
        <MenuSection menu={menu} onAddToCart={addToCart} error={menuError} />
        <Gallery />
        <Testimonials />
        <Reservation />
        <Contact />
      </main>

      <Footer />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={updateQty}
        onRemove={removeFromCart}
        onClearCart={() => setCart([])}
      />
    </div>
  );
}
