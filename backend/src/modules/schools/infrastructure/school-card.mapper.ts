import { Prisma } from '@prisma/client';
import { Locale, StudyLevel } from '../../../shared/domain/constants/enums';
import { pickTranslation } from '../../../shared/domain/translation';
import { SchoolCard } from '../application/school.read-models';

const LEVEL_ORDER: StudyLevel[] = ['LANGUAGE', 'COLLEGE', 'BACHELOR', 'MASTER', 'DOCTOR'];

/** Prisma `include` that loads exactly what a card needs (current locale + vi fallback). */
export const cardInclude = (locale: Locale) =>
  ({
    translations: { where: { locale: { in: [locale, 'vi'] } } },
    region: { include: { translations: { where: { locale: { in: [locale, 'vi'] } } } } },
    programs: { where: { isActive: true }, select: { level: true, annualTuitionKrw: true, topikMin: true } },
  }) satisfies Prisma.SchoolInclude;

export type CardRow = Prisma.SchoolGetPayload<{ include: ReturnType<typeof cardInclude> }>;

const minOf = (values: number[]): number | null => (values.length ? Math.min(...values) : null);

export function toSchoolCard(row: CardRow, locale: Locale): SchoolCard {
  const t = pickTranslation(row.translations, locale);
  const rt = pickTranslation(row.region.translations, locale);
  const levels = [...new Set(row.programs.map((p) => p.level as StudyLevel))].sort(
    (a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b),
  );
  return {
    id: row.id,
    slug: row.slug,
    name: t?.name ?? row.koreanName,
    koreanName: row.koreanName,
    region: { id: row.region.id, code: row.region.code, name: rt?.name ?? row.region.code },
    city: row.city,
    topTier: row.topTier,
    ownership: row.ownership,
    logoUrl: row.logoUrl,
    coverUrl: row.coverUrl,
    isFeatured: row.isFeatured,
    minTuitionKrw: minOf(row.programs.map((p) => p.annualTuitionKrw)),
    minTopik: minOf(row.programs.map((p) => p.topikMin)),
    levels,
    highlights: (t?.highlights ?? []).slice(0, 3),
    shortDescription: t?.shortDescription ?? null,
  };
}

export { LEVEL_ORDER };
