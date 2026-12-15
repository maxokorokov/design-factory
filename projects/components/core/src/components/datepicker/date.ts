import type { DatepickerDate, DatepickerWeekday, DatepickerYearMonth } from './types';

export const MIN_YEAR = 1;
export const MAX_YEAR = 9999;

const MS_PER_DAY = 86_400_000;

export function createDate(year: number, month: number, day: number): DatepickerDate {
  return { year, month, day };
}

/** UTC midnight of a calendar date; `setUTCFullYear` keeps years below 100 intact. */
export function toUtcDate({ year, month, day }: DatepickerDate): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

export function daysInMonth(year: number, month: number): number {
  return toUtcDate({ year, month: month + 1, day: 0 }).getUTCDate();
}

export function isValidDate(value: DatepickerDate | null | undefined): value is DatepickerDate {
  if (!value) {
    return false;
  }
  const { year, month, day } = value;
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= MIN_YEAR &&
    year <= MAX_YEAR &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

export function compareYearMonth(a: DatepickerYearMonth, b: DatepickerYearMonth): number {
  return a.year - b.year || a.month - b.month;
}

export function compareDates(a: DatepickerDate, b: DatepickerDate): number {
  return compareYearMonth(a, b) || a.day - b.day;
}

export function isSameDate(a: DatepickerDate | null | undefined, b: DatepickerDate | null | undefined): boolean {
  return a && b ? compareDates(a, b) === 0 : a === b;
}

/** Results outside the supported domain are returned as-is; check them with `isValidDate`. */
export function addDays(date: DatepickerDate, days: number): DatepickerDate {
  const result = toUtcDate({ year: date.year, month: date.month, day: date.day + days });
  return createDate(result.getUTCFullYear(), result.getUTCMonth() + 1, result.getUTCDate());
}

/** Clamps day overflow to the end of the target month (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(date: DatepickerDate, months: number): DatepickerDate {
  const index = date.year * 12 + date.month - 1 + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  return createDate(year, month, Math.min(date.day, daysInMonth(year, month)));
}

export function addYears(date: DatepickerDate, years: number): DatepickerDate {
  return addMonths(date, years * 12);
}

export function getWeekday(date: DatepickerDate): DatepickerWeekday {
  return (((toUtcDate(date).getUTCDay() + 6) % 7) + 1) as DatepickerWeekday;
}

/** ISO 8601 week number: the week containing the year's first Thursday is week 1. */
export function getIsoWeekNumber(date: DatepickerDate): number {
  const thursday = addDays(date, 4 - getWeekday(date));
  const dayOfYear = Math.round(
    (toUtcDate(thursday).getTime() - toUtcDate(createDate(thursday.year, 1, 1)).getTime()) / MS_PER_DAY
  );
  return Math.floor(dayOfYear / 7) + 1;
}

export function clampDate(date: DatepickerDate, minDate?: DatepickerDate, maxDate?: DatepickerDate): DatepickerDate {
  if (minDate && compareDates(date, minDate) < 0) {
    return minDate;
  }
  if (maxDate && compareDates(date, maxDate) > 0) {
    return maxDate;
  }
  return date;
}

/** Today's date in the local time zone. */
export function getToday(): DatepickerDate {
  const now = new Date();
  return createDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
