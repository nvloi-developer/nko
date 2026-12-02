'use client';
import type { ReactNode } from 'react';
import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

/** Right side panel (lead detail, audit diff, forms) — Radix Dialog with the mockup .drawer look. */
export function Drawer({ open, onOpenChange, title, closeLabel, children, footer }: { open: boolean; onOpenChange: (v: boolean) => void; title: ReactNode; closeLabel: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="drawer-bg" />
        <D.Content className="drawer" aria-describedby={undefined}>
          <div className="dh"><D.Title asChild><b style={{ color: 'var(--heading)' }}>{title}</b></D.Title><D.Close className="icon-btn" aria-label={closeLabel} style={{ width: 34, height: 34 }}><X className="i" aria-hidden /></D.Close></div>
          <div className="db">{children}</div>
          {footer && <div className="dh" style={{ borderTop: '1px solid var(--line)', borderBottom: 'none', justifyContent: 'flex-end', gap: 8 }}>{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
