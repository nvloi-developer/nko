/* eslint-disable @next/next/no-img-element -- SVG logo, fixed size, no optimisation needed */
import { cn } from '@/shared/lib/cn';

/** NKO logo. `tone="dark"` = light artwork for charcoal backgrounds (header, footer, CMS sidebar). */
export function BrandLogo({ tone = 'auto', className, alt = 'NKO' }: { tone?: 'auto' | 'dark' | 'light'; className?: string; alt?: string }) {
  if (tone === 'dark') return <img src="/brand/logo-nko-dark.svg" alt={alt} className={cn('logo-img', className)} style={{ display: 'block' }} width={120} height={34} />;
  if (tone === 'light') return <img src="/brand/logo-nko.svg" alt={alt} className={cn('logo-img', className)} style={{ display: 'block' }} width={120} height={34} />;
  return (
    <>
      <img src="/brand/logo-nko.svg" alt={alt} className={cn('logo-img l', className)} width={120} height={34} />
      <img src="/brand/logo-nko-dark.svg" alt="" aria-hidden className={cn('logo-img d', className)} width={120} height={34} />
    </>
  );
}
