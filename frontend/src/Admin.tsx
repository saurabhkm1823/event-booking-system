import { FormEvent, useEffect, useState } from 'react';
import { api, EventItem, money, when } from './api';
import { input, Label, Notice, primary, secondary } from './ui';

const blank = { code: '', name: '', venue: '', category: 'concert', startsAt: '', price: '', seatsAvailable: '' };
/** Converts an ISO time to the local value a datetime-local input expects. */
const toLocalInput = (iso: string) => new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function Admin() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [extra, setExtra] = useState<Record<number, string>>({});
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const load = () => api<EventItem[]>('/events').then(setEvents).catch((e: Error) => setMessage({ kind: 'error', text: e.message }));
  useEffect(() => { void load(); }, []);
  const run = async (action: () => Promise<unknown>, ok: string) => {
    try { await action(); setMessage({ kind: 'ok', text: ok }); await load(); return true; } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); return false; }
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    const details = { code: form.code, name: form.name, venue: form.venue, category: form.category, startsAt: new Date(form.startsAt).toISOString(), price: Number(form.price) };
    const done = editing
      ? await run(() => api(`/events/${editing}`, { method: 'PUT', body: details }), 'Event updated')
      : await run(() => api('/events', { body: { ...details, seatsAvailable: Number(form.seatsAvailable) } }), 'Event added');
    if (done) { setForm(blank); setEditing(null); }
  }

  const edit = (ev: EventItem) => {
    setEditing(ev.id);
    setForm({ code: ev.code, name: ev.name, venue: ev.venue, category: ev.category, startsAt: toLocalInput(ev.startsAt), price: String(ev.price), seatsAvailable: String(ev.seatsAvailable) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const f = (k: keyof typeof blank) => ({ className: input, value: form[k], onChange: (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-extrabold tracking-tight">Manage events</h1>
      <form onSubmit={save} className="grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <h2 className="text-xl font-bold sm:col-span-2 lg:col-span-3">{editing ? 'Edit event' : 'Add an event'}</h2>
        <Label text="Event code (unique)"><input {...f('code')} required maxLength={32} /></Label>
        <Label text="Name"><input {...f('name')} required /></Label>
        <Label text="Venue"><input {...f('venue')} required /></Label>
        <Label text="Category"><input {...f('category')} required list="categories" /></Label>
        <datalist id="categories">{['concert', 'conference', 'sports', 'theatre'].map((c) => <option key={c} value={c} />)}</datalist>
        <Label text="Date and time"><input {...f('startsAt')} type="datetime-local" required /></Label>
        <Label text="Ticket price"><input {...f('price')} type="number" min={0} step="0.01" required /></Label>
        {!editing && <Label text="Seats available"><input {...f('seatsAvailable')} type="number" min={0} step={1} required /></Label>}
        <div className="flex items-end gap-2">
          <button className={primary}>{editing ? 'Save changes' : 'Add event'}</button>
          {editing && <button type="button" className={secondary} onClick={() => { setEditing(null); setForm(blank); }}>Cancel edit</button>}
        </div>
      </form>

      {message && <Notice kind={message.kind}>{message.text}</Notice>}

      <div className="space-y-3">
        {events.length === 0 && <p className="rounded-2xl bg-white p-6 text-ink/70">No upcoming events yet. Add the first one above.</p>}
        {events.map((ev) => (
          <article key={ev.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5">
            <div>
              <h3 className="text-lg font-bold">{ev.name} <span className="text-sm font-medium text-ink/60">{ev.code}</span></h3>
              <p className="text-sm text-ink/70">{ev.venue}, {when(ev.startsAt)}, {money(ev.price)}, {ev.seatsAvailable} seats left</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input aria-label={`Seats to add to ${ev.name}`} className={`${input} !w-20`} type="number" min={1} placeholder="Seats" value={extra[ev.id] ?? ''} onChange={(e) => setExtra({ ...extra, [ev.id]: e.target.value })} />
              <button className={secondary} onClick={() => run(async () => { await api(`/events/${ev.id}/add-seats`, { body: { seats: Number(extra[ev.id]) } }); setExtra({ ...extra, [ev.id]: '' }); }, 'Seats added')}>Add seats</button>
              <button className={secondary} onClick={() => edit(ev)}>Edit</button>
              <button className={`${secondary} !text-alarm`} onClick={() => window.confirm(`Delete ${ev.name}?`) && run(() => api(`/events/${ev.id}`, { method: 'DELETE' }), 'Event deleted')}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
