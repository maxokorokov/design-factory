import { describe, expect, it, vi } from 'vitest';
import {
  buildMonth,
  getFirstViewDate,
  getYearPage,
  isDateEligible,
  isMonthEligible,
  isYearEligible,
  type DateEligibility,
  type MonthLayout
} from './grid';
import { createDate as d } from './date';
import type { DatepickerDate, DatepickerDateConstraints, DatepickerWeekday } from './types';

const layout: MonthLayout = { firstDayOfWeek: 1, showPreviousDays: true, showNextDays: true };
const eligible = (constraints: DatepickerDateConstraints = {}): DateEligibility => {
  return (date, current) => isDateEligible(date, constraints, current);
};

describe('datepicker grid', () => {
  describe('buildMonth()', () => {
    const months = [
      { month: { year: 2017, month: 5 }, first: [18, d(2017, 5, 1)], last: [23, d(2017, 6, 11)] },
      { month: { year: 2017, month: 6 }, first: [22, d(2017, 5, 29)], last: [27, d(2017, 7, 9)] },
      { month: { year: 2017, month: 2 }, first: [5, d(2017, 1, 30)], last: [10, d(2017, 3, 12)] },
      { month: { year: 2016, month: 2 }, first: [5, d(2016, 2, 1)], last: [10, d(2016, 3, 13)] }
    ] as const;

    for (const { month, first, last } of months) {
      it(`builds ${month.year}-${month.month} with six ISO-numbered weeks`, () => {
        const { weeks } = buildMonth(month, layout, eligible());

        expect(weeks.length).toBe(6);
        expect(weeks.every((week) => week.days.length === 7)).toBe(true);
        expect(weeks[0].number).toBe(first[0]);
        expect(weeks[0].days[0]).toEqual({
          date: first[1],
          outside: first[1].month !== month.month,
          disabled: false
        });
        expect(weeks[5].number).toBe(last[0]);
        expect(weeks[5].days[6]).toEqual({ date: last[1], outside: true, disabled: false });
      });
    }

    it('numbers weeks by their Thursday when weeks start on Sunday', () => {
      const { weeks } = buildMonth({ year: 2021, month: 1 }, { ...layout, firstDayOfWeek: 7 }, eligible());
      // Sun 2020-12-27 … Sat 2021-01-02: Thursday 2020-12-31 is in ISO week 53.
      expect(weeks[0].days[0]?.date).toEqual(d(2020, 12, 27));
      expect(weeks[0].number).toBe(53);
      expect(weeks[1].number).toBe(1);
    });

    it('always renders six weeks', () => {
      // February 2021 starts on Monday and spans exactly four weeks.
      expect(buildMonth({ year: 2021, month: 2 }, layout, eligible()).weeks.length).toBe(6);
    });

    it('leaves outside positions empty when outside days are hidden', () => {
      const { weeks } = buildMonth(
        { year: 2017, month: 6 },
        { ...layout, showPreviousDays: false, showNextDays: false },
        eligible()
      );
      expect(weeks[0].days.slice(0, 3)).toEqual([null, null, null]);
      expect(weeks[0].days[3]?.date).toEqual(d(2017, 6, 1));
      expect(weeks[4].days[4]?.date).toEqual(d(2017, 6, 30));
      expect(weeks[4].days[5]).toBeNull();
      expect(weeks[5].days.every((day) => day === null)).toBe(true);
    });

    it('marks outside days', () => {
      const { weeks } = buildMonth({ year: 2017, month: 6 }, layout, eligible());
      expect(weeks[0].days[2]).toEqual({ date: d(2017, 5, 31), outside: true, disabled: false });
      expect(weeks[0].days[3]).toEqual({ date: d(2017, 6, 1), outside: false, disabled: false });
    });

    it('leaves positions outside the supported domain empty', () => {
      // 0001-01-01 is a Monday; with Sunday-first weeks the leading position would be year 0.
      const start = buildMonth({ year: 1, month: 1 }, { ...layout, firstDayOfWeek: 7 }, eligible());
      expect(start.weeks[0].days[0]).toBeNull();
      expect(start.weeks[0].days[1]?.date).toEqual(d(1, 1, 1));

      const end = buildMonth({ year: 9999, month: 12 }, layout, eligible());
      expect(end.weeks[4].days[4]?.date).toEqual(d(9999, 12, 31));
      expect(end.weeks[4].days[5]).toBeNull();
    });

    it('marks dates disabled by the predicate', () => {
      const { weeks } = buildMonth(
        { year: 2017, month: 5 },
        layout,
        eligible({ isDateDisabled: (date) => date.day === 2 })
      );
      expect(weeks[0].days.slice(0, 3).map((day) => day?.disabled)).toEqual([false, true, false]);
    });

    it('calls the predicate only inside the bounds, with the rendered month', () => {
      const isDateDisabled = vi.fn(() => false);
      const constraints = { minDate: d(2017, 5, 10), maxDate: d(2017, 5, 10), isDateDisabled };
      buildMonth({ year: 2017, month: 5 }, layout, eligible(constraints));

      expect(isDateDisabled).toHaveBeenCalledTimes(1);
      expect(isDateDisabled).toHaveBeenCalledWith(d(2017, 5, 10), { year: 2017, month: 5 });
    });

    it('passes the rendered month for outside days', () => {
      const isDateDisabled = vi.fn(
        (date: DatepickerDate, current?: { month: number }) => date.month !== current?.month
      );
      const january = buildMonth({ year: 2017, month: 1 }, layout, eligible({ isDateDisabled }));
      const february = buildMonth({ year: 2017, month: 2 }, layout, eligible({ isDateDisabled }));

      // February 1 is an outside day in a January view and an inside day in a February view.
      expect(january.weeks[5].days[2]).toEqual({ date: d(2017, 2, 1), outside: true, disabled: true });
      expect(february.weeks[0].days[2]).toEqual({ date: d(2017, 2, 1), outside: false, disabled: false });
    });

    it('disables dates outside the bounds regardless of the predicate', () => {
      const min = buildMonth(
        { year: 2017, month: 5 },
        layout,
        eligible({ minDate: d(2017, 5, 3), isDateDisabled: (date) => date.day === 1 })
      );
      expect(min.weeks[0].days.slice(0, 4).map((day) => day?.disabled)).toEqual([true, true, false, false]);

      const max = buildMonth(
        { year: 2017, month: 5 },
        layout,
        eligible({ maxDate: d(2017, 5, 2), isDateDisabled: (date) => date.day === 3 })
      );
      expect(max.weeks[0].days.slice(0, 4).map((day) => day?.disabled)).toEqual([false, false, true, true]);
    });
  });

  describe('getFirstViewDate()', () => {
    const firstDates: Record<number, [number, number][]> = {
      1: [
        [12, 26],
        [1, 30],
        [2, 27],
        [3, 27],
        [5, 1],
        [5, 29],
        [6, 26],
        [7, 31],
        [8, 28],
        [9, 25],
        [10, 30],
        [11, 27]
      ],
      7: [
        [1, 1],
        [1, 29],
        [2, 26],
        [3, 26],
        [4, 30],
        [5, 28],
        [6, 25],
        [7, 30],
        [8, 27],
        [10, 1],
        [10, 29],
        [11, 26]
      ],
      3: [
        [12, 28],
        [2, 1],
        [3, 1],
        [3, 29],
        [4, 26],
        [5, 31],
        [6, 28],
        [7, 26],
        [8, 30],
        [9, 27],
        [11, 1],
        [11, 29]
      ]
    };

    for (const [firstDayOfWeek, dates] of Object.entries(firstDates)) {
      it(`returns the first visible date of each 2017 month for weeks starting on day ${firstDayOfWeek}`, () => {
        const actual = dates.map((_, i) =>
          getFirstViewDate({ year: 2017, month: i + 1 }, Number(firstDayOfWeek) as DatepickerWeekday)
        );
        expect(actual).toEqual(dates.map(([month, day], i) => d(i === 0 && month === 12 ? 2016 : 2017, month, day)));
      });
    }
  });

  describe('period eligibility', () => {
    it('makes a month available when any date is eligible, testing each date with its own month', () => {
      const isDateDisabled = vi.fn((date: DatepickerDate) => date.day !== 31);
      expect(isMonthEligible({ year: 2017, month: 1 }, {}, eligible({ isDateDisabled }))).toBe(true);
      expect(isDateDisabled).toHaveBeenLastCalledWith(d(2017, 1, 31), { year: 2017, month: 1 });
      expect(isMonthEligible({ year: 2017, month: 2 }, {}, eligible({ isDateDisabled }))).toBe(false);
    });

    it('does not infer month availability from its first day', () => {
      const constraints = { minDate: d(2017, 5, 31) };
      expect(isMonthEligible({ year: 2017, month: 5 }, constraints, eligible(constraints))).toBe(true);
      expect(isMonthEligible({ year: 2017, month: 4 }, constraints, eligible(constraints))).toBe(false);
    });

    it('only tests dates within the bounds', () => {
      const isDateDisabled = vi.fn(() => false);
      const constraints = { minDate: d(2017, 5, 30), maxDate: d(2017, 6, 2), isDateDisabled };
      expect(isMonthEligible({ year: 2017, month: 6 }, constraints, eligible(constraints))).toBe(true);
      expect(isDateDisabled).toHaveBeenCalledTimes(1);
      expect(isDateDisabled).toHaveBeenCalledWith(d(2017, 6, 1), { year: 2017, month: 6 });
    });

    it('makes a year available when any of its months is', () => {
      const constraints = { maxDate: d(2017, 1, 1) };
      expect(isYearEligible(2017, constraints, eligible(constraints))).toBe(true);
      expect(isYearEligible(2018, constraints, eligible(constraints))).toBe(false);
      const isDateDisabled = (date: DatepickerDate) => date.year === 2019 && date.month < 12;
      expect(isYearEligible(2019, {}, eligible({ isDateDisabled }))).toBe(true);
    });
  });

  describe('getYearPage()', () => {
    it('returns 12 years aligned to multiples of 12', () => {
      expect(getYearPage(2016)).toEqual(Array.from({ length: 12 }, (_, i) => 2016 + i));
      expect(getYearPage(2027)[0]).toBe(2016);
      expect(getYearPage(2028)[0]).toBe(2028);
    });

    it('leaves years outside the supported domain empty', () => {
      expect(getYearPage(5)).toEqual([null, ...Array.from({ length: 11 }, (_, i) => i + 1)]);
      expect(getYearPage(9999)).toEqual([9996, 9997, 9998, 9999, null, null, null, null, null, null, null, null]);
    });
  });
});
