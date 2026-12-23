import { useState } from 'react';
import { SITE_CONFIG } from '../config';

export default function Footer({ onOpenAdmin }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer className="border-t border-white/10 px-6 pb-20 pt-14">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 md:flex-row">
        <div>
          <p className="font-serif text-2xl tracking-[0.28em] text-amber-400">{SITE_CONFIG.brandName}</p>
          <p className="mt-2 text-xs opacity-60">{SITE_CONFIG.tagline} · {SITE_CONFIG.city}</p>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="mt-3 text-[11px] text-amber-300/75 underline-offset-4 transition hover:text-amber-300 hover:underline"
            >
              Admin Dashboard
            </button>
          )}
        </div>

        
      </div>
    </footer>
  );
}
