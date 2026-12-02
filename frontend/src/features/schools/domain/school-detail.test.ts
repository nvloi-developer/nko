import { describe, expect, it } from 'vitest';
import { defaultProgramLevel, lines, paragraphs, programLevels, visibleTabs } from './school-detail';
import type { SchoolDetail } from './school.types';

const base = {
  programs: [], scholarships: [], media: [], similarSchools: [], admissionRequirements: null, dormitoryInfo: null, hasDormitory: false, address: null, googleMapsUrl: null,
} as unknown as SchoolDetail;

describe('school-detail', () => {
  it('hides empty tabs but always keeps overview', () => {
    expect(visibleTabs(base)).toEqual(['overview']);
    expect(visibleTabs({ ...base, hasDormitory: true, address: 'Seoul', admissionRequirements: ' x ' })).toEqual(['overview', 'admission', 'dorm', 'location']);
  });
  it('orders program levels and prefers a degree level', () => {
    const p = (level: string) => ({ level }) as never;
    const lv = programLevels([p('MASTER'), p('LANGUAGE'), p('BACHELOR')]);
    expect(lv).toEqual(['LANGUAGE', 'BACHELOR', 'MASTER']);
    expect(defaultProgramLevel(lv)).toBe('BACHELOR');
    expect(defaultProgramLevel(['LANGUAGE'])).toBe('LANGUAGE');
  });
  it('splits CMS text', () => {
    expect(paragraphs('a\n\n b \n\n')).toEqual(['a', 'b']);
    expect(lines('- one\n• two\n\nthree')).toEqual(['one', 'two', 'three']);
  });
});
