/**
 * Immutable ISO/Gregorian date fields; month and day are one-based. Supported years: 1–9999. No time or time zone.
 * Compare fields, never object identity. Structurally compatible with the ISO fields of `Temporal.PlainDate`.
 */
export interface DatepickerDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface DatepickerYearMonth {
  readonly year: number;
  readonly month: number;
}

/** Inclusive endpoints. Empty is `{ start: null, end: null }`; partial values are representable. */
export interface DatepickerDateRange {
  readonly start: DatepickerDate | null;
  readonly end: DatepickerDate | null;
}

/** Range endpoint being edited by a range input. */
export type DatepickerRangeEndpoint = 'start' | 'end';

/** ISO weekday, Monday = 1 … Sunday = 7. */
export type DatepickerWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type DatepickerView = 'days' | 'months' | 'years';

/** `none`: selection is owned outside the calendar and passed as `selectedDates`. */
export type DatepickerSelectionMode = 'none' | 'single' | 'range';

/** A date (or `null`) in `single` mode, a range in `range` mode. */
export type DatepickerValue = DatepickerDate | DatepickerDateRange | null;

/**
 * Returns `true` for dates that cannot be selected. `current` is the rendered grid month, which differs from `date` for
 * outside days; it is omitted when a value is checked without a grid.
 * The function must be pure: pass a new function to update the disabled dates.
 */
export type DatepickerDateDisabled = (date: DatepickerDate, current?: DatepickerYearMonth) => boolean;

/** Date eligibility; inclusive bounds. Omitted properties do not constrain selection. */
export interface DatepickerDateConstraints {
  readonly minDate?: DatepickerDate;
  readonly maxDate?: DatepickerDate;
  readonly isDateDisabled?: DatepickerDateDisabled;
}

export interface DatepickerDayCell {
  readonly date: DatepickerDate;
  /** Full accessible label, e.g. `'Saturday, March 14, 2026'`. */
  readonly label: string;
  /** The day belongs to an adjacent month. */
  readonly outside: boolean;
  readonly today: boolean;
  /** Out of the bounds, rejected by `isDateDisabled`, or the calendar is disabled. */
  readonly disabled: boolean;
  readonly selected: boolean;
  /** Roving tabindex target: the only focusable cell of the view. */
  readonly tabbable: boolean;
  /** The following flags are only set in `range` selection mode. */
  readonly rangeStart: boolean;
  readonly rangeEnd: boolean;
  /** Inside a complete, ordered range, including endpoints. */
  readonly inRange: boolean;
  /** Inside the tentative interval while choosing the end. */
  readonly inPreview: boolean;
  /** Tentative end cell of an active range preview. */
  readonly previewEnd: boolean;
}

export interface DatepickerWeek {
  /** ISO week number of the row's Thursday. */
  readonly number: number;
  /** Seven positions; `null` is an empty position (hidden outside day or outside the supported domain). */
  readonly days: readonly (DatepickerDayCell | null)[];
}

export interface DatepickerMonth extends DatepickerYearMonth {
  /** Localized month and year, e.g. `'March 2026'`. */
  readonly label: string;
  readonly weeks: readonly DatepickerWeek[];
}

export interface DatepickerWeekdayLabel {
  readonly day: DatepickerWeekday;
  /** Visible column header, e.g. `'M'`. */
  readonly narrow: string;
  /** Accessible column header, e.g. `'Monday'`. */
  readonly long: string;
}

export interface DatepickerMonthCell extends DatepickerYearMonth {
  /** Visible label, e.g. `'Mar'`. */
  readonly label: string;
  /** Accessible label, e.g. `'March 2026'`. */
  readonly ariaLabel: string;
  /** No eligible day within this month, or the calendar is disabled. */
  readonly disabled: boolean;
  /** Contains today. */
  readonly current: boolean;
  readonly tabbable: boolean;
}

export interface DatepickerYearCell {
  readonly year: number;
  readonly label: string;
  /** No eligible day within this year, or the calendar is disabled. */
  readonly disabled: boolean;
  /** Contains today. */
  readonly current: boolean;
  readonly tabbable: boolean;
}
