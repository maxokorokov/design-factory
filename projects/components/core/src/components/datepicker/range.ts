import { compareDates, isSameDate } from './date';
import type { DatepickerDate, DatepickerDateRange, DatepickerRangeEndpoint } from './types';

export interface RangeFlags {
  readonly rangeStart: boolean;
  readonly rangeEnd: boolean;
  readonly inRange: boolean;
  readonly inPreview: boolean;
}

export const NO_RANGE_FLAGS: RangeFlags = { rangeStart: false, rangeEnd: false, inRange: false, inPreview: false };

/**
 * Tentative end while choosing it: the candidate (hovered or focused day) when it follows the start.
 * An explicit endpoint takes precedence over the next empty endpoint.
 */
export function getPreviewEnd(
  { start, end }: DatepickerDateRange,
  candidate: DatepickerDate | null,
  endpoint: DatepickerRangeEndpoint | null = null
): DatepickerDate | null {
  const choosingEnd = endpoint === 'end' || (endpoint === null && !end);
  return start && choosingEnd && candidate && compareDates(candidate, start) > 0 ? candidate : null;
}

export function getRangeFlags(
  date: DatepickerDate,
  { start, end }: DatepickerDateRange,
  previewEnd: DatepickerDate | null
): RangeFlags {
  const complete = !!start && !!end && compareDates(start, end) <= 0;
  return {
    rangeStart: isSameDate(date, start),
    rangeEnd: isSameDate(date, end),
    inRange: complete && compareDates(date, start) >= 0 && compareDates(date, end) <= 0,
    inPreview: !!start && !!previewEnd && compareDates(date, start) >= 0 && compareDates(date, previewEnd) <= 0
  };
}

/**
 * Range after activating `date`: the first activation starts a range, the second one completes it.
 * Activating a day before the start, or any day once the range is complete, starts a new range.
 * When an endpoint is edited, the date replaces it if the range stays ordered (or the other endpoint is empty);
 * otherwise a new range starts.
 */
export function selectRangeDate(
  range: DatepickerDateRange,
  date: DatepickerDate,
  endpoint: DatepickerRangeEndpoint | null = null
): DatepickerDateRange {
  const { start, end } = range;
  if (endpoint === 'start') {
    return { start: date, end: end && compareDates(date, end) <= 0 ? end : null };
  }
  if (endpoint === 'end' && !start) {
    return { start: null, end: date };
  }
  const restart = !start || (end && endpoint !== 'end') || compareDates(date, start) < 0;
  return restart ? { start: date, end: null } : { start, end: date };
}
