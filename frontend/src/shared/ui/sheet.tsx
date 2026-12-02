'use client';
import type { ReactNode } from 'react';
import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Bottom sheet (mobile menu, mobile filters) — Radix Dialog with the mockup .sheet look. */
export function Sheet({ open, onOpenChange, title, closeLabel, children, footer }: SheetProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="sheet-bg">
          <D.Content className="sheet">
            <div className="sh">
              <D.Title asChild><b className="row" style={{ gap: 8 }}>{title}</b></D.Title>
              <D.Close aria-label={closeLabel} className="icon-btn" style={{ width: 36, height: 36 }}><X className="i" aria-hidden /></D.Close>
            </div>
            <D.Description className="sr-only">{typeof title === 'string' ? title : ''}</D.Description>
            <div className="sb">{children}</div>
            {footer && <div className="sf">{footer}</div>}
          </D.Content>
        </D.Overlay>
      </D.Portal>
    </D.Root>
  );
}
