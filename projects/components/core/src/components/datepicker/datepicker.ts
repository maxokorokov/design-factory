import type { ReadableSignal } from '@amadeus-it-group/tansu';
import { computed, writable } from '@amadeus-it-group/tansu';
import type { ConfigValidator, PropsConfig, Widget, WidgetFactory } from '../../types';
import { noop } from '../../utils/func';
import { allowNull, isArray, isFunction } from '../../utils/internal/checks';
import { bindableProp, stateStores, writablesForProps } from '../../utils/stores';
import { createWidgetFactory } from '../../utils/widget';
import {
  createTypeEnum,
  testToNormalizeValue,
  typeBoolean,
  typeFunction,
  typeNumber,
  typeString
} from '../../utils/writables';
import {
  addMonths,
  clampDate,
  compareYearMonth,
  createDate,
  daysInMonth,
  getToday,
  isSameDate,
  isValidDate,
  MAX_YEAR,
  MIN_YEAR
} from './date';
import { createDatepickerFormat } from './format';
import {
  buildMonth,
  chunk,
  DOMAIN_END,
  DOMAIN_START,
  getAdjacentPeriod,
  getYearPage,
  getYearPageStart,
  hasEligibleDate,
  isDateEligible,
  isMonthEligible,
  isYearEligible,
  YEARS_PER_PAGE,
  type DateEligibility,
  type GridDay
} from './grid';
import { getKeyTarget } from './keyboard';
import { getPreviewEnd, getRangeFlags, NO_RANGE_FLAGS, selectRangeDate } from './range';
import type {
  DatepickerDate,
  DatepickerDateConstraints,
  DatepickerDateDisabled,
  DatepickerDateRange,
  DatepickerDayCell,
  DatepickerMonth,
  DatepickerMonthCell,
  DatepickerRangeEndpoint,
  DatepickerSelectionMode,
  DatepickerValue,
  DatepickerView,
  DatepickerWeekday,
  DatepickerWeekdayLabel,
  DatepickerYearCell,
  DatepickerYearMonth
} from './types';

interface DatepickerCommonPropsAndState {
  /**
   * Displayed view.
   *
   * @defaultValue `'days'`
   */
  view: DatepickerView;
  /**
   * Selected value: a date (or `null`) in `single` mode, a range in `range` mode. Ignored in `none` mode.
   *
   * @defaultValue `null`
   */
  value: DatepickerValue;
  /**
   * Disables date activation and built-in navigation.
   *
   * @defaultValue `false`
   */
  disabled: boolean;
  /**
   * Selection rules applied by `select()`.
   *
   * @defaultValue `'none'`
   */
  selectionMode: DatepickerSelectionMode;
}

/**
 * Properties of the datepicker widget.
 */
const MAX_DISPLAY_MONTHS = 3;

