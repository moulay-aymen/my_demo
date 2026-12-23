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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (email) setSubscribed(true);
          }}
          className="flex w-full max-w-sm gap-2"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Lettre privée (email)"
            className="flex-1 rounded-full border border-white/15 bg-transparent px-4 py-2 text-xs focus:border-amber-400 focus:outline-none"
          />
          <button className="rounded-full bg-amber-400 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-black hover:bg-amber-300">
            {subscribed ? 'Inscrit ✓' : 'OK'}
          </button>
        </form>
        
      </div>
    </footer>
  );
}
