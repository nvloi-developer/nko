'use client';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';

export function FooterConsultLink({ label }: { label: string }) {
  const lead = useLeadDialog();
  return <button type="button" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }} onClick={() => lead.open({ source: 'HOME_HERO' })}>{label}</button>;
}
