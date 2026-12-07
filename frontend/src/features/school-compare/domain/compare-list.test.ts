import { describe, expect, it } from 'vitest';
import { applyRefreshedNames, sanitizeCompare, toggleCompare, trayHintKey } from './compare-list';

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
  it('keeps schools added while a name refresh was in flight', () => {
    const cur = [{ id: 'a', slug: 'a', name: 'A' }, { id: 'b', slug: 'b', name: 'B' }, { id: 'x', slug: 'x', name: 'X' }];
    const out = applyRefreshedNames(cur, new Set(['a', 'gone']), [{ id: 'a', name: 'A2' }]);
    expect(out.map((i) => [i.id, i.name])).toEqual([['a', 'A2'], ['b', 'B'], ['x', 'X']]);
    expect(applyRefreshedNames([{ id: 'gone', slug: 'g', name: 'G' }], new Set(['gone']), [])).toEqual([]);
  });
});
