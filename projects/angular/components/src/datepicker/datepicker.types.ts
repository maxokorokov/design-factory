import type {
  DatepickerDate,
  DatepickerRangeEndpoint,
  DatepickerTextAdapter,
  DatepickerTextFormat,
  DatepickerDateConstraints,
  DatepickerDateRange,
  DatepickerView,
  DatepickerWeekday,
  DatepickerYearMonth
} from '@design-factory/core/components/datepicker';

/**
 * Immutable ISO/Gregorian date fields; month and day are one-based. Supported years: 1–9999. No time or time zone.
 * Compare fields, never object identity. Structurally compatible with the ISO fields of `Temporal.PlainDate`.
 */
export type DfDate = DatepickerDate;

export type DfYearMonth = DatepickerYearMonth;

/** Inclusive endpoints. Empty is `{ start: null, end: null }`; partial values are representable. */
export type DfDateRange = DatepickerDateRange;

/** Endpoint of a date range edited by `df-date-range-input`. */
export type DfDateRangeEndpoint = DatepickerRangeEndpoint;

/**
 * Built-in text formats of the date inputs: `iso` (`YYYY-MM-DD`), `day-first` (`DD/MM/YYYY`) and `month-first`
 * (`MM/DD/YYYY`). Day and month may omit their leading zero, and `.` or `-` may replace `/` when typing.
 */
export type DfDateTextFormat = DatepickerTextFormat;

/** Converts between the text of a date input and its date. `parse` returns `null` for text that is not a valid date. */
export type DfDateTextAdapter = DatepickerTextAdapter;

export type DfDatepickerSize = 'sm' | 'md' | 'lg';

/** ISO weekday, Monday = 1 … Sunday = 7. */
export type DfDatepickerWeekday = DatepickerWeekday;

export type DfDatepickerView = DatepickerView;

/**
 * Date eligibility; inclusive bounds. Omitted properties do not constrain selection.
 * `isDateDisabled` receives the rendered month as `current` for cell checks; it is omitted for value-only validation.
 */
export type DfDateConstraints = DatepickerDateConstraints;

/** Day cell content context. The calendar owns the cell's interaction, focus, ARIA and state visuals. */
export interface DfDatepickerDayContext {
  readonly $implicit: DfDate;
  readonly date: DfDate;
  /** Rendered grid month; differs from `date` for outside days. */
  readonly month: DfYearMonth;
  readonly outsideMonth: boolean;
  readonly disabled: boolean;
  readonly focused: boolean;
  readonly today: boolean;
  readonly selected: boolean;
}

/** Day context enriched by the range selection: flags are computed by the calendar, never by the template. */
export interface DfDatepickerRangeDayContext extends DfDatepickerDayContext {
  readonly rangeStart: boolean;
  readonly rangeEnd: boolean;
  /** Inside a complete, ordered range, including endpoints. */
  readonly inRange: boolean;
  /** Inside the tentative interval while choosing the end; never changes the committed value. */
  readonly inPreview: boolean;
}

/** Month navigation cell context, independent of selection. */
export interface DfDatepickerMonthContext {
  readonly $implicit: DfYearMonth;
  readonly month: DfYearMonth;
  /** Localized visible month label. */
  readonly label: string;
  readonly currentMonth: boolean;
  /** Overall disabled state, or no eligible day within this month. */
  readonly disabled: boolean;
  readonly focused: boolean;
}

/** Year navigation cell context, independent of selection. */
export interface DfDatepickerYearContext {
  readonly $implicit: number;
  readonly year: number;
  /** Localized visible year label. */
  readonly label: string;
  readonly currentYear: boolean;
  /** Overall disabled state, or no eligible day within this year. */
  readonly disabled: boolean;
  readonly focused: boolean;
}
