import { useEffect, useState } from 'react';
import Admin from './Admin';
import Auth from './Auth';
import Bookings from './Bookings';
import Events from './Events';
import { session } from './api';

type View = 'events' | 'bookings' | 'admin';

export default function App() {
  const [token, setToken] = useState(session.token);
  const [view, setView] = useState<View>('events');

  useEffect(() => {
    const expired = () => { session.clear(); setToken(null); };
    window.addEventListener('session-expired', expired);
    return () => window.removeEventListener('session-expired', expired);
  }, []);

  if (!token) return <Auth onLogin={(t) => { session.set(t); setToken(t); setView('events'); }} />;

  const tabs: [View, string][] = [['events', 'What’s on'], ['bookings', 'My bookings'], ...(session.role === 'admin' ? [['admin', 'Manage events'] as [View, string]] : [])];
  return (
    <>
      <header className="border-b border-ink/10 bg-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3" aria-label="Main">
          <span className="font-display text-xl font-extrabold text-cobalt">Boxoffice</span>
          {tabs.map(([id, label]) => (
            <button key={id} onClick={() => setView(id)} aria-current={view === id} className={`border-b-2 py-1 text-sm font-bold ${view === id ? 'border-flag' : 'border-transparent text-ink/60 hover:text-ink'}`}>{label}</button>
          ))}
          <button className="ml-auto text-sm font-medium underline" onClick={() => { session.clear(); setToken(null); }}>Log out</button>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">
        {view === 'events' && <Events />}
        {view === 'bookings' && <Bookings />}
        {view === 'admin' && session.role === 'admin' && <Admin />}
      </main>
    </>
  );
}
