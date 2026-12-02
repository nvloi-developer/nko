import { Inject, Injectable } from '@nestjs/common';
import { Locale } from '../../../../shared/domain/constants/enums';
import {
  FEATURED_SCHOOLS_LIMIT,
  MAX_COMPARE_SCHOOLS,
  MIN_COMPARE_SCHOOLS,
  SIMILAR_SCHOOLS_LIMIT,
} from '../../../../shared/domain/constants/limits';
import { NotFoundError, ValidationError } from '../../../../shared/domain/domain-error';
import { Paginated } from '../../../../shared/application/paginated';
import { buildSchoolSearchCriteria, SchoolSearchInput } from '../../domain/school-search-criteria';
import { SCHOOL_READER, SchoolReader } from '../school.ports';
import { SchoolCard, SchoolCompareColumn, SchoolDetail } from '../school.read-models';

@Injectable()
export class SearchSchoolsUseCase {
  constructor(@Inject(SCHOOL_READER) private readonly reader: SchoolReader) {}
  execute(input: SchoolSearchInput): Promise<Paginated<SchoolCard>> {
    return this.reader.search(buildSchoolSearchCriteria(input));
  }
}

@Injectable()
export class GetFeaturedSchoolsUseCase {
  constructor(@Inject(SCHOOL_READER) private readonly reader: SchoolReader) {}
  execute(locale: Locale, limit = FEATURED_SCHOOLS_LIMIT): Promise<SchoolCard[]> {
    return this.reader.findFeatured(Math.min(Math.max(limit, 1), FEATURED_SCHOOLS_LIMIT * 2), locale);
  }
}

@Injectable()
export class GetSchoolCardsUseCase {
  constructor(@Inject(SCHOOL_READER) private readonly reader: SchoolReader) {}
  execute(ids: string[], locale: Locale): Promise<SchoolCard[]> {
    return ids.length ? this.reader.findCardsByIds(ids, locale) : Promise.resolve([]);
  }
}

@Injectable()
export class GetSchoolDetailUseCase {
  constructor(@Inject(SCHOOL_READER) private readonly reader: SchoolReader) {}
  async execute(slug: string, locale: Locale): Promise<SchoolDetail> {
    const detail = await this.reader.findDetailBySlug(slug, locale);
    if (!detail) throw new NotFoundError('school', slug);
    const similarSchools = await this.reader.findSimilar(detail.id, detail.region.id, detail.topTier, SIMILAR_SCHOOLS_LIMIT, locale);
    return { ...detail, similarSchools };
  }
}

@Injectable()
export class CompareSchoolsUseCase {
  constructor(@Inject(SCHOOL_READER) private readonly reader: SchoolReader) {}
  async execute(slugs: string[], locale: Locale): Promise<SchoolCompareColumn[]> {
    const unique = [...new Set(slugs.map((s) => s.trim()).filter(Boolean))];
    if (unique.length < MIN_COMPARE_SCHOOLS || unique.length > MAX_COMPARE_SCHOOLS) {
      throw new ValidationError(`Compare needs ${MIN_COMPARE_SCHOOLS}–${MAX_COMPARE_SCHOOLS} schools`);
    }
    const columns = await this.reader.findCompareColumns(unique, locale);
    // keep the order the user picked
    return unique.map((s) => columns.find((c) => c.school.slug === s)).filter((c): c is SchoolCompareColumn => !!c);
  }
}
