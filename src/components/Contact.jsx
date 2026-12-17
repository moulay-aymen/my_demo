import { MapPin, Phone, Clock, Mail } from 'lucide-react';
import { SITE_CONFIG } from '../config';

export default function Contact() {
  return (
    <section id="contact" className="mx-auto max-w-7xl px-6 py-24 md:px-10">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-6">
          <p className="text-xs uppercase tracking-[0.35em] text-amber-400">Nous Trouver</p>
          <h2 className="font-serif text-4xl md:text-5xl">Contact & Horaires</h2>

          <div className="space-y-4 pt-2 text-sm opacity-85">
            <p className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-amber-400" />
              <span>{SITE_CONFIG.address}</span>
            </p>
            <p className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-amber-400" />
              <span>{SITE_CONFIG.phone}</span>
            </p>
            <p className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-amber-400" />
              <span>{SITE_CONFIG.email}</span>
            </p>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 text-amber-400" />
              <div className="space-y-1">
                {SITE_CONFIG.hours.map((h) => (
                  <p key={h.day}>
                    <span className="font-medium text-amber-200">{h.day} :</span> {h.time}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="glass h-80 w-full overflow-hidden rounded-2xl sm:h-96 md:h-full">
          <iframe
            title="Carte du restaurant"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(SITE_CONFIG.address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
            className="h-full w-full border-0"
            style={{ width: '100%', height: '100%', display: 'block' }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}