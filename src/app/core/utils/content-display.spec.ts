import { estimateReadingTimeMinutes, formatPersianDate } from './content-display';

describe('content display helpers', () => {
  it('formats valid dates in the Persian calendar and rejects invalid values', () => {
    expect(formatPersianDate('2026-12-21T10:00:00Z')).toMatch(/[۰-۹]/);
    expect(formatPersianDate('')).toBeNull();
    expect(formatPersianDate('not-a-date')).toBeNull();
  });

  it('estimates at least one minute and scales with word count', () => {
    expect(estimateReadingTimeMinutes('')).toBe(1);
    expect(estimateReadingTimeMinutes('<p>سلام دنیا</p>')).toBe(1);
    expect(estimateReadingTimeMinutes('کلمه '.repeat(450))).toBe(3);
  });
});
