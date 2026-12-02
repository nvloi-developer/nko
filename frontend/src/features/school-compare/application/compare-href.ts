import { ROUTES } from '@/shared/constants/routes';
import type { CompareItem } from '../domain/compare-list';

/** Shareable compare link: /so-sanh-truong?schools=a,b,c */
export const compareHref = (items: Pick<CompareItem, 'slug'>[]) =>
  items.length ? `${ROUTES.compare}?schools=${items.map((i) => encodeURIComponent(i.slug)).join(',')}` : ROUTES.compare;
