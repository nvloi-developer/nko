import { pickTranslation, assertHasDefaultTranslation } from './translation';

describe('pickTranslation', () => {
  const rows = [
    { locale: 'vi', name: 'Đại học' },
    { locale: 'en', name: 'University' },
  ];
  it('returns the requested locale', () => expect(pickTranslation(rows, 'en')?.name).toBe('University'));
  it('falls back to vi when missing', () => expect(pickTranslation(rows, 'ko')?.name).toBe('Đại học'));
  it('requires a non-empty vi translation', () => {
    expect(assertHasDefaultTranslation(rows, 'name')).toBe(true);
    expect(assertHasDefaultTranslation([{ locale: 'en', name: 'x' }], 'name')).toBe(false);
    expect(assertHasDefaultTranslation([{ locale: 'vi', name: ' ' }], 'name')).toBe(false);
  });
});
