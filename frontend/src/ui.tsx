import type { ReactNode } from 'react';

export const input = 'w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm placeholder:text-ink/40';
export const primary = 'rounded-lg bg-cobalt px-4 py-2 text-sm font-bold text-white hover:bg-cobalt/90 disabled:cursor-not-allowed disabled:bg-ink/25';
export const secondary = 'rounded-lg border border-ink/25 bg-white px-3 py-2 text-sm font-medium hover:border-ink disabled:opacity-40';

export const Notice = ({ kind = 'error', children }: { kind?: 'error' | 'ok'; children: ReactNode }) => (
  <p role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg px-3 py-2 text-sm font-medium ${kind === 'error' ? 'bg-alarm/10 text-alarm' : 'bg-cobalt/10 text-cobalt'}`}>
    {children}
  </p>
);

export const Label = ({ text, children }: { text: string; children: ReactNode }) => (
  <label className="block text-sm font-medium"><span className="mb-1 block">{text}</span>{children}</label>
);
