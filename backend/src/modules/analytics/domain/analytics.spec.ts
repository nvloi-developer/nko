import { deviceTypeFromUserAgent, sanitizePath, shouldRecordEvent, vnDayStart } from './analytics';

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148';

describe('analytics domain', () => {
  it('drops admin paths, bots and missing cookies', () => {
    expect(shouldRecordEvent('/truong-nganh', UA, 'v', 's')).toBe(true);
    expect(shouldRecordEvent('/admin/leads', UA, 'v', 's')).toBe(false);
    expect(shouldRecordEvent('/', 'Googlebot/2.1', 'v', 's')).toBe(false);
    expect(shouldRecordEvent('/', UA, undefined, 's')).toBe(false);
  });
  it('classifies devices and strips query strings', () => {
    expect(deviceTypeFromUserAgent(UA)).toBe('mobile');
    expect(sanitizePath('/truong-nganh?keyword=abc')).toBe('/truong-nganh');
  });
  it('computes Vietnam day start', () => {
    // 2026-12-02 01:00 VN = 2026-12-01 18:00Z → day starts 2026-12-01 17:00Z
    expect(vnDayStart(new Date('2026-12-01T18:00:00Z'), 0).toISOString()).toBe('2026-12-01T17:00:00.000Z');
    expect(vnDayStart(new Date('2026-12-01T18:00:00Z'), 6).toISOString()).toBe('2026-11-25T17:00:00.000Z');
  });
});
