import { SITE_CONFIG } from '../config';

export default function AgencyBanner({ onOpenDemo }) {
  return (
    <div className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border border-amber-400/25 bg-black/80 px-4 py-2 text-[11px] text-white backdrop-blur-md">
      <span className="opacity-75">
        Site conçu par <strong className="text-amber-300">WebNest</strong>
      </span>
    </div>
  );
}