'use client';
import { useEffect, useState } from 'react';

/** SSR-safe media query (false on the server and first render). */
export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}
export const NARROW_QUERY = '(max-width: 920px)';