export interface DatepickerProps extends DatepickerCommonPropsAndState {
  /**
   * Navigation anchor: the first displayed month, the displayed year or the displayed year page, according to `view`.
   * When `null`, the first selected date is displayed until the first selection, else today constrained to the bounds.
   *
   * @defaultValue `null`
   */
  displayDate: DatepickerDate | null;
  /**
   * Dates displayed as selected in `none` mode, when the selection is owned outside the calendar.
   *
   * @defaultValue `[]`
   */
  selectedDates: readonly DatepickerDate[];
  /**
   * Earliest selectable date, inclusive.
   *
   * @defaultValue `null`
   */
  minDate: DatepickerDate | null;
  /**
   * Latest selectable date, inclusive.
   *
   * @defaultValue `null`
   */
  maxDate: DatepickerDate | null;
  /**
   * Disables individual dates. Must be pure: pass a new function to update the disabled dates.
   *
   * @defaultValue `null`
   */
  isDateDisabled: DatepickerDateDisabled | null;
  /**
   * Range endpoint edited by a range input, in `range` mode. An activated day replaces this endpoint while the range
   * stays ordered, otherwise it starts a new range. `null` applies the default range rules.
   *
   * @defaultValue `null`
   */
  rangeEndpoint: DatepickerRangeEndpoint | null;
  /**
   * Number of months displayed side by side in the days view, from 1 to 3. Above 1, zoom is unavailable.
   *
   * @defaultValue `1`
   */
  displayMonths: number;
  /**
   * First day of the week, ISO numbering (Monday = 1 … Sunday = 7).
   *
   * @defaultValue `1`
   */
  firstDayOfWeek: DatepickerWeekday;
  /**
   * Shows adjacent days before the first and after the last visible month. Hidden cells are `null`.
   *
   * @defaultValue `true`
   */
  showOutsideDays: boolean;
  /**
   * BCP 47 locale of the generated labels.
   *
   * @defaultValue `'en-US'`
   */
  locale: string;
  /**
   * Mirrors horizontal arrow keys.
   *
   * @defaultValue `false`
   */
  rtl: boolean;
  /**
   * Today's date; `null` uses the local date.
   *
   * @defaultValue `null`
   */
  today: DatepickerDate | null;
  /**
   * Called when navigation changes the anchor.
   *
   * @param date - new anchor
   *
   * @defaultValue
   * ```ts
   * () => {}
   * ```
   */
  onDisplayDateChange: (date: DatepickerDate) => void;
  /**
   * Called when the view changes.
   *
   * @param view - new view
   *
   * @defaultValue
   * ```ts
   * () => {}
   * ```
   */
  onViewChange: (view: DatepickerView) => void;
  /**
   * Called when a selection changes the value.
   *
   * @param value - new value
   *
   * @defaultValue
   * ```ts
   * () => {}
   * ```
   */
  onValueChange: (value: DatepickerValue) => void;
  /**
   * Called when an eligible day is activated, in every selection mode, after the value is updated.
   *
   * @param date - activated day
   *
   * @defaultValue
   * ```ts
   * () => {}
   * ```
   */
  onDateSelect: (date: DatepickerDate) => void;
  /**
   * Called with the eligible day under the pointer, or `null` when the pointer leaves eligible days.
   *
   * @param date - hovered day
   *
   * @defaultValue
   * ```ts
   * () => {}
   * ```
   */
  onDateHover: (date: DatepickerDate | null) => void;
  /**
   * Called with the focused day, including disabled days, or `null` when focus leaves day cells.
   *
   * @param date - focused day
   *
   * @defaultValue
   * ```ts
   * () => {}
   * ```
   */
  onDateFocus: (date: DatepickerDate | null) => void;
}

/**
 * State of the datepicker widget.
 */
export interface DatepickerState extends DatepickerCommonPropsAndState {
  /** Resolved navigation anchor. */
  displayDate: DatepickerDate;
  /** Number of displayed months, from 1 to 3. */
  displayMonths: number;
  /** Long name of the anchor month, e.g. `'March'`. */
  zoomMonthLabel: string;
  /** Anchor year, or the year page in the years view, e.g. `'2016 – 2027'`. */
  zoomYearLabel: string;
  /** Column headers of the days view, starting with `firstDayOfWeek`. */
  weekdays: DatepickerWeekdayLabel[];
  /** Displayed months; empty outside the days view. */
  months: DatepickerMonth[];
  /** Month cells in rows of 3; empty outside the months view. */
  monthRows: DatepickerMonthCell[][];
  /** Year cells in rows of 3, `null` outside the supported domain; empty outside the years view. */
  yearRows: (DatepickerYearCell | null)[][];
  /** The previous month, year or year page contains an eligible date and navigation is enabled. */
  canPrevious: boolean;
  /** The next month, year or year page contains an eligible date and navigation is enabled. */
  canNext: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  /** Roving focus target of the current view. */
  focusedDate: DatepickerDate;
  /** Eligible in-month day under the pointer in the days view. */
  hoveredDate: DatepickerDate | null;
  /** Several cells of one grid can be selected (`range` mode). */
  multiselectable: boolean;
}

