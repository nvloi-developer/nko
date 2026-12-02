import { describe, expect, it } from 'vitest';
import { canAccess } from './admin-session';
import { firstAllowedHref, isNavActive, visibleNav, ADMIN_NAV } from './admin-nav';
import { columnState, normalizeCodes, rowState, toggleCell, toggleColumn, toggleRow } from './permission-matrix';
import { byLocale, missingLocales, toRows } from './translations';

const admin = (permissions: string[]) => ({ isSuperAdmin: false, permissions } as never);

describe('access', () => {
  it('super_admin sees everything, admin only granted screens, nobody else SUPER', () => {
    expect(canAccess({ isSuperAdmin: true, permissions: [] }, 'SUPER')).toBe(true);
    expect(canAccess(admin(['lead:read']), 'lead:read')).toBe(true);
    expect(canAccess(admin(['lead:read']), 'SUPER')).toBe(false);
    expect(canAccess(null, 'lead:read')).toBe(false);
  });
  it('menu hides screens without read and finds the first allowed one', () => {
    const s = admin(['lead:read', 'student:read']);
    expect(visibleNav(s).flatMap((g) => g.items.map((i) => i.key))).toEqual(['leads', 'students']);
    expect(firstAllowedHref(s)).toBe('/admin/leads');
    expect(firstAllowedHref(admin([]))).toBeNull();
  });
  it('highlights nested routes but dashboard only exactly', () => {
    const schools = ADMIN_NAV[1].items[0];
    expect(isNavActive(schools, '/admin/schools/abc')).toBe(true);
    expect(isNavActive(ADMIN_NAV[0].items[0], '/admin/schools')).toBe(false);
  });
});

describe('permission matrix', () => {
  it('write implies read; read off clears the row', () => {
    let s = toggleCell(new Set(), 'lead', 'export', true);
    expect([...s].sort()).toEqual(['lead:export', 'lead:read']);
    s = toggleCell(s, 'lead', 'read', false);
    expect(s.size).toBe(0);
  });
  it('ignores invalid cells and toggles rows/columns', () => {
    expect(toggleCell(new Set(), 'dashboard', 'delete', true).size).toBe(0);
    const row = toggleRow(new Set(), 'school', true);
    expect(rowState(row, 'school')).toBe(true);
    const col = toggleColumn(new Set(), 'export', true);
    expect(columnState(col, 'export')).toBe(true);
    expect(col.has('lead:read')).toBe(true);
  });
  it('normalizes to catalogue order and drops unknown codes', () => {
    expect(normalizeCodes(['student:read', 'foo:bar', 'dashboard:read'])).toEqual(['dashboard:read', 'student:read']);
  });
});

describe('translations', () => {
  it('fills missing locales, drops empty ko/en on save', () => {
    const state = byLocale([{ locale: 'vi', name: 'A' }, { locale: 'en', name: '' }], () => ({ name: '' }));
    expect(state.ko).toEqual({ name: '' });
    expect(missingLocales(state, (t) => !!t.name)).toEqual(['ko', 'en']);
    expect(toRows(state, (t) => !!t.name)).toEqual([{ name: 'A', locale: 'vi' }]);
  });
});
