'use client';
import type { ReactNode } from 'react';
import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Visually hidden description for screen readers. */
  description?: string;
  onOpenAutoFocus?: (e: Event) => void;
}

/** Radix Dialog with the mockup .modal-bg/.modal look (focus trap, Esc, scroll lock included). */
export function Dialog({ open, onOpenChange, title, closeLabel, children, footer, className, bodyClassName, description, onOpenAutoFocus }: DialogProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="modal-bg">
          <D.Content className={cn('modal pop-in', className)} onOpenAutoFocus={onOpenAutoFocus}>
            <div className="mh">
              <D.Title asChild><h3>{title}</h3></D.Title>
              <D.Close className="icon-btn" aria-label={closeLabel} style={{ width: 36, height: 36 }}><X className="i" aria-hidden /></D.Close>
            </div>
            {description ? <D.Description className="sr-only">{description}</D.Description> : <D.Description className="sr-only">{typeof title === 'string' ? title : ''}</D.Description>}
            <div className={cn('mb', bodyClassName)}>{children}</div>
            {footer && <div className="mf">{footer}</div>}
          </D.Content>
        </D.Overlay>
      </D.Portal>
    </D.Root>
  );
}