/**
 * Api of the datepicker widget. Cell event handlers call it; DOM focus stays the framework's job.
 */
export interface DatepickerApi {
  /** Shows the previous month, year or year page, according to `view`. */
  previous(): void;
  /** Shows the next month, year or year page, according to `view`. */
  next(): void;
  /** Shows a view around the anchor. No-op while disabled or several months are displayed. */
  zoom(view: DatepickerView): void;
  /** Goes from years to months, or from months to days. */
  zoomIn(): void;
  /** Goes from days to months, or from months to years. */
  zoomOut(): void;
  /** Month cell activation: moves the anchor to an eligible month, clamping day overflow, and opens `days`. */
  chooseMonth(year: number, month: number): void;
  /** Year cell activation: moves the anchor to an eligible year, clamping day overflow, and opens `months`. */
  chooseYear(year: number): void;
  /** Moves the focus target, displaying it if needed; clamped to the bounds. */
  navigateTo(date: DatepickerDate): void;
  /** A cell received focus, or `null` when focus left the cells. */
  focus(date: DatepickerDate | null): void;
  /** The pointer entered a day cell, or `null` when it left them. */
  hover(date: DatepickerDate | null): void;
  /** Activates an eligible day. Pass its rendered grid month to distinguish outside days. */
  select(date: DatepickerDate, gridMonth?: DatepickerYearMonth): void;
  /**
   * Handles a keydown on a cell: activation (Enter, Space) and navigation keys.
   * Pass the rendered grid month to evaluate outside-day eligibility.
   * Returns `true` when handled: the framework prevents the default and focuses the tabbable cell after rendering.
   */
  handleKey(key: string, shiftKey: boolean, gridMonth?: DatepickerYearMonth): boolean;
}

export type DatepickerWidget = Widget<DatepickerProps, DatepickerState, DatepickerApi>;

const defaultConfig: DatepickerProps = {
  displayDate: null,
  view: 'days',
  value: null,
  selectionMode: 'none',
  selectedDates: [],
  minDate: null,
  maxDate: null,
  isDateDisabled: null,
  rangeEndpoint: null,
  disabled: false,
  displayMonths: 1,
  firstDayOfWeek: 1,
  showOutsideDays: true,
  locale: 'en-US',
  rtl: false,
  today: null,
  onDisplayDateChange: noop,
  onViewChange: noop,
  onValueChange: noop,
  onDateSelect: noop,
  onDateHover: noop,
  onDateFocus: noop
};

/**
 * Returns a shallow copy of the default datepicker config.
 * @returns a copy of the default config
 */
export function getDatepickerDefaultConfig(): DatepickerProps {
  return { ...defaultConfig };
}

const validOrNull = (date: DatepickerDate | null | undefined): DatepickerDate | null =>
  isValidDate(date) ? date : null;

const sameDateOrNull = (a: DatepickerDate | null, b: DatepickerDate | null) => a === b || isSameDate(a, b);

/** Invalid dates are ignored, like `null`. */
const typeDateOrNull = {
  normalizeValue: (value: unknown) => validOrNull(value as DatepickerDate | null),
  equal: sameDateOrNull
};

