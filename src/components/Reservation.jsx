import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Calendar, Clock, Users } from 'lucide-react';

export default function Reservation() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    time: '20:00',
    guests: 2,
    name: '',
    email: '',
    phone: '',
    notes: '',
  });

  async function submit(e) {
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
      setConfirmation(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="reservation" className="mx-auto max-w-3xl px-6 py-24">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.35em] text-amber-400">Réservation</p>
        <h2 className="mt-2 font-serif text-4xl md:text-5xl">Réserver votre Table</h2>
      </div>

      <div className="glass rounded-2xl p-6 md:p-10">
        {confirmation ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-amber-400" />
            <h3 className="mt-4 font-serif text-3xl">Demande Confirmée</h3>
            <p className="mt-2 text-sm opacity-75">
              Numéro de réservation : <strong className="text-amber-400">{confirmation.id}</strong>
            </p>
            <p className="mt-1 text-xs opacity-60">
              {confirmation.date} à {confirmation.time} · {confirmation.guests} couvert(s)
            </p>
            <button
              onClick={() => {
                setConfirmation(null);
                setStep(1);
              }}
              className="mt-6 rounded-full border border-amber-400/50 px-6 py-2 text-xs uppercase tracking-wider text-amber-300"
            >
              Nouvelle réservation
            </button>
          </motion.div>
        ) : (
          <form onSubmit={submit}>
            {step === 1 && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-wider opacity-70">
                      <Calendar className="h-3.5 w-3.5 text-amber-400" /> Date
                    </span>
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-wider opacity-70">
                      <Clock className="h-3.5 w-3.5 text-amber-400" /> Heure
                    </span>
                    <select
                      value={form.time}
                      onChange={(e) => setForm({ ...form, time: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm focus:border-amber-400 focus:outline-none"
                    >
                      {['12:30', '13:00', '19:30', '20:00', '20:30', '21:00', '21:30'].map((t) => (
                        <option key={t} value={t} className="bg-[#141414]">
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-2 flex items-center gap-1.5 text-xs uppercase tracking-wider opacity-70">
                      <Users className="h-3.5 w-3.5 text-amber-400" /> Convives
                    </span>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={form.guests}
                      onChange={(e) => setForm({ ...form, guests: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm focus:border-amber-400 focus:outline-none"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full rounded-full bg-amber-400 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-black transition hover:bg-amber-300"
                >
                  Continuer
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Nom complet"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm focus:border-amber-400 focus:outline-none"
                  />
                  <input
                    required
                    placeholder="Téléphone"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <input
                  type="email"
                  placeholder="Email (optionnel)"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm focus:border-amber-400 focus:outline-none"
                />
                <textarea
                  rows="2"
                  placeholder="Allergies ou occasion particulière..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm focus:border-amber-400 focus:outline-none"
                />
                {error && <p className="text-xs text-red-400">{error}</p>}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-full border border-white/15 px-6 py-3 text-xs uppercase tracking-wider"
                  >
                    Retour
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 rounded-full bg-amber-400 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-black hover:bg-amber-300 disabled:opacity-50"
                  >
                    {loading ? 'Confirmation...' : 'Confirmer la réservation'}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </section>
  );
}