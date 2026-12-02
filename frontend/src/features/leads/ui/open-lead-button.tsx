'use client';
import type { ReactNode } from 'react';
import { Button, type ButtonProps } from '@/shared/ui/button';
import { useLeadDialog } from '../application/lead-dialog-provider';
import type { LeadContext } from '../domain/lead';

/** Client island so Server Components can open the lead dialog. */
export function OpenLeadButton({ context, children, ...props }: Omit<ButtonProps, 'onClick' | 'children'> & { context: LeadContext; children: ReactNode }) {
  const lead = useLeadDialog();
  return <Button {...props} onClick={() => lead.open(context)}>{children}</Button>;
}
