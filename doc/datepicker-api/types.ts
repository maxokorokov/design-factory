/**
 * Datepicker API proposal, not a package entrypoint or an implementation.
 * These value contracts are intended for @design-factory/angular/datepicker in this delivery.
 * They do not require extracting datepicker behavior into core. Keep the values free of Angular,
 * DOM, native Date, or Temporal dependencies so future reuse remains possible.
 * Keep relationships.md and examples/ in sync when changing these contracts.
 */

/**
 * Immutable ISO/Gregorian date fields; month and day are one-based.
 * Proposed initial supported years: 1–9999. No time or time zone.
 * Compare fields, never object identity; read fields explicitly from incoming values.
 * This is structurally compatible with ISO Temporal.PlainDate fields, not its full API.
 * Non-ISO calendars require explicit conversion outside the picker.
 */
export interface DfDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface DfYearMonth {
  readonly year: number;
  readonly month: number;
}

/** Inclusive endpoints. Empty is { start: null, end: null }; partial values are representable. */
export interface DfDateRange {
  readonly start: DfDate | null;
  readonly end: DfDate | null;
}

export type DfDateRangeEndpoint = 'start' | 'end';
export type DfDatepickerSize = 'sm' | 'md' | 'lg';
export type DfDatepickerWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** Navigation view only. Every view ultimately leads to selecting a day in this delivery. */
export type DfDatepickerView = 'days' | 'months' | 'years';

/** Date eligibility; inclusive bounds. Omitted properties do not constrain selection. */
export interface DfDateConstraints {
  readonly minDate?: DfDate;
  readonly maxDate?: DfDate;
  /** Rendered month for cell checks; omitted for value-only validation. Signal reads must be tracked by the caller. */
  readonly isDateDisabled?: (date: DfDate, current?: DfYearMonth) => boolean;
}

/**
 * Context for customizing day presentation within the library-owned interaction/focus element.
 * Wrappers derive range endpoints, interior shading and preview from their own state in this template.
 */
export interface DfDatepickerDayContext {
  readonly $implicit: DfDate;
  readonly date: DfDate;
  readonly month: DfYearMonth;
  readonly outsideMonth: boolean;
  readonly disabled: boolean;
  readonly focused: boolean;
  readonly today: boolean;
  readonly selected: boolean;
}

/** Month navigation cell, independent of selection. Does not extend the day context. */
export interface DfDatepickerMonthContext {
  readonly $implicit: DfYearMonth;
  readonly month: DfYearMonth;
  /** Application-localized visible month label. */
  readonly label: string;
  readonly currentMonth: boolean;
  /** Overall disabled state, or no eligible day within this month and the inclusive bounds. */
  readonly disabled: boolean;
  readonly focused: boolean;
}

/** Year navigation cell, independent of selection. Does not extend the day context. */
export interface DfDatepickerYearContext {
  readonly $implicit: number;
  readonly year: number;
  /** Application-localized visible year label. */
  readonly label: string;
  readonly currentYear: boolean;
  /** Overall disabled state, or no eligible day within this year and the inclusive bounds. */
  readonly disabled: boolean;
  readonly focused: boolean;
}

/**
 * Proposed range-wrapper extension, computed by the wrapper for each rendered day.
 * Template consumers never need to calculate these flags themselves. The base calendar keeps its base context.
 * A typed ng-template directive/context guard is needed for Angular to check consumers' let-bindings.
 */
export interface DfDatepickerRangeDayContext extends DfDatepickerDayContext {
  readonly rangeStart: boolean;
  readonly rangeEnd: boolean;
  /** Inside a complete, ordered range, including endpoints. False for incomplete/invalid ranges. */
  readonly inRange: boolean;
  /** Inside the tentative interval while choosing an endpoint; never changes the committed value. */
  readonly inPreview: boolean;
}

/**
 * Built-in text presets; default iso (strict YYYY-MM-DD). day-first (DD/MM/YYYY) and month-first (MM/DD/YYYY) also
 * parse '.' and '-' separators and unpadded day/month. An iata preset is deferred.
 */
export type DfDateTextFormat = 'iso' | 'day-first' | 'month-first';

/**
 * Converts text only; does not change the model type or calendar system. No implicit Date.parse fallback.
 * parse returns null for empty or unparseable text; the control keeps the raw text to report non-empty failures.
 * Applications may supply localized or domain-specific parsing and formatting.
 */
export interface DfDateTextAdapter {
  parse(text: string): DfDate | null;
  format(value: DfDate | null): string;
}
