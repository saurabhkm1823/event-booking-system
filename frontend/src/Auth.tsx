import { FormEvent, useState } from 'react';
import { api } from './api';
import { input, Label, Notice, primary } from './ui';

export default function Auth({ onLogin }: { onLogin: (token: string) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'register') await api('/auth/register', { body: form });
      const { accessToken } = await api<{ accessToken: string }>('/auth/login', { body: form });
      onLogin(accessToken);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-5 py-10 md:grid-cols-2">
      <div>
        <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">Your seat is waiting.</h1>
        <p className="mt-4 max-w-sm text-lg text-ink/70">Concerts, conferences, matches and plays. Pick an event, choose your tickets, done.</p>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold">{mode === 'login' ? 'Log in' : 'Create your account'}</h2>
        <Label text="Email"><input className={input} type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Label>
        <Label text="Password (8 characters or more)"><input className={input} type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Label>
        {error && <Notice>{error}</Notice>}
        <button className={`${primary} w-full`} disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        <button type="button" className="text-sm font-medium text-cobalt underline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}
        </button>
      </form>
    </main>
  );
}
