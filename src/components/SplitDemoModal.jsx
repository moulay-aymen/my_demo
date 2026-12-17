import { X } from 'lucide-react';
import AdminDashboard from './AdminDashboard';

// Écran divisé pour les présentations clients (Site client à gauche, Dashboard temps réel à droite)
export default function SplitDemoModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black">
      <div className="flex items-center justify-between border-b border-amber-400/30 bg-[#0a0a0a] px-5 py-2.5 text-xs">
        <span className="uppercase tracking-[0.2em] text-amber-400">
          Mode Démo Live — Passez une commande à gauche, regardez-la apparaître à droite
        </span>
        <button
          onClick={onClose}
          className="flex items-center gap-1 rounded-full border border-white/20 px-3 py-1 hover:border-amber-400"
        >
          <X className="h-3.5 w-3.5" /> Quitter
        </button>
      </div>
      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-2">
        <iframe src="/" title="Site Client" className="h-full w-full border-r border-white/10" />
        <AdminDashboard open={true} embedded={true} />
      </div>
    </div>
  );
}