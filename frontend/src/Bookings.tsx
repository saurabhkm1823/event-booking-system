import { useEffect, useState } from 'react';
import { api, Booking, money, when } from './api';
import { Notice, secondary } from './ui';

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');

  const load = () => api<Booking[]>('/bookings/me').then(setBookings).catch((e: Error) => setError(e.message));
  useEffect(() => { void load(); }, []);

  async function cancel(b: Booking) {
    if (!window.confirm(`Cancel ${b.tickets} ticket(s) for ${b.event?.name ?? 'this event'}?`)) return;
    setError('');
    try { await api(`/bookings/${b.id}/cancel`, { method: 'POST' }); await load(); } catch (e) { setError((e as Error).message); }
  }

  return (
    <section>
      <h1 className="text-4xl font-extrabold tracking-tight">My bookings</h1>
      <div className="mt-5 space-y-3">
        {error && <Notice>{error}</Notice>}
        {bookings === null && !error && <p className="text-ink/60">Loading your bookings…</p>}
        {bookings?.length === 0 && <p className="rounded-2xl bg-white p-6 text-ink/70">You haven’t booked anything yet. Find an event under “What’s on”.</p>}
        {bookings?.map((b) => (
          <article key={b.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 ${b.status === 'cancelled' ? 'opacity-60' : ''}`}>
            <div>
              <h2 className="text-lg font-bold">{b.event?.name ?? 'Event removed'}</h2>
              <p className="text-sm text-ink/70">{b.event ? `${b.event.venue}, ${when(b.event.startsAt)}` : 'This event is no longer listed'}</p>
              <p className="mt-1 text-sm">{b.tickets} ticket{b.tickets > 1 ? 's' : ''}, {money(b.totalPrice)}. Booked {when(b.bookedAt)}.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${b.status === 'confirmed' ? 'bg-cobalt/10 text-cobalt' : 'bg-ink/10 text-ink/70'}`}>{b.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span>
              {b.canCancel && <button className={secondary} onClick={() => cancel(b)}>Cancel booking</button>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