const configValidator: ConfigValidator<DatepickerProps> = {
  displayDate: typeDateOrNull,
  view: createTypeEnum<DatepickerView>(['days', 'months', 'years']),
  value: undefined,
  selectionMode: createTypeEnum<DatepickerSelectionMode>(['none', 'single', 'range']),
  selectedDates: {
    normalizeValue: (value) => (isArray(value) ? value.filter(isValidDate) : []),
    equal: (a, b) => a === b || (a.length === b.length && a.every((date, i) => isSameDate(date, b[i])))
  },
  minDate: typeDateOrNull,
  maxDate: typeDateOrNull,
  isDateDisabled: { normalizeValue: testToNormalizeValue(allowNull(isFunction)), equal: Object.is },
  rangeEndpoint: createTypeEnum<DatepickerRangeEndpoint | null>(['start', 'end', null]),
  disabled: typeBoolean,
  displayMonths: typeNumber,
  firstDayOfWeek: createTypeEnum<DatepickerWeekday>([1, 2, 3, 4, 5, 6, 7]),
  showOutsideDays: typeBoolean,
  locale: typeString,
  rtl: typeBoolean,
  today: typeDateOrNull,
  onDisplayDateChange: typeFunction,
  onViewChange: typeFunction,
  onValueChange: typeFunction,
  onDateSelect: typeFunction,
  onDateHover: typeFunction,
  onDateFocus: typeFunction
};

const EMPTY_RANGE: DatepickerDateRange = { start: null, end: null };

const NAVIGATION_STEP: Record<DatepickerView, number> = { days: 1, months: 12, years: YEARS_PER_PAGE * 12 };

const toYearMonth = ({ year, month }: DatepickerYearMonth): DatepickerYearMonth => ({ year, month });

/**
 * Create a datepicker widget: an inline calendar with days, months and years views, keyboard navigation and
 * optional single-date or range selection.
 *
 * @param config - config of the datepicker, either as a store or as an object containing values or stores.
 * @returns a new datepicker widget instance
 */
