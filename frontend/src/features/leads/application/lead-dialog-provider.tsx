'use client';
import dynamic from 'next/dynamic';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { LeadContext } from '../domain/lead';

const LeadDialog = dynamic(() => import('../ui/lead-dialog').then((m) => m.LeadDialog), { ssr: false });

interface LeadDialogValue { open: (ctx: LeadContext) => void }
const LeadDialogContext = createContext<LeadDialogValue | null>(null);

/** Opens the shared lead form in a dialog from anywhere (header CTA, pricing cards, compare, mobile CTA). */
export function LeadDialogProvider({ children }: { children: ReactNode }) {
  const [ctx, setCtx] = useState<LeadContext | null>(null);
  const [key, setKey] = useState(0);
  const open = useCallback((c: LeadContext) => { setCtx(c); setKey((k) => k + 1); }, []);
  const value = useMemo(() => ({ open }), [open]);
  return (
    <LeadDialogContext.Provider value={value}>
      {children}
      {ctx && <LeadDialog key={key} context={ctx} onClose={() => setCtx(null)} />}
    </LeadDialogContext.Provider>
  );
}

export function useLeadDialog(): LeadDialogValue {
  const c = useContext(LeadDialogContext);
  if (!c) throw new Error('useLeadDialog must be used inside <LeadDialogProvider>');
  return c;
}
