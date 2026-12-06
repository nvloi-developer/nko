'use client';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { useLeadDialog } from '@/features/leads/application/lead-dialog-provider';
import type { ServicePackage } from '../domain/service-package.types';

/** One card for both tracks. MAJOR_IN_KR has no subtitle and says "Nhận báo giá" (v0.3). */
export function PricingCard({ pkg }: { pkg: ServicePackage }) {
  const t = useTranslations('packages');
  const lead = useLeadDialog();
  const isKr = pkg.track === 'MAJOR_IN_KR';
  return (
    <div className={`card pricing ${pkg.isHighlighted ? 'hl' : ''}`}>
      {(pkg.isHighlighted || pkg.badge) && <span className="tag">{pkg.badge ?? t('popular')}</span>}
      <h3>{pkg.name}</h3>
      {!isKr && pkg.subtitle && <p className="sub">{pkg.subtitle}</p>}
      <ul>{pkg.items.map((i, idx) => <li key={idx}>{i}</li>)}</ul>
      <Button
        variant={pkg.isHighlighted ? 'primary' : 'dark'}
        onClick={() => lead.open({ source: 'SERVICE_PACKAGE', servicePackage: { id: pkg.id, name: pkg.name, track: pkg.track } })}
      >
        {isKr ? t('quote') : t('register')}
      </Button>
      {pkg.footnote && <div className="free">{pkg.footnote}</div>}
    </div>
  );
}

export function PricingGrid({ packages }: { packages: ServicePackage[] }) {
  return <div className="grid g3 pk-grid">{packages.map((p) => <PricingCard key={p.id} pkg={p} />)}</div>;
}