export const createDatepicker: WidgetFactory<DatepickerWidget> = createWidgetFactory(
  'datepicker',
  (config?: PropsConfig<DatepickerProps>): DatepickerWidget => {
    const [
      {
        displayDate$: _displayDate$,
        onDisplayDateChange$,
        view$: _view$,
        onViewChange$,
        value$: _value$,
        onValueChange$,
        selectionMode$,
        selectedDates$,
        minDate$,
        maxDate$,
        isDateDisabled$,
        rangeEndpoint$,
        disabled$,
        displayMonths$: _displayMonths$,
        firstDayOfWeek$,
        showOutsideDays$,
        locale$,
        rtl$,
        today$: _today$,
        onDateSelect$,
        onDateHover$,
        onDateFocus$
      },
      patch
    ] = writablesForProps(defaultConfig, config, configValidator);

    const displayDate$ = bindableProp(
      _displayDate$,
      onDisplayDateChange$ as ReadableSignal<(date: DatepickerDate | null) => void>,
      undefined,
      sameDateOrNull
    );
    const view$ = bindableProp(_view$, onViewChange$);
    const value$ = bindableProp(_value$, onValueChange$);

    const displayMonths$ = computed(() =>
      Math.min(MAX_DISPLAY_MONTHS, Math.max(1, Math.trunc(_displayMonths$()) || 1))
    );
    const singleMonth$ = computed(() => displayMonths$() === 1);
    const today$ = computed(() => _today$() ?? getToday());
    const format$ = computed(() => createDatepickerFormat(locale$()));

    const constraints$ = computed<DatepickerDateConstraints>(() => ({
      minDate: minDate$() ?? undefined,
      maxDate: maxDate$() ?? undefined,
      isDateDisabled: isDateDisabled$() ?? undefined
    }));
    const isEligible: DateEligibility = (date, current) =>
      !disabled$() && isDateEligible(date, constraints$(), current);

    const singleValue$ = computed(() =>
      selectionMode$() === 'single' ? validOrNull(value$() as DatepickerDate) : null
    );
    const range$ = computed((): DatepickerDateRange => {
      const range = selectionMode$() === 'range' ? (value$() as DatepickerDateRange | null) : null;
      return range ? { start: validOrNull(range.start), end: validOrNull(range.end) } : EMPTY_RANGE;
    });
    const selectedList$ = computed((): readonly DatepickerDate[] => {
      switch (selectionMode$()) {
        case 'none':
          return selectedDates$();
        case 'single':
          return singleValue$() ? [singleValue$()!] : [];
        case 'range':
          return [range$().start, range$().end].filter((date) => !!date);
      }
    });

    /** Keep the first visible month stable when selecting within the displayed months. */
    const frozenAnchor$ = writable<DatepickerDate | null>(null);
    const anchor$ = computed(
      () =>
        displayDate$() ??
        frozenAnchor$() ??
        clampDate(selectedList$()[0] ?? today$(), minDate$() ?? undefined, maxDate$() ?? undefined),
      { equal: isSameDate }
    );

    const displayedMonths$ = computed(() => {
      const first = createDate(anchor$().year, anchor$().month, 1);
      const months: DatepickerYearMonth[] = [];
      for (let i = 0; i < displayMonths$(); i++) {
        const month = addMonths(first, i);
        if (month.year > MAX_YEAR || (i > 0 && compareYearMonth(month, months[i - 1]) <= 0)) {
          break;
        }
        months.push(toYearMonth(month));
      }
      return months;
    });

    const isDisplayed = (date: DatepickerDate) => {
      switch (view$()) {
        case 'days':
          return displayedMonths$().some((month) => compareYearMonth(month, date) === 0);
        case 'months':
          return date.year === anchor$().year;
        case 'years':
          return getYearPageStart(date.year) === getYearPageStart(anchor$().year);
      }
    };

    // Grid eligibility is computed apart from focus and selection, which change more often.
    const gridMonths$ = computed(() => {
      if (view$() !== 'days') {
        return [];
      }
      const firstDayOfWeek = firstDayOfWeek$();
      const showOutsideDays = showOutsideDays$();
      return displayedMonths$().map((month, index, months) =>
        buildMonth(
          month,
          {
            firstDayOfWeek,
            showPreviousDays: showOutsideDays && index === 0,
            showNextDays: showOutsideDays && index === months.length - 1
          },
          isEligible
        )
      );
    });
    const monthsDisabled$ = computed(() => {
      const year = anchor$().year;
      return view$() === 'months'
        ? Array.from({ length: 12 }, (_, i) => !isMonthEligible({ year, month: i + 1 }, constraints$(), isEligible))
        : [];
    });
    const yearsDisabled$ = computed(() =>
      view$() === 'years'
        ? getYearPage(anchor$().year).map((year) => year === null || !isYearEligible(year, constraints$(), isEligible))
        : []
    );

    /** Last focused cell date; the focus target falls back to the anchor while it is not displayed. */
    const lastFocusedDate$ = writable<DatepickerDate | null>(null);
    const focusedDate$ = computed(
      () => {
        const date = lastFocusedDate$();
        return date && isDisplayed(date) ? date : anchor$();
      },
      { equal: isSameDate }
    );
    /** Day cell that currently has DOM focus. */
    const activeDay$ = writable<DatepickerDate | null>(null, { equal: sameDateOrNull });

    const hoverTarget$ = writable<DatepickerDate | null>(null, { equal: sameDateOrNull });
    const hoveredDate$ = computed(
      () => {
        const date = hoverTarget$();
        return date && view$() === 'days' && isDisplayed(date) && isEligible(date, toYearMonth(date)) ? date : null;
      },
      { equal: sameDateOrNull }
    );

    const weekdays$ = computed(() => {
      const format = format$();
      return Array.from({ length: 7 }, (_, i): DatepickerWeekdayLabel => {
        const day = (((firstDayOfWeek$() - 1 + i) % 7) + 1) as DatepickerWeekday;
        return { day, narrow: format.narrowWeekday(day), long: format.longWeekday(day) };
      });
    });

    const months$ = computed(() => {
      const format = format$();
      const today = today$();
      const target = focusedDate$();
      const selected = selectedList$();
      const rangeMode = selectionMode$() === 'range';
      const range = range$();
      const previewEnd = rangeMode ? getPreviewEnd(range, hoveredDate$() ?? activeDay$(), rangeEndpoint$()) : null;
      const toCell = ({ date, outside, disabled }: GridDay): DatepickerDayCell => ({
        date,
        label: format.fullDate(date),
        outside,
        today: isSameDate(date, today),
        disabled,
        selected: selected.some((selectedDate) => isSameDate(date, selectedDate)),
        tabbable: !outside && isSameDate(date, target),
        ...(rangeMode ? getRangeFlags(date, range, previewEnd) : NO_RANGE_FLAGS),
        previewEnd: isSameDate(date, previewEnd)
      });
      return gridMonths$().map(({ month, weeks }): DatepickerMonth => ({
        ...month,
        label: format.monthYear(month),
        weeks: weeks.map(({ number, days }) => ({ number, days: days.map((day) => day && toCell(day)) }))
      }));
    });

    const monthRows$ = computed(() => {
      const format = format$();
      const { year } = anchor$();
      const today = today$();
      const target = focusedDate$();
      const cells = monthsDisabled$().map((disabled, i): DatepickerMonthCell => {
        const month = { year, month: i + 1 };
        return {
          ...month,
          label: format.shortMonth(month),
          ariaLabel: format.monthYear(month),
          disabled,
          current: compareYearMonth(month, today) === 0,
          tabbable: compareYearMonth(month, target) === 0
        };
      });
      return chunk(cells, 3);
    });

    const yearRows$ = computed(() => {
      const today = today$();
      const target = focusedDate$();
      const disabled = yearsDisabled$();
      const cells = getYearPage(anchor$().year).map((year, i): DatepickerYearCell | null =>
        year === null || disabled.length === 0
          ? null
          : {
              year,
              label: `${year}`,
              disabled: disabled[i],
              current: year === today.year,
              tabbable: year === target.year
            }
      );
      return disabled.length ? chunk(cells, 3) : [];
    });

    const zoomMonthLabel$ = computed(() => format$().month(anchor$()));
    const zoomYearLabel$ = computed(() => {
      const { year } = anchor$();
      if (view$() !== 'years') {
        return `${year}`;
      }
      const start = getYearPageStart(year);
      return `${Math.max(MIN_YEAR, start)} – ${Math.min(MAX_YEAR, start + YEARS_PER_PAGE - 1)}`;
    });

    const canNavigate = (direction: 1 | -1) =>
      computed(() => {
        if (disabled$()) {
          return false;
        }
        const [start, end] = getAdjacentPeriod(anchor$(), view$(), displayMonths$(), direction);
        return hasEligibleDate(start, end, constraints$());
      });
    const canPrevious$ = canNavigate(-1);
    const canNext$ = canNavigate(1);
    const canZoomIn$ = computed(() => !disabled$() && singleMonth$() && view$() !== 'days');
    const canZoomOut$ = computed(() => !disabled$() && singleMonth$() && view$() !== 'years');
    const multiselectable$ = computed(() => selectionMode$() === 'range');

    const setAnchor = (date: DatepickerDate) => {
      const inDomain = clampDate(date, DOMAIN_START, DOMAIN_END);
      displayDate$.set(clampDate(inDomain, minDate$() ?? undefined, maxDate$() ?? undefined));
    };

    const navigate = (direction: 1 | -1) => {
      if ((direction > 0 ? canNext$ : canPrevious$)()) {
        setAnchor(addMonths(anchor$(), direction * NAVIGATION_STEP[view$()]));
      }
    };

    let lastHover: DatepickerDate | null = null;
    let lastFocus: DatepickerDate | null = null;

    const api: DatepickerApi = {
      previous: () => navigate(-1),
      next: () => navigate(1),
      zoom: (view) => {
        if (!disabled$() && singleMonth$()) {
          view$.set(view);
        }
      },
      zoomIn: () => {
        if (canZoomIn$()) {
          view$.set(view$() === 'years' ? 'months' : 'days');
        }
      },
      zoomOut: () => {
        if (canZoomOut$()) {
          view$.set(view$() === 'days' ? 'months' : 'years');
        }
      },
      chooseMonth: (year, month) => {
        if (isMonthEligible({ year, month }, constraints$(), isEligible)) {
          setAnchor(createDate(year, month, Math.min(anchor$().day, daysInMonth(year, month))));
          lastFocusedDate$.set(null);
          view$.set('days');
        }
      },
      chooseYear: (year) => {
        if (isYearEligible(year, constraints$(), isEligible)) {
          const { month, day } = anchor$();
          setAnchor(createDate(year, month, Math.min(day, daysInMonth(year, month))));
          lastFocusedDate$.set(null);
          view$.set('months');
        }
      },
      navigateTo: (date) => {
        const inDomain = clampDate(date, DOMAIN_START, DOMAIN_END);
        const target = clampDate(inDomain, minDate$() ?? undefined, maxDate$() ?? undefined);
        if (!isDisplayed(target)) {
          if (disabled$()) {
            return;
          }
          const months = displayedMonths$();
          const beyondFirst = view$() === 'days' && compareYearMonth(target, months[0]) > 0;
          setAnchor(beyondFirst ? addMonths(target, -(months.length - 1)) : target);
        }
        lastFocusedDate$.set(target);
      },
      focus: (date) => {
        if (date) {
          lastFocusedDate$.set(date);
        }
        const active = date && view$() === 'days' ? date : null;
        activeDay$.set(active);
        if (!sameDateOrNull(active, lastFocus)) {
          lastFocus = active;
          onDateFocus$()(active);
        }
      },
      hover: (date) => {
        hoverTarget$.set(date);
        const hovered = hoveredDate$();
        if (!sameDateOrNull(hovered, lastHover)) {
          lastHover = hovered;
          onDateHover$()(hovered);
        }
      },
      select: (date, gridMonth) => {
        if (!isValidDate(date) || !isEligible(date, gridMonth ?? toYearMonth(date))) {
          return;
        }
        if (view$() === 'days' && !isDisplayed(date)) {
          api.navigateTo(date);
        } else if (!displayDate$() && !frozenAnchor$()) {
          frozenAnchor$.set(anchor$());
        }
        const mode = selectionMode$();
        if (mode === 'single' && !isSameDate(date, singleValue$())) {
          value$.set(date);
        } else if (mode === 'range') {
          value$.set(selectRangeDate(range$(), date, rangeEndpoint$()));
        }
        onDateSelect$()(date);
      },
      handleKey: (key, shiftKey, gridMonth) => {
        // A focused outside day is not the focus target but remains the keyboard origin.
        const current = lastFocusedDate$() ?? focusedDate$();
        if (key === 'Enter' || key === ' ') {
          const view = view$();
          if (view === 'days') {
            if (!gridMonth && !isDisplayed(current)) {
              const months = displayedMonths$();
              gridMonth = compareYearMonth(current, months[0]) < 0 ? months[0] : months.at(-1);
            }
            api.select(current, gridMonth);
          } else if (view === 'months') {
            api.chooseMonth(current.year, current.month);
          } else {
            api.chooseYear(current.year);
          }
          return true;
        }
        const target = getKeyTarget(key, shiftKey, current, {
          view: view$(),
          firstDayOfWeek: firstDayOfWeek$(),
          rtl: rtl$(),
          minDate: minDate$(),
          maxDate: maxDate$()
        });
        if (!target) {
          return false;
        }
        api.navigateTo(target);
        return true;
      }
    };

    return {
      ...stateStores({
        view$,
        value$,
        disabled$,
        selectionMode$,
        displayDate$: anchor$,
        displayMonths$,
        zoomMonthLabel$,
        zoomYearLabel$,
        weekdays$,
        months$,
        monthRows$,
        yearRows$,
        canPrevious$,
        canNext$,
        canZoomIn$,
        canZoomOut$,
        focusedDate$,
        hoveredDate$,
        multiselectable$
      }),
      patch,
      api,
      directives: {}
    };
  }
);
