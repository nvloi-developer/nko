import { describe, expect, it } from 'vitest';
import { sanitizeCompare, toggleCompare, trayHintKey } from './compare-list';

const s = (id: string) => ({ id, slug: `s-${id}`, name: `School ${id}` });

describe('compare-list', () => {
  it('adds, removes and refuses a 4th school', () => {
    let r = toggleCompare([], s('a'));
    expect(r.outcome).toBe('added');
    r = toggleCompare([s('a'), s('b'), s('c')], s('d'));
    expect(r.outcome).toBe('full');
    expect(r.list).toHaveLength(3);
    expect(toggleCompare([s('a'), s('b')], s('a'))).toEqual({ list: [s('b')], outcome: 'removed' });
  });
  it('sanitises stored data', () => {
    expect(sanitizeCompare([s('a'), s('a'), { id: 1 }, s('b'), s('c'), s('d')]).map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(sanitizeCompare('junk')).toEqual([]);
  });
  it('maps tray hints', () => {
    expect([1, 2, 3].map(trayHintKey)).toEqual(['h1', 'h2', 'h3']);
  });
});
