import { describe, expect, it } from 'vitest';
import { createDate as d } from './date';
import { getKeyTarget, type KeyboardContext } from './keyboard';

const days: KeyboardContext = { view: 'days', firstDayOfWeek: 1, rtl: false };
const months: KeyboardContext = { ...days, view: 'months' };
const years: KeyboardContext = { ...days, view: 'years' };

describe('getKeyTarget()', () => {
  // 2026-03-11 is a Wednesday.
  const current = d(2026, 3, 11);

  it('moves by day and week in the days view', () => {
    expect(getKeyTarget('ArrowLeft', false, current, days)).toEqual(d(2026, 3, 10));
    expect(getKeyTarget('ArrowRight', false, current, days)).toEqual(d(2026, 3, 12));
    expect(getKeyTarget('ArrowUp', false, current, days)).toEqual(d(2026, 3, 4));
    expect(getKeyTarget('ArrowDown', false, current, days)).toEqual(d(2026, 3, 18));
  });

  it('mirrors horizontal arrows in RTL', () => {
    const rtl = { ...days, rtl: true };
    expect(getKeyTarget('ArrowLeft', false, current, rtl)).toEqual(d(2026, 3, 12));
    expect(getKeyTarget('ArrowRight', false, current, rtl)).toEqual(d(2026, 3, 10));
    expect(getKeyTarget('ArrowUp', false, current, rtl)).toEqual(d(2026, 3, 4));
  });

  it('goes to the week start and end according to the first day of the week', () => {
    expect(getKeyTarget('Home', false, current, days)).toEqual(d(2026, 3, 9));
    expect(getKeyTarget('End', false, current, days)).toEqual(d(2026, 3, 15));
    const sundayFirst = { ...days, firstDayOfWeek: 7 } as const;
    expect(getKeyTarget('Home', false, current, sundayFirst)).toEqual(d(2026, 3, 8));
    expect(getKeyTarget('End', false, current, sundayFirst)).toEqual(d(2026, 3, 14));
  });

  it('moves by month, or by year with Shift, clamping day overflow', () => {
    const endOfMonth = d(2024, 1, 31);
    expect(getKeyTarget('PageDown', false, endOfMonth, days)).toEqual(d(2024, 2, 29));
    expect(getKeyTarget('PageUp', false, endOfMonth, days)).toEqual(d(2023, 12, 31));
    expect(getKeyTarget('PageDown', true, d(2024, 2, 29), days)).toEqual(d(2025, 2, 28));
    expect(getKeyTarget('PageUp', true, endOfMonth, days)).toEqual(d(2023, 1, 31));
  });

  it('moves through 3-month rows in the months view', () => {
    expect(getKeyTarget('ArrowRight', false, current, months)).toEqual(d(2026, 4, 11));
    expect(getKeyTarget('ArrowUp', false, current, months)).toEqual(d(2025, 12, 11));
    expect(getKeyTarget('ArrowDown', false, current, months)).toEqual(d(2026, 6, 11));
    // March is the last month of the January–March row.
    expect(getKeyTarget('Home', false, current, months)).toEqual(d(2026, 1, 11));
    expect(getKeyTarget('End', false, current, months)).toEqual(d(2026, 3, 11));
    expect(getKeyTarget('PageDown', true, current, months)).toEqual(d(2027, 3, 11));
  });

  it('moves through 3-year rows and 12-year pages in the years view', () => {
    expect(getKeyTarget('ArrowLeft', false, current, years)).toEqual(d(2025, 3, 11));
    expect(getKeyTarget('ArrowDown', false, current, years)).toEqual(d(2029, 3, 11));
    // The 2016 page rows are 2016–2018, …, 2025–2027.
    expect(getKeyTarget('Home', false, current, years)).toEqual(d(2025, 3, 11));
    expect(getKeyTarget('End', false, current, years)).toEqual(d(2027, 3, 11));
    expect(getKeyTarget('PageUp', false, current, years)).toEqual(d(2014, 3, 11));
    expect(getKeyTarget('PageDown', false, current, years)).toEqual(d(2038, 3, 11));
  });

  it('goes to the bounds with Shift+Home and Shift+End in every view', () => {
    const bounds = { minDate: d(2020, 2, 3), maxDate: d(2030, 4, 5) };
    for (const context of [days, months, years]) {
      expect(getKeyTarget('Home', true, current, { ...context, ...bounds })).toEqual(bounds.minDate);
      expect(getKeyTarget('End', true, current, { ...context, ...bounds })).toEqual(bounds.maxDate);
      expect(getKeyTarget('Home', true, current, context)).toBeNull();
    }
  });

  it('ignores other keys', () => {
    expect(getKeyTarget('Enter', false, current, days)).toBeNull();
    expect(getKeyTarget('a', false, current, days)).toBeNull();
  });
});
