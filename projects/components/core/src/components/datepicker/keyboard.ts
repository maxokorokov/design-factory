import { addDays, addMonths, getWeekday } from './date';
import { getYearPageStart, YEARS_PER_PAGE } from './grid';
import type { DatepickerDate, DatepickerView, DatepickerWeekday } from './types';

export interface KeyboardContext {
  readonly view: DatepickerView;
  readonly firstDayOfWeek: DatepickerWeekday;
  /** Mirrors horizontal arrows. */
  readonly rtl: boolean;
  /** Target of Shift+Home; the key does nothing without it. */
  readonly minDate?: DatepickerDate | null;
  /** Target of Shift+End; the key does nothing without it. */
  readonly maxDate?: DatepickerDate | null;
}

/**
 * Focus target of a navigation key, unclamped, or `null` when the key does not navigate.
 * Months and years views move through their 3-column rows; months and years are both measured in months.
 * Shift+Home and Shift+End go to the bounds.
 */
export function getKeyTarget(
  key: string,
  shiftKey: boolean,
  current: DatepickerDate,
  { view, firstDayOfWeek, rtl, minDate, maxDate }: KeyboardContext
): DatepickerDate | null {
  const forward = rtl ? -1 : 1;
  const unit = view === 'years' ? 12 : 1;
  const step = (amount: number) => (view === 'days' ? addDays(current, amount) : addMonths(current, amount * unit));
  const rowStart = () => {
    if (view === 'days') {
      return addDays(current, -((getWeekday(current) - firstDayOfWeek + 7) % 7));
    }
    const index = view === 'months' ? current.month - 1 : current.year - getYearPageStart(current.year);
    return addMonths(current, -(index % 3) * unit);
  };
  switch (key) {
    case 'ArrowLeft':
      return step(-forward);
    case 'ArrowRight':
      return step(forward);
    case 'ArrowUp':
      return step(view === 'days' ? -7 : -3);
    case 'ArrowDown':
      return step(view === 'days' ? 7 : 3);
    case 'Home':
      return shiftKey ? (minDate ?? null) : rowStart();
    case 'End':
      if (shiftKey) {
        return maxDate ?? null;
      }
      return view === 'days' ? addDays(rowStart(), 6) : addMonths(rowStart(), 2 * unit);
    case 'PageUp':
    case 'PageDown': {
      const direction = key === 'PageUp' ? -1 : 1;
      if (view === 'days') {
        return addMonths(current, direction * (shiftKey ? 12 : 1));
      }
      return addMonths(current, direction * (view === 'months' ? 12 : YEARS_PER_PAGE * 12));
    }
    default:
      return null;
  }
}
