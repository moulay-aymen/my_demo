import { useState } from 'react';
import { CheckCircle2, Calendar, Clock, Users } from 'lucide-react';

export default function Reservation({ onReservationCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    date: new Date().toISOString().split('T')[0],
    time: '20:00',
    guests: 2,
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdReservation, setCreatedReservation] = useState(null);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la réservation.');

      setCreatedReservation(data);
      onReservationCreated?.(data.id);
      setForm((prev) => ({ ...prev, name: '', email: '', phone: '', notes: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function goToBottomTracker() {
    document.getElementById('suivi-direct')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section id="reservation" className="mx-auto my-20 max-w-4xl px-4 sm:px-6">
      <div className="mb-8 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-amber-400">Réservation</p>
        <h2 className="mt-2 font-serif text-3xl sm:text-4xl">Réserver une Table</h2>
      </div>

      {createdReservation ? (
        <div className="rounded-3xl border border-amber-400/40 bg-white/[0.03] p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-amber-400" />
          <h3 className="mt-4 font-serif text-2xl">Réservation Enregistrée</h3>
          <p className="mt-1 text-xs opacity-75">
            Référence : <strong className="font-mono text-amber-400">{createdReservation.id}</strong> ·{' '}
            Statut actuel : <strong>{createdReservation.status || 'En attente'}</strong>
          </p>
          <p className="mx-auto mt-3 max-w-md rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">
            Vous pouvez suivre l’état de votre réservation (En attente / Confirmée) en direct en bas de la page.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={goToBottomTracker}
              className="rounded-full bg-amber-400 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-black hover:bg-amber-300"
            >
              Voir le suivi en bas de page
            </button>
            <button
              type="button"
              onClick={() => setCreatedReservation(null)}
              className="rounded-full border border-white/15 px-6 py-2.5 text-xs uppercase tracking-wider hover:border-amber-400"
            >
              Nouvelle réservation
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="grid gap-4 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:grid-cols-2 sm:p-8"
        >
          <input
            required
            placeholder="Nom complet"
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            className="rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-xs focus:border-amber-400 focus:outline-none"
          />
          <input
            type="email"
            placeholder="Email (optionnel)"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            className="rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-xs focus:border-amber-400 focus:outline-none"
          />
          <input
            required
            placeholder="Téléphone"
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            className="rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-xs focus:border-amber-400 focus:outline-none"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-xs focus-within:border-amber-400">
              <Calendar className="h-4 w-4 shrink-0 text-amber-400" />
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                className="min-w-0 w-full bg-transparent text-xs focus:outline-none [color-scheme:dark]"
              />
            </label>
            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-xs focus-within:border-amber-400">
              <Clock className="h-4 w-4 shrink-0 text-amber-400" />
              <input
                type="time"
                required
                value={form.time}
                onChange={(e) => updateField('time', e.target.value)}
                className="min-w-0 w-full bg-transparent text-xs focus:outline-none [color-scheme:dark]"
              />
            </label>
            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-xs focus-within:border-amber-400">
              <Users className="h-4 w-4 shrink-0 text-amber-400" />
              <input
                type="number"
                min={1}
                max={20}
                required
                value={form.guests}
                onChange={(e) => updateField('guests', Number(e.target.value))}
                className="min-w-0 w-full bg-transparent text-xs focus:outline-none"
              />
            </label>
          </div>

          <textarea
            rows={3}
            placeholder="Préférences de table, allergie, occasion..."
            value={form.notes}
            onChange={(e) => updateField('notes', e.target.value)}
            className="rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-xs focus:border-amber-400 focus:outline-none sm:col-span-2"
          />

          {error && <p className="text-xs text-red-400 sm:col-span-2">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-amber-400 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-black hover:bg-amber-300 sm:col-span-2"
          >
            {loading ? 'Envoi...' : 'Confirmer la réservation'}
          </button>
        </form>
      )}
    </section>
  );
}