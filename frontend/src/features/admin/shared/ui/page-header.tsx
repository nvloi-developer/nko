import type { ReactNode } from 'react';

/** Title row of every CMS screen: breadcrumb, H1, actions on the right. */
export function PageHeader({ title, crumb, actions }: { title: ReactNode; crumb: ReactNode; actions?: ReactNode }) {
  return (
    <div className="ph">
      <div><div className="crumb">{crumb}</div><h1>{title}</h1></div>
      {actions && <div className="row wrapf">{actions}</div>}
    </div>
  );
}
