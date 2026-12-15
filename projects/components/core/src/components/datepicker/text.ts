import { createDate, isValidDate } from './date';
import type { DatepickerDate } from './types';

/**
 * Converts between a date and the text of an input. `parse` returns `null` for empty or unparseable text.
 */
export interface DatepickerTextAdapter {
  parse(text: string): DatepickerDate | null;
  format(value: DatepickerDate | null): string;
}

/**
 * Built-in text formats:
 * - `iso`: strict `YYYY-MM-DD`.
 * - `day-first`: `DD/MM/YYYY`; also accepts `.` and `-` separators and unpadded day and month.
 * - `month-first`: `MM/DD/YYYY`; also accepts `.` and `-` separators and unpadded day and month.
 *
 * Surrounding whitespace is ignored. Years always have four digits. Formatting always pads.
 */
export type DatepickerTextFormat = 'iso' | 'day-first' | 'month-first';

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const SLASH_PATTERN = /^(\d{1,2})([/.-])(\d{1,2})\2(\d{4})$/;

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

const validOrNull = (date: DatepickerDate) => (isValidDate(date) ? date : null);

const isoAdapter: DatepickerTextAdapter = {
  parse: (text) => {
    const match = ISO_PATTERN.exec(text.trim());
    return match ? validOrNull(createDate(+match[1], +match[2], +match[3])) : null;
  },
  format: (value) => (value ? `${pad(value.year, 4)}-${pad(value.month)}-${pad(value.day)}` : '')
};

const createSlashAdapter = (dayFirst: boolean): DatepickerTextAdapter => ({
  parse: (text) => {
    const match = SLASH_PATTERN.exec(text.trim());
    if (!match) {
      return null;
    }
    const [first, second] = [+match[1], +match[3]];
    return validOrNull(createDate(+match[4], dayFirst ? second : first, dayFirst ? first : second));
  },
  format: (value) => {
    if (!value) {
      return '';
    }
    const [first, second] = dayFirst ? [value.day, value.month] : [value.month, value.day];
    return `${pad(first)}/${pad(second)}/${pad(value.year, 4)}`;
  }
});

const adapters: Record<DatepickerTextFormat, DatepickerTextAdapter> = {
  iso: isoAdapter,
  'day-first': createSlashAdapter(true),
  'month-first': createSlashAdapter(false)
};

/**
 * Returns the text adapter of a built-in format.
 *
 * @param format - built-in text format
 * @returns the text adapter
 */
export function getDatepickerTextAdapter(format: DatepickerTextFormat): DatepickerTextAdapter {
  return adapters[format];
}
