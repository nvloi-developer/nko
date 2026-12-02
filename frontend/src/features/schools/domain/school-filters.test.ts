import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, clearFilters, countActiveFilters, isDefaultState, parseFilters, toSearchParams, toggleValue } from './school-filters';

const R = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

describe('school-filters', () => {
  it('parses URL params and drops invalid values', () => {
    const f = parseFilters(new URLSearchParams(`keyword=yon&regionIds=${R},bad&topTiers=TOP1,TOP9&topikLevels=0,3,9&sort=NOPE&page=-2`));
    expect(f.keyword).toBe('yon');
    expect(f.regionIds).toEqual([R]);
    expect(f.topTiers).toEqual(['TOP1']);
    expect(f.topikLevels).toEqual([0, 3]);
    expect(f.sort).toBe('RELEVANCE');
    expect(f.page).toBe(1);
  });

  it('round-trips through the URL without default values', () => {
    const f = { ...EMPTY_FILTERS, keyword: ' seoul ', levels: ['BACHELOR' as const], page: 2 };
    expect(toSearchParams(f).toString()).toBe('keyword=seoul&levels=BACHELOR&page=2');
    expect(parseFilters(toSearchParams(f))).toEqual({ ...f, keyword: 'seoul' });
  });

  it('accepts a Next searchParams record', () => {
    expect(parseFilters({ tuitionRanges: ['UNDER_5M', 'OVER_9M'] }).tuitionRanges).toEqual(['UNDER_5M', 'OVER_9M']);
  });

  it('counts filters and detects the featured (default) state', () => {
    expect(isDefaultState(EMPTY_FILTERS)).toBe(true);
    const f = toggleValue(toggleValue(EMPTY_FILTERS, 'topTiers', 'TOP2'), 'topikLevels', 0);
    expect(countActiveFilters(f)).toBe(2);
    expect(isDefaultState(f)).toBe(false);
    expect(isDefaultState({ ...EMPTY_FILTERS, keyword: 'a' })).toBe(false);
  });

  it('toggling resets the page and clearing keeps the sort', () => {
    const f = toggleValue({ ...EMPTY_FILTERS, page: 3, sort: 'TUITION_ASC' }, 'programTypes', 'MAJOR');
    expect(f.page).toBe(1);
    expect(toggleValue(f, 'programTypes', 'MAJOR').programTypes).toEqual([]);
    expect(clearFilters(f)).toEqual({ ...EMPTY_FILTERS, sort: 'TUITION_ASC' });
  });
});
