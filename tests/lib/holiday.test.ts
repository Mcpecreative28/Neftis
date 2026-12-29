import { describe, expect, it } from 'vitest';
import { holidayDecision, isHolidayWindow } from '@/lib/holiday';

describe('isHolidayWindow', () => {
  it('is active from 1 December through 6 January', () => {
    expect(isHolidayWindow(new Date(2026, 11, 1, 0, 0, 0))).toBe(true);
    expect(isHolidayWindow(new Date(2026, 11, 25, 12, 0, 0))).toBe(true);
    expect(isHolidayWindow(new Date(2027, 0, 6, 23, 0, 0))).toBe(true);
  });

  it('is inactive before 1 December and after 6 January', () => {
    expect(isHolidayWindow(new Date(2026, 10, 30, 23, 0, 0))).toBe(false);
    expect(isHolidayWindow(new Date(2027, 0, 7, 0, 0, 0))).toBe(false);
    expect(isHolidayWindow(new Date(2026, 6, 4, 12, 0, 0))).toBe(false);
  });
});

describe('holidayDecision', () => {
  it('follows the calendar window when the user made no choice', () => {
    expect(holidayDecision(new Date(2026, 11, 20), null)).toBe('on');
    expect(holidayDecision(new Date(2026, 6, 20), null)).toBe('off');
  });

  it('lets the user turn the theme off permanently', () => {
    expect(holidayDecision(new Date(2026, 11, 20), 'off')).toBe('off');
  });
});
