import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  compareDates,
  createDate as d,
  daysInMonth,
  getIsoWeekNumber,
  getToday,
  getWeekday,
  isSameDate,
  isValidDate
} from './date';
import type { DatepickerDate } from './types';

describe('datepicker date helpers', () => {
  it("returns today's local date", () => {
    const now = new Date();
    expect(getToday()).toEqual(d(now.getFullYear(), now.getMonth() + 1, now.getDate()));
  });

  it('returns ISO weekdays', () => {
    expect([2, 3, 4, 5, 6, 7, 8].map((day) => getWeekday(d(2017, 1, day)))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(getWeekday(d(1, 1, 1))).toBe(1);
    expect(getWeekday(d(9999, 12, 31))).toBe(5);
  });

  it('adds and subtracts days across month, year and leap boundaries', () => {
    expect(addDays(d(2016, 12, 31), 1)).toEqual(d(2017, 1, 1));
    expect(addDays(d(2016, 2, 28), 1)).toEqual(d(2016, 2, 29));
    expect(addDays(d(2017, 2, 28), 1)).toEqual(d(2017, 3, 1));
    expect(addDays(d(2017, 1, 1), -1)).toEqual(d(2016, 12, 31));
    expect(addDays(d(2016, 2, 29), -1)).toEqual(d(2016, 2, 28));
    expect(addDays(d(2017, 3, 1), -1)).toEqual(d(2017, 2, 28));
  });

  it('adds months, clamping day overflow', () => {
    expect(addMonths(d(2016, 7, 22), 1)).toEqual(d(2016, 8, 22));
    expect(addMonths(d(2016, 7, 1), 1)).toEqual(d(2016, 8, 1));
    expect(addMonths(d(2016, 12, 22), 1)).toEqual(d(2017, 1, 22));
    expect(addMonths(d(2016, 1, 29), 1)).toEqual(d(2016, 2, 29));
    expect(addMonths(d(2016, 1, 30), 1)).toEqual(d(2016, 2, 29));
    expect(addMonths(d(2016, 10, 30), 6)).toEqual(d(2017, 4, 30));
    expect(addMonths(d(2016, 10, 31), 6)).toEqual(d(2017, 4, 30));
  });

  it('subtracts months, clamping day overflow', () => {
    expect(addMonths(d(2016, 7, 22), -1)).toEqual(d(2016, 6, 22));
    expect(addMonths(d(2016, 8, 1), -1)).toEqual(d(2016, 7, 1));
    expect(addMonths(d(2017, 1, 22), -1)).toEqual(d(2016, 12, 22));
    expect(addMonths(d(2016, 3, 29), -1)).toEqual(d(2016, 2, 29));
    expect(addMonths(d(2016, 3, 30), -1)).toEqual(d(2016, 2, 29));
    expect(addMonths(d(2016, 10, 30), -4)).toEqual(d(2016, 6, 30));
    expect(addMonths(d(2016, 10, 31), -4)).toEqual(d(2016, 6, 30));
  });

  it('adds and subtracts years, clamping February 29', () => {
    expect(addYears(d(2016, 1, 22), 1)).toEqual(d(2017, 1, 22));
    expect(addYears(d(2017, 12, 22), 1)).toEqual(d(2018, 12, 22));
    expect(addYears(d(2016, 2, 29), 1)).toEqual(d(2017, 2, 28));
    expect(addYears(d(2016, 2, 28), 1)).toEqual(d(2017, 2, 28));
    expect(addYears(d(2016, 2, 29), 4)).toEqual(d(2020, 2, 29));
    expect(addYears(d(2016, 2, 29), 3)).toEqual(d(2019, 2, 28));
    expect(addYears(d(2016, 12, 22), -1)).toEqual(d(2015, 12, 22));
    expect(addYears(d(2016, 2, 29), -1)).toEqual(d(2015, 2, 28));
    expect(addYears(d(2016, 2, 29), -4)).toEqual(d(2012, 2, 29));
    expect(addYears(d(2016, 2, 29), -3)).toEqual(d(2013, 2, 28));
  });

  it('applies the Gregorian leap-year rule', () => {
    expect(daysInMonth(2016, 2)).toBe(29);
    expect(daysInMonth(2017, 2)).toBe(28);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2017, 4)).toBe(30);
    expect(daysInMonth(2017, 12)).toBe(31);
  });

  it('does not map years 0–99 to 19xx', () => {
    expect(addDays(d(48, 2, 28), 1)).toEqual(d(48, 2, 29));
    expect(addDays(d(1, 1, 1), 366)).toEqual(d(2, 1, 2));
    expect(addMonths(d(99, 12, 15), 1)).toEqual(d(100, 1, 15));
  });

  it('returns dates outside the supported domain as invalid results', () => {
    expect(isValidDate(addDays(d(1, 1, 1), -1))).toBe(false);
    expect(isValidDate(addDays(d(9999, 12, 31), 1))).toBe(false);
  });

  it('returns ISO week numbers', () => {
    expect(getIsoWeekNumber(d(2017, 5, 1))).toBe(18);
    expect(getIsoWeekNumber(d(2016, 2, 1))).toBe(5);
    expect(getIsoWeekNumber(d(2018, 12, 31))).toBe(1);
    expect(getIsoWeekNumber(d(2020, 12, 31))).toBe(53);
    expect(getIsoWeekNumber(d(2021, 1, 3))).toBe(53);
    expect(getIsoWeekNumber(d(2021, 1, 4))).toBe(1);
  });

  it('recognizes invalid values', () => {
    const invalid = [
      null,
      undefined,
      d(NaN, NaN, NaN),
      { year: '2017', month: '03', day: '10' } as unknown as DatepickerDate,
      d(2017, 3, 1.5),
      d(0, 1, 1),
      d(-1, -1, -1),
      d(10000, 1, 1),
      d(2016, 17, 1),
      d(2017, 5, 35),
      d(2017, 2, 29)
    ];
    for (const value of invalid) {
      expect(isValidDate(value)).toBe(false);
    }
    expect(isValidDate(d(2016, 2, 29))).toBe(true);
    expect(isValidDate(d(1, 1, 1))).toBe(true);
    expect(isValidDate(d(9999, 12, 31))).toBe(true);
  });

  it('compares dates by fields', () => {
    expect(compareDates(d(2017, 5, 2), d(2017, 5, 1))).toBeGreaterThan(0);
    expect(compareDates(d(2016, 12, 31), d(2017, 1, 1))).toBeLessThan(0);
    expect(isSameDate(d(2017, 5, 1), { day: 1, month: 5, year: 2017 })).toBe(true);
    expect(isSameDate(null, null)).toBe(true);
    expect(isSameDate(d(2017, 5, 1), null)).toBe(false);
  });

  it('clamps dates to optional inclusive bounds', () => {
    const min = d(2017, 5, 10);
    const max = d(2017, 5, 20);
    expect(clampDate(d(2017, 5, 1), min, max)).toEqual(min);
    expect(clampDate(d(2017, 5, 30), min, max)).toEqual(max);
    expect(clampDate(d(2017, 5, 15), min, max)).toEqual(d(2017, 5, 15));
    expect(clampDate(d(2017, 5, 1))).toEqual(d(2017, 5, 1));
  });
});
