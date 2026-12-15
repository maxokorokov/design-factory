import { describe, expect, it, vi } from 'vitest';
import { createDate as d } from './date';
import { createDatepicker, type DatepickerProps } from './datepicker';
import type { DatepickerDate, DatepickerDateRange, DatepickerDayCell } from './types';

const setup = (props: Partial<DatepickerProps> = {}) => {
  const callbacks = {
    onDisplayDateChange: vi.fn(),
    onViewChange: vi.fn(),
    onValueChange: vi.fn(),
    onDateSelect: vi.fn(),
    onDateHover: vi.fn(),
    onDateFocus: vi.fn()
  };
  const widget = createDatepicker({ props: { today: d(2024, 1, 31), ...callbacks, ...props } });
  const state = () => widget.state$();
  const days = (monthIndex = 0) =>
    state()
      .months[monthIndex].weeks.flatMap((week) => week.days)
      .filter((day): day is DatepickerDayCell => !!day);
  const day = (date: DatepickerDate) => days().find((cell) => !cell.outside && cell.date.day === date.day)!;
  return { widget, api: widget.api, state, days, day, ...callbacks };
};

describe('datepicker widget', () => {
  describe('navigation', () => {
    it('defaults the anchor to today constrained to the bounds', () => {
      const { widget, state, onDisplayDateChange } = setup();
      expect(state().displayDate).toEqual(d(2024, 1, 31));
      widget.patch({ minDate: d(2024, 3, 5) });
      expect(state().displayDate).toEqual(d(2024, 3, 5));
      widget.patch({ displayDate: d(2020, 6, 1) });
      expect(state().displayDate).toEqual(d(2020, 6, 1));
      expect(onDisplayDateChange).not.toHaveBeenCalled();
    });

    it('navigates months without selection, clamping day overflow', () => {
      const { api, state, onDisplayDateChange } = setup();
      api.next();
      expect(onDisplayDateChange).toHaveBeenLastCalledWith(d(2024, 2, 29));
      api.next();
      expect(state().displayDate).toEqual(d(2024, 3, 29));
      api.previous();
      api.previous();
      api.previous();
      expect(state().displayDate).toEqual(d(2023, 12, 29));
      expect(state().months[0]).toMatchObject({ year: 2023, month: 12, label: 'December 2023' });
    });

    it('navigates by year in months view and by 12-year page in years view', () => {
      const { widget, api, state } = setup({ view: 'months' });
      api.next();
      expect(state().displayDate).toEqual(d(2025, 1, 31));
      widget.patch({ view: 'years' });
      expect(state().yearRows[0][0]?.year).toBe(2016);
      expect(state().zoomYearLabel).toBe('2016 – 2027');
      api.previous();
      expect(state().displayDate).toEqual(d(2013, 1, 31));
      expect(state().yearRows[0][0]?.year).toBe(2004);
    });

    it('bounds navigation and clamps the anchor to the bounds', () => {
      const { api, state } = setup({ minDate: d(2023, 12, 15), maxDate: d(2024, 2, 10) });
      expect(state().canPrevious).toBe(true);
      api.next();
      expect(state().displayDate).toEqual(d(2024, 2, 10));
      expect(state().canNext).toBe(false);
      api.next();
      expect(state().displayDate).toEqual(d(2024, 2, 10));
      api.previous();
      api.previous();
      expect(state().displayDate).toEqual(d(2023, 12, 15));
      expect(state().canPrevious).toBe(false);
    });

    it('keeps pages with only predicate-disabled dates traversable', () => {
      const { state } = setup({ isDateDisabled: () => true });
      expect([state().canPrevious, state().canNext]).toEqual([true, true]);
    });

    it('bounds navigation to the supported domain', () => {
      const { widget, api, state } = setup({ displayDate: d(1, 1, 15) });
      expect(state().canPrevious).toBe(false);
      widget.patch({ displayDate: d(9999, 12, 1) });
      expect(state().canNext).toBe(false);
      widget.patch({ view: 'years' });
      expect([state().canPrevious, state().canNext]).toEqual([true, false]);
      expect(state().zoomYearLabel).toBe('9996 – 9999');
      widget.patch({ displayDate: d(12, 3, 1) });
      api.previous();
      expect(state().displayDate).toEqual(d(1, 1, 1));
      expect(state().canPrevious).toBe(false);
      expect(state().yearRows[0][0]).toBeNull();
    });

    it('ignores invalid dates', () => {
      const { state } = setup({ displayDate: d(2024, 2, 30), minDate: d(2024, 13, 1) });
      expect(state().displayDate).toEqual(d(2024, 1, 31));
    });
  });

  describe('zoom', () => {
    it('zooms relatively and directly, preserving the anchor', () => {
      const { api, state, onViewChange, onDisplayDateChange } = setup();
      expect([state().canZoomIn, state().canZoomOut]).toEqual([false, true]);
      api.zoomIn();
      expect(state().view).toBe('days');
      api.zoomOut();
      expect(state().view).toBe('months');
      api.zoomOut();
      expect([state().view, state().canZoomIn, state().canZoomOut]).toEqual(['years', true, false]);
      api.zoomOut();
      api.zoom('days');
      expect(onViewChange.mock.calls).toEqual([['months'], ['years'], ['days']]);
      expect(onDisplayDateChange).not.toHaveBeenCalled();
    });

    it('chooses a year then a month, clamping day overflow and bounds', () => {
      const { api, state } = setup({ view: 'years', maxDate: d(2028, 2, 10) });
      api.chooseYear(2028);
      expect([state().displayDate, state().view]).toEqual([d(2028, 1, 31), 'months']);
      api.chooseMonth(2028, 2);
      expect([state().displayDate, state().view]).toEqual([d(2028, 2, 10), 'days']);
      api.chooseMonth(2028, 3);
      expect(state().displayDate).toEqual(d(2028, 2, 10));
    });

    it('builds month and year cells, disabling those without eligible dates', () => {
      const { widget, state } = setup({ view: 'months', minDate: d(2024, 3, 31), maxDate: d(2026, 1, 1) });
      // The anchor is clamped to the minimum.
      const months = state().monthRows.flat();
      expect(state().monthRows.map((row) => row.length)).toEqual([3, 3, 3, 3]);
      expect(months.map((cell) => cell.disabled)).toEqual([...Array(2).fill(true), ...Array(10).fill(false)]);
      expect(months[2]).toEqual({
        year: 2024,
        month: 3,
        label: 'Mar',
        ariaLabel: 'March 2024',
        disabled: false,
        current: false,
        tabbable: true
      });
      expect(months[0].current).toBe(true);
      expect(state().zoomMonthLabel).toBe('March');

      widget.patch({ view: 'years' });
      expect(state().yearRows.map((row) => row.length)).toEqual([3, 3, 3, 3]);
      const years = state().yearRows.flat();
      expect(years.filter((cell) => !cell?.disabled).map((cell) => cell?.year)).toEqual([2024, 2025, 2026]);
      expect(years.find((cell) => cell?.tabbable)?.year).toBe(2024);
      expect(state().months).toEqual([]);
      expect(state().monthRows).toEqual([]);
    });

    it('renders several months under one navigation and disables zoom', () => {
      const { widget, api, state } = setup({ displayMonths: 3 });
      expect(state().months.map(({ year, month }) => ({ year, month }))).toEqual([
        { year: 2024, month: 1 },
        { year: 2024, month: 2 },
        { year: 2024, month: 3 }
      ]);
      widget.patch({ maxDate: d(2024, 4, 1) });
      expect(state().canNext).toBe(true);
      api.next();
      expect(state().months[0].month).toBe(2);
      expect(state().canNext).toBe(false);
      expect([state().canZoomIn, state().canZoomOut]).toEqual([false, false]);
      api.zoom('years');
      expect(state().view).toBe('days');
    });

    it('displays at most three months', () => {
      const { widget, state } = setup({ displayMonths: 5 });
      expect(state().displayMonths).toBe(3);
      expect(state().months.length).toBe(3);
      widget.patch({ displayMonths: 0 });
      expect(state().months.length).toBe(1);
    });

    it('disables navigation, zoom and cells while disabled', () => {
      const { api, state, days, onDisplayDateChange, onViewChange } = setup({ disabled: true });
      expect([state().canPrevious, state().canNext, state().canZoomOut]).toEqual([false, false, false]);
      api.next();
      api.zoomOut();
      api.zoom('months');
      expect(onDisplayDateChange).not.toHaveBeenCalled();
      expect(onViewChange).not.toHaveBeenCalled();
      expect(days().every((cell) => cell.disabled)).toBe(true);
    });
  });

  describe('grid', () => {
    it('describes day cells', () => {
      const { day, state } = setup({ displayDate: d(2024, 1, 1), selectedDates: [d(2024, 1, 10)] });
      expect(day(d(2024, 1, 31))).toEqual({
        date: d(2024, 1, 31),
        label: 'Wednesday, January 31, 2024',
        outside: false,
        today: true,
        disabled: false,
        selected: false,
        tabbable: false,
        rangeStart: false,
        rangeEnd: false,
        inRange: false,
        inPreview: false,
        previewEnd: false
      });
      expect(day(d(2024, 1, 1)).tabbable).toBe(true);
      expect(day(d(2024, 1, 10)).selected).toBe(true);
      expect(state().weekdays[0]).toEqual({ day: 1, narrow: 'M', long: 'Monday' });
    });

    it('applies the layout and locale', () => {
      const { state } = setup({
        firstDayOfWeek: 7,
        showOutsideDays: false,
        locale: 'fr-FR',
        displayDate: d(2021, 2, 1)
      });
      const [month] = state().months;
      expect(month.label).toBe('février 2021');
      expect(month.weeks.length).toBe(6);
      expect(month.weeks[0].days[0]).toBeNull();
      expect(state().weekdays.map((weekday) => weekday.narrow)).toEqual(['D', 'L', 'M', 'M', 'J', 'V', 'S']);
    });

    it('only shows outside days at the edges of the displayed months', () => {
      const { state, days, widget } = setup({ displayDate: d(2026, 12, 1), displayMonths: 2 });
      const outside = (index: number) =>
        days(index)
          .filter((cell) => cell.outside)
          .map((cell) => cell.date);
      expect(outside(0)).toEqual([d(2026, 11, 30)]);
      expect(outside(1)[0]).toEqual(d(2027, 2, 1));
      expect(state().months[0].weeks[4].days[4]).toBeNull();
      expect(state().months[1].weeks[0].days[3]).toBeNull();

      widget.patch({ displayMonths: 3 });
      expect(outside(0)).toEqual([d(2026, 11, 30)]);
      expect(outside(1)).toEqual([]);
      expect(outside(2)[0]).toEqual(d(2027, 3, 1));

      widget.patch({ showOutsideDays: false });
      expect([outside(0), outside(1), outside(2)]).toEqual([[], [], []]);
    });

    it('updates eligibility when a new isDateDisabled function is passed', () => {
      const { widget, day } = setup({ isDateDisabled: (date) => date.day === 10 });
      expect([day(d(2024, 1, 10)).disabled, day(d(2024, 1, 11)).disabled]).toEqual([true, false]);
      widget.patch({ isDateDisabled: (date) => date.day === 11 });
      expect([day(d(2024, 1, 10)).disabled, day(d(2024, 1, 11)).disabled]).toEqual([false, true]);
    });

    it('passes the grid month to isDateDisabled for outside days', () => {
      const { days } = setup({ isDateDisabled: (date, current) => date.month !== current?.month });
      expect(
        days()
          .filter((cell) => cell.outside)
          .every((cell) => cell.disabled)
      ).toBe(true);
      expect(
        days()
          .filter((cell) => !cell.outside)
          .some((cell) => cell.disabled)
      ).toBe(false);
    });
  });

  describe('selection', () => {
    it('only reports activations in none mode', () => {
      const { api, onDateSelect, onValueChange } = setup();
      api.select(d(2024, 1, 10));
      expect(onDateSelect).toHaveBeenCalledWith(d(2024, 1, 10));
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('replaces the value in single mode, keeping the same date', () => {
      const { api, day, onDateSelect, onValueChange } = setup({ selectionMode: 'single' });
      api.select(d(2024, 1, 10));
      expect(onValueChange).toHaveBeenLastCalledWith(d(2024, 1, 10));
      expect(day(d(2024, 1, 10)).selected).toBe(true);
      api.select(d(2024, 1, 10));
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onDateSelect).toHaveBeenCalledTimes(2);
    });

    it('ignores ineligible dates', () => {
      const { widget, api, onDateSelect } = setup({
        selectionMode: 'single',
        minDate: d(2024, 1, 5),
        isDateDisabled: (date) => date.day === 10
      });
      api.select(d(2024, 1, 4));
      api.select(d(2024, 1, 10));
      api.select(d(2024, 2, 30));
      widget.patch({ disabled: true, isDateDisabled: null });
      api.select(d(2024, 1, 10));
      expect(onDateSelect).not.toHaveBeenCalled();
    });

    it('checks the supplied grid month or defaults to the month of the date', () => {
      const { api, onDateSelect } = setup({ isDateDisabled: (date, current) => date.month !== current?.month });
      const date = d(2024, 2, 1);
      api.select(date, { year: 2024, month: 1 });
      expect(onDateSelect).not.toHaveBeenCalled();
      api.select(date);
      expect(onDateSelect).toHaveBeenCalledWith(date);
    });

    it.each([1, 2, 3])('checks the last grid before keyboard activation with %i visible months', (displayMonths) => {
      const { api, widget, state, onDateSelect } = setup({
        displayMonths,
        isDateDisabled: (date, current) => date.month !== current?.month
      });
      const date = d(2024, displayMonths + 1, 1);
      api.focus(date);
      api.handleKey('Enter', false);
      expect(onDateSelect).not.toHaveBeenCalled();
      expect(state().displayDate).toEqual(d(2024, 1, 31));

      widget.patch({ isDateDisabled: (date, current) => date.month === current?.month });
      api.handleKey(' ', false);
      expect(onDateSelect).toHaveBeenCalledWith(date);
      expect(state().months[0].month).toBe(2);
      expect(state().focusedDate).toEqual(date);
    });

    it('shifts one month when completing a range on a trailing outside day', () => {
      const { api, state, onValueChange } = setup({ displayMonths: 3, selectionMode: 'range', today: d(2026, 11, 1) });
      const start = d(2027, 1, 31);
      const end = d(2027, 2, 3);
      api.select(start);
      expect(state().months[0].month).toBe(11);
      api.select(end, { year: 2027, month: 1 });
      expect(state().months.map((month) => month.month)).toEqual([12, 1, 2]);
      expect(state().focusedDate).toEqual(end);
      expect(onValueChange).toHaveBeenLastCalledWith({ start, end });
    });

    it('selects a range, flagging endpoints and the preview', () => {
      const { api, day, state, onValueChange } = setup({ selectionMode: 'range' });
      expect(state().multiselectable).toBe(true);
      api.select(d(2024, 1, 10));
      expect(onValueChange).toHaveBeenLastCalledWith({ start: d(2024, 1, 10), end: null });

      api.hover(d(2024, 1, 12));
      expect([day(d(2024, 1, 11)).inPreview, day(d(2024, 1, 13)).inPreview]).toEqual([true, false]);
      expect([day(d(2024, 1, 11)).previewEnd, day(d(2024, 1, 12)).previewEnd]).toEqual([false, true]);
      api.hover(null);
      api.focus(d(2024, 1, 13));
      expect(day(d(2024, 1, 13))).toMatchObject({ inPreview: true, previewEnd: true });

      api.select(d(2024, 1, 12));
      expect(onValueChange).toHaveBeenLastCalledWith({ start: d(2024, 1, 10), end: d(2024, 1, 12) });
      expect(day(d(2024, 1, 10))).toMatchObject({ selected: true, rangeStart: true, inRange: true });
      expect(day(d(2024, 1, 11))).toMatchObject({ selected: false, inRange: true, inPreview: false });
      expect(day(d(2024, 1, 12))).toMatchObject({ selected: true, rangeEnd: true });
    });

    it('replaces the edited endpoint of a complete range', () => {
      const value = { start: d(2024, 1, 10), end: d(2024, 1, 12) };
      const { widget, api, day, onValueChange } = setup({ selectionMode: 'range', value, rangeEndpoint: 'end' });
      api.hover(d(2024, 1, 15));
      expect(day(d(2024, 1, 14)).inPreview).toBe(true);
      api.select(d(2024, 1, 15));
      expect(onValueChange).toHaveBeenLastCalledWith({ start: d(2024, 1, 10), end: d(2024, 1, 15) });
      api.select(d(2024, 1, 5));
      expect(onValueChange).toHaveBeenLastCalledWith({ start: d(2024, 1, 5), end: null });

      widget.patch({ value, rangeEndpoint: 'start' });
      api.select(d(2024, 1, 11));
      expect(onValueChange).toHaveBeenLastCalledWith({ start: d(2024, 1, 11), end: d(2024, 1, 12) });
    });

    it('reads the value from props and ignores invalid endpoints', () => {
      const range: DatepickerDateRange = { start: d(2024, 1, 10), end: d(2024, 2, 30) };
      const { day } = setup({ selectionMode: 'range', value: range });
      expect(day(d(2024, 1, 10)).rangeStart).toBe(true);
      expect(day(d(2024, 1, 11)).inRange).toBe(false);
    });

    it('keeps the first month when selecting in the second visible month', () => {
      const { widget, api, state } = setup({ selectionMode: 'single', displayMonths: 2 });
      widget.patch({ value: d(2025, 6, 15) });
      expect(state().displayDate).toEqual(d(2025, 6, 15));
      api.select(d(2025, 7, 1));
      widget.patch({ value: d(2025, 7, 1) });
      expect(state().displayDate).toEqual(d(2025, 6, 15));
    });
  });

  describe('focus and hover', () => {
    it('reports focused days once, and null outside day cells', () => {
      const { widget, api, onDateFocus } = setup();
      api.focus(d(2024, 1, 10));
      api.focus(d(2024, 1, 10));
      api.focus(null);
      widget.patch({ view: 'months' });
      api.focus(d(2024, 3, 1));
      expect(onDateFocus.mock.calls).toEqual([[d(2024, 1, 10)], [null]]);
    });

    it('moves the roving target, falling back to the anchor when not displayed', () => {
      const { api, day, state } = setup();
      api.focus(d(2024, 1, 10));
      expect(day(d(2024, 1, 10)).tabbable).toBe(true);
      expect(state().focusedDate).toEqual(d(2024, 1, 10));
      api.next();
      expect(state().focusedDate).toEqual(d(2024, 2, 29));
    });

    it('reports eligible hovered days once', () => {
      const { api, state, onDateHover } = setup({ isDateDisabled: (date) => date.day === 11 });
      api.hover(d(2024, 1, 10));
      api.hover(d(2024, 1, 10));
      api.hover(d(2024, 1, 11));
      api.hover(d(2024, 2, 1));
      expect(state().hoveredDate).toBeNull();
      api.hover(d(2024, 1, 12));
      expect(state().hoveredDate).toEqual(d(2024, 1, 12));
      expect(onDateHover.mock.calls).toEqual([[d(2024, 1, 10)], [null], [d(2024, 1, 12)]]);
    });
  });

  describe('keyboard', () => {
    it('moves the focus target and navigates beyond the displayed month', () => {
      const { api, state, onDisplayDateChange } = setup();
      expect(api.handleKey('ArrowLeft', false)).toBe(true);
      expect(state().focusedDate).toEqual(d(2024, 1, 30));
      api.handleKey('End', false);
      expect(state().focusedDate).toEqual(d(2024, 2, 4));
      expect(onDisplayDateChange).toHaveBeenLastCalledWith(d(2024, 2, 4));
      expect(api.handleKey('Tab', false)).toBe(false);
    });

    it('goes to the bounds with Shift+Home and Shift+End', () => {
      const { widget, api, state } = setup();
      expect(api.handleKey('Home', true)).toBe(false);
      widget.patch({ minDate: d(2023, 11, 5), maxDate: d(2024, 6, 20) });
      api.handleKey('Home', true);
      expect(state().focusedDate).toEqual(d(2023, 11, 5));
      expect(state().displayDate.month).toBe(11);
      api.handleKey('End', true);
      expect(state().focusedDate).toEqual(d(2024, 6, 20));
    });

    it('keeps the first displayed month when moving into the next displayed one', () => {
      const { api, state } = setup({ displayMonths: 2 });
      api.handleKey('PageDown', false);
      expect(state().months[0].month).toBe(1);
      api.handleKey('PageDown', false);
      expect(state().displayDate).toEqual(d(2024, 2, 29));
      expect(state().focusedDate).toEqual(d(2024, 3, 29));
    });

    it('clamps the target to the bounds', () => {
      const { api, state } = setup({ maxDate: d(2024, 2, 3) });
      api.handleKey('PageDown', true);
      expect(state().focusedDate).toEqual(d(2024, 2, 3));
    });

    it('navigates from a focused outside day', () => {
      const { api, state } = setup();
      api.focus(d(2024, 2, 1));
      api.handleKey('ArrowRight', false);
      expect(state().focusedDate).toEqual(d(2024, 2, 2));
    });

    it('mirrors arrows in RTL', () => {
      const { api, state } = setup({ rtl: true });
      api.handleKey('ArrowRight', false);
      expect(state().focusedDate).toEqual(d(2024, 1, 30));
    });

    it('activates the focused cell of each view', () => {
      const { widget, api, state, onDateSelect } = setup({ view: 'years' });
      api.handleKey('ArrowRight', false);
      expect(api.handleKey('Enter', false)).toBe(true);
      expect([state().view, state().displayDate]).toEqual(['months', d(2025, 1, 31)]);
      api.handleKey('ArrowRight', false);
      api.handleKey(' ', false);
      expect([state().view, state().displayDate]).toEqual(['days', d(2025, 2, 28)]);
      api.handleKey('Enter', false);
      expect(onDateSelect).toHaveBeenCalledWith(d(2025, 2, 28));
      widget.patch({ disabled: true });
      api.handleKey('Enter', false);
      expect(onDateSelect).toHaveBeenCalledTimes(1);
    });

    it('does not navigate while disabled', () => {
      const { api, state, onDisplayDateChange } = setup({ disabled: true });
      api.handleKey('PageDown', false);
      expect(state().displayDate).toEqual(d(2024, 1, 31));
      expect(onDisplayDateChange).not.toHaveBeenCalled();
    });
  });
});
