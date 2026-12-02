import { describe, expect, it } from 'vitest';
import { diffRows } from './audit-log';

describe('diffRows', () => {
  it('lists changed fields with ∅ for empty values', () => {
    expect(diffRows({ before: { status: 'NEW' }, after: { status: 'CONTACTED', note: 'x' } })).toEqual([
      { field: 'status', before: 'NEW', after: 'CONTACTED' },
      { field: 'note', before: '∅', after: 'x' },
    ]);
    expect(diffRows(null)).toEqual([]);
    expect(diffRows({ before: null, after: { items: ['a'] } })[0].after).toBe('["a"]');
  });
});
