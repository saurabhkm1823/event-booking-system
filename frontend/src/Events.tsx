import { FormEvent, useEffect, useState } from 'react';
import { api, bookState, EventItem, money, when } from './api';
import { input, Label, Notice, primary, secondary } from './ui';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];
const empty = { name: '', venue: '', category: '', minPrice: '', maxPrice: '', from: '', to: '' };

export default function Events() {
  const [filters, setFilters] = useState(empty);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [picked, setPicked] = useState<EventItem | null>(null);

  async function load(f = filters) {
    const q = new URLSearchParams();
    for (const [key, value] of Object.entries(f)) {
      if (!value) continue;
      q.set(key, key === 'from' ? new Date(`${value}T00:00:00`).toISOString() : key === 'to' ? new Date(`${value}T23:59:59`).toISOString() : value);
    }
    try { setEvents(await api<EventItem[]>(`/events/search?${q}`)); setError(''); } catch (e) { setError((e as Error).message); }
  }
  useEffect(() => { void load(empty); }, []);

  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setFilters({ ...filters, [k]: e.target.value });
  const submit = (e: FormEvent) => { e.preventDefault(); void load(); };
  const reset = () => { setFilters(empty); void load(empty); };

  return (
    <section>
      <h1 className="text-4xl font-extrabold tracking-tight">What’s on</h1>
      <form onSubmit={submit} className="mt-5 grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Search events">
        <Label text="Event name"><input className={input} value={filters.name} onChange={set('name')} placeholder="Rock night" /></Label>
        <Label text="Venue"><input className={input} value={filters.venue} onChange={set('venue')} placeholder="Arena" /></Label>
        <Label text="Category">
          <select className={input} value={filters.category} onChange={set('category')}>
            <option value="">Any category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
          </select>
        </Label>
        <div className="grid grid-cols-2 gap-2">
          <Label text="Min price"><input className={input} type="number" min={0} value={filters.minPrice} onChange={set('minPrice')} /></Label>
          <Label text="Max price"><input className={input} type="number" min={0} value={filters.maxPrice} onChange={set('maxPrice')} /></Label>
        </div>
        <Label text="From date"><input className={input} type="date" value={filters.from} onChange={set('from')} /></Label>
        <Label text="To date"><input className={input} type="date" value={filters.to} onChange={set('to')} /></Label>
        <div className="flex items-end gap-2 lg:col-span-2">
          <button className={primary}>Search events</button>
          <button type="button" className={secondary} onClick={reset}>Clear filters</button>
        </div>
      </form>

      <div className="mt-5 space-y-3">
        {notice && <Notice kind="ok">{notice}</Notice>}
        {error && <Notice>{error}</Notice>}
        {events === null && !error && <p className="text-ink/60">Loading events…</p>}
        {events?.length === 0 && <p className="rounded-2xl bg-white p-6 text-ink/70">No upcoming events match. Try clearing a filter.</p>}
        {events?.map((e) => <Ticket key={e.id} event={e} onBook={() => { setNotice(''); setPicked(e); }} />)}
      </div>

      {picked && (
        <BookDialog
          event={picked}
          onClose={() => setPicked(null)}
          onBooked={(msg) => { setPicked(null); setNotice(msg); void load(); }}
        />
      )}
    </section>
  );
}

function Ticket({ event: e, onBook }: { event: EventItem; onBook: () => void }) {
  const state = bookState(e);
  const label = { open: 'Book tickets', soldout: 'Sold out', started: 'Already started' }[state];
  const d = new Date(e.startsAt);
  return (
    <article className="ticket flex flex-col rounded-2xl bg-white sm:flex-row">
      <div className="flex flex-1 gap-4 p-5">
        <div className="w-14 shrink-0 text-center font-display leading-none">
          <div className="text-3xl font-extrabold text-cobalt">{d.getDate()}</div>
          <div className="mt-1 text-sm font-bold">{d.toLocaleString('en-IN', { month: 'short' })}</div>
        </div>
        <div>
          <p className="text-sm font-medium capitalize text-cobalt">{e.category}</p>
          <h2 className="text-xl font-bold leading-tight">{e.name}</h2>
          <p className="mt-1 text-sm text-ink/70">{e.venue}, {when(e.startsAt)}</p>
          {state === 'open' && e.seatsAvailable <= 10 && <p className="mt-2 text-sm font-bold text-alarm">Only {e.seatsAvailable} left</p>}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-ink/15 p-5 sm:w-[9.5rem] sm:flex-col sm:justify-center sm:border-l-2 sm:border-t-0">
        <p className="font-display text-2xl font-extrabold">{money(e.price)}</p>
        <button className={primary} disabled={state !== 'open'} onClick={onBook}>{label}</button>
      </div>
    </article>
  );
}

function BookDialog({ event, onClose, onBooked }: { event: EventItem; onClose: () => void; onBooked: (message: string) => void }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await api(`/events/${event.id}/book`, { body: { tickets } });
      onBooked(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}. Find them under My bookings.`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-10 grid place-items-center bg-ink/60 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Book ${event.name}`} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-2xl font-bold">{event.name}</h2>
        <p className="text-sm text-ink/70">{event.seatsAvailable} seats left at {money(event.price)} each</p>
        <Label text="Number of tickets">
          <input className={input} type="number" min={1} max={event.seatsAvailable} value={tickets} onChange={(e) => setTickets(Math.trunc(Number(e.target.value)))} />
        </Label>
        <p className="font-display text-xl font-bold">Total {money(event.price * (tickets > 0 ? tickets : 0))}</p>
        {error && <Notice>{error}</Notice>}
        <div className="flex gap-2">
          <button className={primary} disabled={busy || tickets < 1 || tickets > event.seatsAvailable} onClick={confirm}>{busy ? 'Booking…' : 'Confirm booking'}</button>
          <button className={secondary} onClick={onClose}>Not now</button>
        </div>
      </div>
    </div>
  );
}
