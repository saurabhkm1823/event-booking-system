export interface EventItem {
  id: number; code: string; name: string; venue: string; category: string;
  startsAt: string; price: number; seatsAvailable: number;
}
export interface Booking {
  id: number; eventId: number; tickets: number; totalPrice: number; bookedAt: string;
  status: 'confirmed' | 'cancelled'; canCancel: boolean;
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'startsAt'> | null;
}

const TOKEN_KEY = 'boxoffice.token';

/** Keeps the login token. The role is read from it only to decide what to show; the server enforces access. */
export const session = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  set(token: string) { localStorage.setItem(TOKEN_KEY, token); },
  clear() { localStorage.removeItem(TOKEN_KEY); },
  get role(): 'user' | 'admin' {
    try { return JSON.parse(atob(this.token!.split('.')[1])).role; } catch { return 'user'; }
  },
};

/** Calls the backend and turns error responses into readable Error messages. */
export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: options.method ?? (options.body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', ...(session.token && { Authorization: `Bearer ${session.token}` }) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && session.token) window.dispatchEvent(new Event('session-expired'));
    const message = data?.message;
    throw new Error(Array.isArray(message) ? message.join(', ') : (message ?? 'Something went wrong'));
  }
  return data as T;
}

export const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
export const when = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

/** Whether tickets can be bought: not sold out and not started. */
export function bookState(e: EventItem): 'open' | 'soldout' | 'started' {
  if (new Date(e.startsAt) <= new Date()) return 'started';
  return e.seatsAvailable > 0 ? 'open' : 'soldout';
}
