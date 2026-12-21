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
import LiveStatusTracker from './components/LiveStatusTracker';

function readIdList(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(raw) ? raw.filter(Boolean) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState('dark');
  const [menu, setMenu] = useState([]);
  const [menuError, setMenuError] = useState('');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [adminPage, setAdminPage] = useState(() => window.location.hash === '#/admin');

  const [myOrderIds, setMyOrderIds] = useState(() => {
    const list = readIdList('my_order_ids');
    const legacy = localStorage.getItem('active_order_id');
    return legacy && !list.includes(legacy) ? [legacy, ...list] : list;
  });

  const [myReservationIds, setMyReservationIds] = useState(() => {
    const list = readIdList('my_reservation_ids');
    const legacy = localStorage.getItem('active_reservation_id');
    return legacy && !list.includes(legacy) ? [legacy, ...list] : list;
  });

  const [notice, setNotice] = useState('');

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

  function handleOrderCreated(orderId) {
    if (!orderId) return;
    setMyOrderIds((prev) => {
      const next = prev.includes(orderId) ? prev : [orderId, ...prev];
      localStorage.setItem('my_order_ids', JSON.stringify(next));
      return next;
    });
    localStorage.removeItem('active_order_id');
    setNotice('Commande envoyée ! Vous pouvez suivre son état en bas de la page.');
    setTimeout(() => setNotice(''), 6000);
  }

  function handleReservationCreated(resId) {
    if (!resId) return;
    setMyReservationIds((prev) => {
      const next = prev.includes(resId) ? prev : [resId, ...prev];
      localStorage.setItem('my_reservation_ids', JSON.stringify(next));
      return next;
    });
    localStorage.removeItem('active_reservation_id');
    setNotice('Réservation envoyée ! Vous pouvez suivre son état en bas de la page.');
    setTimeout(() => setNotice(''), 6000);
  }

  function handleRemoveTrackedOrder(orderId) {
    setMyOrderIds((prev) => {
      const next = prev.filter((id) => id !== orderId);
      localStorage.setItem('my_order_ids', JSON.stringify(next));
      return next;
    });
  }

  function handleRemoveTrackedReservation(resId) {
    setMyReservationIds((prev) => {
      const next = prev.filter((id) => id !== resId);
      localStorage.setItem('my_reservation_ids', JSON.stringify(next));
      return next;
    });
  }

  function openAdminDashboard() {
    window.location.hash = '#/admin';
    setAdminPage(true);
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
          setAdminPage(false);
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
        <Reservation onReservationCreated={handleReservationCreated} />
        <Contact />
      </main>

      <LiveStatusTracker
        orderIds={myOrderIds}
        reservationIds={myReservationIds}
        onRemoveOrderId={handleRemoveTrackedOrder}
        onRemoveReservationId={handleRemoveTrackedReservation}
      />

      <Footer onOpenAdmin={openAdminDashboard} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={updateQty}
        onRemove={removeFromCart}
        onClearCart={() => setCart([])}
        onOrderCreated={handleOrderCreated}
      />

      {notice && (
        <div className="fixed bottom-4 left-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 rounded-2xl border border-amber-400/60 bg-[#111]/95 px-4 py-3 text-center text-xs text-amber-200 shadow-2xl backdrop-blur-md">
          <p>{notice}</p>
          <a
            href="#suivi-direct"
            onClick={() => setNotice('')}
            className="mt-1.5 inline-block font-semibold text-amber-400 underline"
          >
            Voir le suivi en bas →
          </a>
        </div>
      )}
    </div>
  );
}