import { describe, expect, it } from 'vitest';
import { currentStage, daysUntil, parseStage, vndMillions } from './post-display';
import { blockSchoolIds, postSlugFromHref, tocOf } from './post-toc';

describe('post display helpers', () => {
  it('stage parsing and the stage an article is read from', () => {
    expect(parseStage('3')).toBe(3);
    expect(parseStage('9')).toBeNull();
    expect(parseStage(undefined)).toBeNull();
    expect(currentStage([2, 4], 4)).toBe(4);
    expect(currentStage([2, 4], 5)).toBe(2);
    expect(currentStage([], 3)).toBeNull();
  });
  it('deadline countdown and VND hint', () => {
    expect(daysUntil('2027-01-01', new Date(2026, 11, 30))).toBe(2);
    expect(daysUntil('2026-01-01', new Date(2026, 11, 30))).toBe(0);
    expect(daysUntil('')).toBeNull();
    expect(vndMillions(1_000_000)).toBe(18.2);
  });
  it('TOC from H2, school blocks, internal post links', () => {
    const doc = { type: 'doc', content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Một' }] },
      { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'bỏ qua' }] },
      { type: 'nkoSchools', attrs: { schoolIds: ['a', 'b'] } },
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Hai' }] },
    ] };
    expect(tocOf(doc)).toEqual([{ id: 'h-1', text: 'Một' }, { id: 'h-2', text: 'Hai' }]);
    expect(blockSchoolIds(doc)).toEqual(['a', 'b']);
    expect(postSlugFromHref('/cam-nang/visa-d4')).toBe('visa-d4');
    expect(postSlugFromHref('/en/cam-nang/visa-d4?tu=2')).toBe('visa-d4');
    expect(postSlugFromHref('https://x.com/cam-nang/a')).toBeNull();
  });
});
