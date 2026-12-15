import {
  addDays,
  addMonths,
  compareDates,
  compareYearMonth,
  createDate,
  daysInMonth,
  getIsoWeekNumber,
  getWeekday,
  isValidDate,
  MAX_YEAR,
  MIN_YEAR
} from './date';
import type {
  DatepickerDate,
  DatepickerDateConstraints,
  DatepickerView,
  DatepickerWeekday,
  DatepickerYearMonth
} from './types';

export const YEARS_PER_PAGE = 12;

export const DOMAIN_START: DatepickerDate = createDate(MIN_YEAR, 1, 1);
export const DOMAIN_END: DatepickerDate = createDate(MAX_YEAR, 12, 31);

/** Eligibility of a rendered occurrence; `current` is the grid's month. */
export type DateEligibility = (date: DatepickerDate, current?: DatepickerYearMonth) => boolean;

export interface GridDay {
  readonly date: DatepickerDate;
  readonly outside: boolean;
  readonly disabled: boolean;
}

export interface GridWeek {
  /** ISO week number of the row's Thursday. */
  readonly number: number;
  /** Seven positions; `null` is an empty position (hidden outside day or outside the supported domain). */
  readonly days: readonly (GridDay | null)[];
}

export interface GridMonth {
  readonly month: DatepickerYearMonth;
  readonly weeks: readonly GridWeek[];
}

export interface MonthLayout {
  readonly firstDayOfWeek: DatepickerWeekday;
  readonly showPreviousDays: boolean;
  readonly showNextDays: boolean;
}

/** Bounds are checked first; the predicate is only called for dates inside them. */
export function isDateEligible(
  date: DatepickerDate,
  { minDate, maxDate, isDateDisabled }: DatepickerDateConstraints,
  current?: DatepickerYearMonth
): boolean {
  return (
    isValidDate(date) &&
    (!minDate || compareDates(date, minDate) >= 0) &&
    (!maxDate || compareDates(date, maxDate) <= 0) &&
    !isDateDisabled?.(date, current)
  );
}

/** First position of the month grid: the last `firstDayOfWeek` on or before the 1st. */
export function getFirstViewDate(month: DatepickerYearMonth, firstDayOfWeek: DatepickerWeekday): DatepickerDate {
  const first = createDate(month.year, month.month, 1);
  return addDays(first, -((getWeekday(first) - firstDayOfWeek + 7) % 7));
}

export function buildMonth(month: DatepickerYearMonth, layout: MonthLayout, isEligible: DateEligibility): GridMonth {
  const start = getFirstViewDate(month, layout.firstDayOfWeek);
  const thursdayIndex = (4 - layout.firstDayOfWeek + 7) % 7;

  const weeks: GridWeek[] = [];
  for (let row = 0; row < 6; row++) {
    const days: (GridDay | null)[] = [];
    for (let column = 0; column < 7; column++) {
      const date = addDays(start, row * 7 + column);
      const offset = compareYearMonth(date, month);
      const hidden = (offset < 0 && !layout.showPreviousDays) || (offset > 0 && !layout.showNextDays);
      days.push(
        !isValidDate(date) || hidden ? null : { date, outside: offset !== 0, disabled: !isEligible(date, month) }
      );
    }
    weeks.push({ number: getIsoWeekNumber(addDays(start, row * 7 + thursdayIndex)), days });
  }
  return { month, weeks };
}

/**
 * Whether any date of the inclusive period, clipped to the bounds and the supported domain, is eligible.
 * Without `isEligible`, only the bounds are checked.
 */
export function hasEligibleDate(
  start: DatepickerDate,
  end: DatepickerDate,
  { minDate, maxDate }: DatepickerDateConstraints,
  isEligible?: DateEligibility
): boolean {
  let date = start;
  for (const bound of [minDate, DOMAIN_START]) {
    if (bound && compareDates(bound, date) > 0) {
      date = bound;
    }
  }
  let last = end;
  for (const bound of [maxDate, DOMAIN_END]) {
    if (bound && compareDates(bound, last) < 0) {
      last = bound;
    }
  }
  if (!isEligible) {
    return compareDates(date, last) <= 0;
  }
  for (; compareDates(date, last) <= 0; date = addDays(date, 1)) {
    if (isEligible(date, { year: date.year, month: date.month })) {
      return true;
    }
  }
  return false;
}

/** A month is available when it contains at least one eligible date, each tested with its own month. */
export function isMonthEligible(
  month: DatepickerYearMonth,
  constraints: DatepickerDateConstraints,
  isEligible: DateEligibility
): boolean {
  const end = createDate(month.year, month.month, daysInMonth(month.year, month.month));
  return hasEligibleDate(createDate(month.year, month.month, 1), end, constraints, isEligible);
}

export function isYearEligible(
  year: number,
  constraints: DatepickerDateConstraints,
  isEligible: DateEligibility
): boolean {
  for (let month = 1; month <= 12; month++) {
    if (isMonthEligible({ year, month }, constraints, isEligible)) {
      return true;
    }
  }
  return false;
}

/** Year pages are aligned to multiples of 12 (2016–2027, 2028–2039, …). */
export function getYearPageStart(year: number): number {
  return Math.floor(year / YEARS_PER_PAGE) * YEARS_PER_PAGE;
}

/** The 12 positions of the year page; `null` for years outside the supported domain. */
export function getYearPage(year: number): (number | null)[] {
  const start = getYearPageStart(year);
  return Array.from({ length: YEARS_PER_PAGE }, (_, i) => start + i).map((y) =>
    y >= MIN_YEAR && y <= MAX_YEAR ? y : null
  );
}

/** First and last date of the period revealed by navigating once in `direction`. */
export function getAdjacentPeriod(
  anchor: DatepickerDate,
  view: DatepickerView,
  displayMonths: number,
  direction: 1 | -1
): [DatepickerDate, DatepickerDate] {
  if (view === 'days') {
    const month = addMonths(createDate(anchor.year, anchor.month, 1), direction > 0 ? displayMonths : -1);
    return [month, createDate(month.year, month.month, daysInMonth(month.year, month.month))];
  }
  const year = view === 'months' ? anchor.year + direction : getYearPageStart(anchor.year) + direction * YEARS_PER_PAGE;
  const lastYear = view === 'months' ? year : year + YEARS_PER_PAGE - 1;
  return [createDate(year, 1, 1), createDate(lastYear, 12, 31)];
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}
