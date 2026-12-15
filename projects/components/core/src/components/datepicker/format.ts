import { toUtcDate } from './date';
import type { DatepickerDate, DatepickerWeekday, DatepickerYearMonth } from './types';

/** Locale-aware labels of the calendar, computed in UTC so the time zone never shifts a date. */
export function createDatepickerFormat(locale: string) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options });
  const narrowWeekday = format({ weekday: 'narrow' });
  const longWeekday = format({ weekday: 'long' });
  const longMonth = format({ month: 'long' });
  const shortMonth = format({ month: 'short' });
  const monthYear = format({ month: 'long', year: 'numeric' });
  const fullDate = format({ dateStyle: 'full' });
  // 2024-01-01 is a Monday, ISO weekday 1.
  const weekdayDate = (weekday: DatepickerWeekday) => toUtcDate({ year: 2024, month: 1, day: weekday });

  return {
    narrowWeekday: (weekday: DatepickerWeekday): string => narrowWeekday.format(weekdayDate(weekday)),
    longWeekday: (weekday: DatepickerWeekday): string => longWeekday.format(weekdayDate(weekday)),
    month: ({ year, month }: DatepickerYearMonth): string => longMonth.format(toUtcDate({ year, month, day: 1 })),
    shortMonth: ({ year, month }: DatepickerYearMonth): string => shortMonth.format(toUtcDate({ year, month, day: 1 })),
    monthYear: ({ year, month }: DatepickerYearMonth): string => monthYear.format(toUtcDate({ year, month, day: 1 })),
    fullDate: (date: DatepickerDate): string => fullDate.format(toUtcDate(date))
  };
}
