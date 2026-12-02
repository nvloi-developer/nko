import { describe, expect, it } from 'vitest';
import { interestLabel, leadSteps, visaLabel } from './lead-admin';

describe('lead admin helpers', () => {
  it('stepper ends with CLOSED when closed', () => {
    expect(leadSteps('CONTACTED')).toEqual({ steps: ['NEW', 'CONTACTED', 'CONVERTED'], current: 1 });
    expect(leadSteps('CLOSED')).toEqual({ steps: ['NEW', 'CONTACTED', 'CLOSED'], current: 2 });
  });
  it('labels', () => {
    expect(interestLabel({ schoolName: 'Yonsei', packageName: null })).toBe('Yonsei');
    expect(interestLabel(null)).toBeNull();
    expect(visaLabel('D4')).toBe('D-4');
  });
});
