import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

/** Empty state always offers a next action (nko-ui-design-system §4b). */
export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card empty">
      <div className="ic">{icon}</div>
      <h3 style={{ color: 'var(--heading)' }}>{title}</h3>
      {description && <p className="muted">{description}</p>}
      {action && <div className="mt16">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return <EmptyState icon={<AlertCircle className="i" style={{ color: 'var(--danger)' }} />} title={title} description={description} action={action} />;
}

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={['skel', className].filter(Boolean).join(' ')} style={style} aria-hidden />;
}
