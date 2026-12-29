/** Holiday theme window: 1 December 00:00 to 6 January 23:59:59.999, local time. */
export const HOLIDAY_STORAGE_KEY = 'neftis:holiday:v1';

export type HolidayState = 'on' | 'off';

export function isHolidayWindow(date: Date): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 11) return day >= 1; // December from the 1st
  if (month === 0) return day <= 6; // January through the 6th
  return false;
}

/**
 * Pure decision used by both the pre-paint boot script equivalent and the
 * client component, so SSR/prerender and the browser agree.
 * stored values: 'off' (user turned the theme off), 'on' (explicitly kept on),
 * null/anything else (no choice; follows the calendar window).
 */
export function holidayDecision(now: Date, stored: string | null): HolidayState {
  if (stored === 'off') return 'off';
  if (!isHolidayWindow(now)) return 'off';
  return 'on';
}
