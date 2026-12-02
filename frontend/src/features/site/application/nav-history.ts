'use client';
/** In-app navigation trail (sessionStorage) so Back buttons can name where they return to (nko-frontend §6). */
export interface NavEntry { path: string; title: string }
const KEY = 'nko.navHistory.v1';
const MAX = 20;

const read = (): NavEntry[] => {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as NavEntry[]; } catch { return []; }
};
const write = (v: NavEntry[]) => { try { sessionStorage.setItem(KEY, JSON.stringify(v.slice(-MAX))); } catch { /* ignore */ } };

export const navHistory = {
  record(path: string, title: string) {
    const h = read();
    if (h.at(-1)?.path === path) { h[h.length - 1] = { path, title }; write(h); return; }
    if (h.at(-2)?.path === path) { write(h.slice(0, -1)); return; } // browser back
    write([...h, { path, title }]);
  },
  /** Entry before the current page, or null when the visitor arrived from outside. */
  previous(): NavEntry | null {
    const h = read();
    return h.length >= 2 ? h[h.length - 2] : null;
  },
};
