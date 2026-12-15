import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  type TemplateRef,
  untracked
} from '@angular/core';
import { trackWindow } from '@design-factory/angular/breakpoints';
import { DfButton, DfIconButton } from '@design-factory/angular/button';
import { ɵchevronLeft, ɵchevronRight } from '@design-factory/angular/icon';
import { callWidgetFactoryWithConfig } from '@design-factory/angular/internals';
import {
  createDatepicker,
  type DatepickerDayCell,
  type DatepickerMonthCell,
  type DatepickerYearCell
} from '@design-factory/core/components/datepicker';
import { generateId } from '@design-factory/core/utils/id';
import type { DfDatepickerConfig } from './datepicker.config';
import { useDfDatepickerStyles } from './datepicker.styles';
import { ɵDF_DATEPICKER_PANEL, ɵDF_DATEPICKER_SELECTION, ɵinjectDatepickerLabel } from './datepicker.internal';
import type {
  DfDate,
  DfDateConstraints,
  DfDateRange,
  DfDatepickerDayContext,
  DfDatepickerMonthContext,
  DfDatepickerRangeDayContext,
  DfDatepickerSize,
  DfDatepickerView,
  DfDatepickerWeekday,
  DfDatepickerYearContext,
  DfYearMonth
} from './datepicker.types';

/**
 * Inline calendar rendering days, months and years, with keyboard navigation.
 * Selection belongs to the owner: pass `selectedDates` and react to `dateSelect`, or add a selection directive.
 *
 * @since 23.0
 */
@Component({
  selector: 'df-datepicker',
  exportAs: 'dfDatepicker',
  imports: [DfButton, DfIconButton, NgTemplateOutlet],
  host: {
    class: 'df-datepicker',
    role: 'group',
    '[class.df-datepicker-sm]': `size() === 'sm'`,
    '[class.df-datepicker-lg]': `size() === 'lg'`,
    '[class.df-datepicker-week-numbers]': 'showWeekNumbers()',
    '[class.df-datepicker-disabled]': 'state.disabled()',
    '[style.--df-internal-datepicker-months]': 'columns()',
    '[attr.aria-label]': 'resolvedLabelledBy() ? null : (ariaLabel() ?? label("ariaLabel"))',
    '[attr.aria-labelledby]': 'resolvedLabelledBy() ?? null',
    '[attr.aria-disabled]': 'state.disabled() || null',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)'
  },
  template: `
    <div class="df-datepicker-navigation">
      <button
        dfIconButton
        class="df-datepicker-previous"
        variant="primary"
        appearance="text"
        transparent
        [size]="size()"
        [icon]="previousIcon"
        [disabled]="!canNavigatePrevious()"
        [attr.aria-label]="ariaPreviousLabel() ?? label('ariaPreviousLabel')"
        (click)="previous()"
      ></button>
      @if (view() === 'days') {
        @for (grid of dayGrids(); track $index) {
          <div
            class="df-datepicker-title"
            aria-live="polite"
            [id]="grid.id + '-title'"
            [style.grid-column]="$index + 1"
          >
            @if (zoomable()) {
              <ng-container *ngTemplateOutlet="zoomButtons" />
            } @else {
              {{ grid.title }}
            }
          </div>
        }
      } @else {
        <div class="df-datepicker-title" aria-live="polite" [id]="id + '-title'" [style.grid-column]="1">
          <ng-container *ngTemplateOutlet="zoomButtons" />
        </div>
      }
      <button
        dfIconButton
        class="df-datepicker-next"
        variant="primary"
        appearance="text"
        transparent
        [size]="size()"
        [icon]="nextIcon"
        [disabled]="!canNavigateNext()"
        [attr.aria-label]="ariaNextLabel() ?? label('ariaNextLabel')"
        (click)="next()"
      ></button>
      <span hidden [id]="id + '-choose-month'">{{ ariaChooseMonthLabel() ?? label('ariaChooseMonthLabel') }}</span>
      <span hidden [id]="id + '-choose-year'">{{ ariaChooseYearLabel() ?? label('ariaChooseYearLabel') }}</span>
    </div>

    <ng-template #zoomButtons>
      @if (view() === 'days') {
        <button
          dfButton
          class="df-datepicker-zoom-month"
          appearance="outline"
          variant="primary"
          [size]="size()"
          [disabled]="state.disabled()"
          [attr.aria-describedby]="id + '-choose-month'"
          (click)="zoomToMonths()"
        >
          {{ state.zoomMonthLabel() }}
        </button>
      }
      <button
        dfButton
        class="df-datepicker-zoom-year"
        appearance="outline"
        variant="primary"
        [size]="size()"
        [disabled]="state.disabled()"
        [attr.aria-pressed]="view() === 'years'"
        [attr.aria-describedby]="id + '-choose-year'"
        (click)="zoom(view() === 'years' ? 'days' : 'years')"
      >
        {{ state.zoomYearLabel() }}
      </button>
    </ng-template>

    @switch (view()) {
      @case ('days') {
        @for (grid of dayGrids(); track $index) {
          <div class="df-datepicker-body" (mouseleave)="api.hover(null)">
            <div
              class="df-datepicker-grid df-datepicker-grid-days"
              role="grid"
              [attr.aria-labelledby]="grid.id + '-title'"
              [attr.aria-multiselectable]="state.multiselectable() || null"
            >
              <div class="df-datepicker-row df-datepicker-weekdays" role="row">
                @if (showWeekNumbers()) {
                  <div
                    class="df-datepicker-week-number"
                    role="columnheader"
                    [attr.aria-label]="ariaWeekNumberLabel() ?? label('ariaWeekNumberLabel')"
                  ></div>
                }
                @for (weekday of state.weekdays(); track weekday.day) {
                  <div class="df-datepicker-weekday" role="columnheader" [attr.aria-label]="weekday.long">
                    <span aria-hidden="true">{{ weekday.narrow }}</span>
                  </div>
                }
              </div>
              @for (week of grid.weeks; track $index) {
                <div class="df-datepicker-row" role="row">
                  @if (showWeekNumbers()) {
                    <div class="df-datepicker-week-number" role="rowheader">{{ week.number }}</div>
                  }
                  @for (day of week.days; track $index) {
                    @if (day) {
                      <div
                        class="df-datepicker-cell"
                        role="gridcell"
                        [class.df-datepicker-cell-outside]="day.cell.outside"
                        [class.df-datepicker-cell-in-range]="day.cell.inRange"
                        [class.df-datepicker-cell-range-start]="day.cell.rangeStart"
                        [class.df-datepicker-cell-range-end]="day.cell.rangeEnd"
                        [class.df-datepicker-cell-range-between]="
                          day.cell.inRange && !day.cell.rangeStart && !day.cell.rangeEnd
                        "
                        [class.df-datepicker-cell-range-preview]="day.cell.inPreview"
                        [class.df-datepicker-cell-range-preview-end]="day.cell.previewEnd"
                        [attr.tabindex]="day.cell.tabbable ? 0 : -1"
                        [attr.aria-label]="day.cell.label"
                        [attr.aria-selected]="day.cell.selected"
                        [attr.aria-disabled]="day.cell.disabled || null"
                        [attr.aria-current]="day.cell.today ? 'date' : null"
                        (click)="selectDay(day.context)"
                        (keydown)="onKeydown($event, day.context.month)"
                        (focus)="api.focus(day.cell.date)"
                        (mouseenter)="api.hover(day.cell.disabled ? null : day.cell.date)"
                      >
                        @if (resolvedDayTemplate(); as template) {
                          <ng-container *ngTemplateOutlet="template; context: day.context" />
                        } @else {
                          <span class="df-datepicker-date">{{ day.cell.date.day }}</span>
                        }
                      </div>
                    } @else {
                      <div class="df-datepicker-cell df-datepicker-cell-empty" role="gridcell"></div>
                    }
                  }
                </div>
              }
            </div>
          </div>
        }
      }
      @case ('months') {
        <div class="df-datepicker-body">
          <div class="df-datepicker-grid df-datepicker-grid-months" role="grid" [attr.aria-labelledby]="id + '-title'">
            @for (row of state.monthRows(); track $index) {
              <div class="df-datepicker-row" role="row">
                @for (cell of row; track cell.month) {
                  <div
                    class="df-datepicker-cell"
                    role="gridcell"
                    [attr.tabindex]="cell.tabbable ? 0 : -1"
                    [attr.aria-label]="cell.ariaLabel"
                    [attr.aria-disabled]="cell.disabled || null"
                    [attr.aria-current]="cell.current ? 'date' : null"
                    (click)="chooseMonth(cell.year, cell.month)"
                    (keydown)="onKeydown($event)"
                    (focus)="api.focus({ year: cell.year, month: cell.month, day: 1 })"
                  >
                    @if (monthTemplate(); as template) {
                      <ng-container *ngTemplateOutlet="template; context: monthContext(cell)" />
                    } @else {
                      <span class="df-datepicker-date">{{ cell.label }}</span>
                    }
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }
      @case ('years') {
        <div class="df-datepicker-body">
          <div class="df-datepicker-grid df-datepicker-grid-years" role="grid" [attr.aria-labelledby]="id + '-title'">
            @for (row of state.yearRows(); track $index) {
              <div class="df-datepicker-row" role="row">
                @for (cell of row; track $index) {
                  @if (cell) {
                    <div
                      class="df-datepicker-cell"
                      role="gridcell"
                      [attr.tabindex]="cell.tabbable ? 0 : -1"
                      [attr.aria-disabled]="cell.disabled || null"
                      [attr.aria-current]="cell.current ? 'date' : null"
                      (click)="chooseYear(cell.year)"
                      (keydown)="onKeydown($event)"
                      (focus)="api.focus({ year: cell.year, month: 1, day: 1 })"
                    >
                      @if (yearTemplate(); as template) {
                        <ng-container *ngTemplateOutlet="template; context: yearContext(cell)" />
                      } @else {
                        <span class="df-datepicker-date">{{ cell.label }}</span>
                      }
                    </div>
                  } @else {
                    <div class="df-datepicker-cell df-datepicker-cell-empty" role="gridcell"></div>
                  }
                }
              </div>
            }
          </div>
        </div>
      }
    }
  `
})
export class DfDatepicker {
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly configLabel = ɵinjectDatepickerLabel();
  private readonly locale = inject(LOCALE_ID);
  private readonly wide = trackWindow('sm', true);
  protected readonly id = generateId();
  protected readonly previousIcon = ɵchevronLeft;
  protected readonly nextIcon = ɵchevronRight;

  /** Earliest selectable date, inclusive. */
  readonly minDate = input<DfDate>();
  /** Latest selectable date, inclusive. */
  readonly maxDate = input<DfDate>();
  /**
   * Disables individual dates. `current` is the rendered grid month, which differs from `date` for outside days.
   * Pass a new function to re-evaluate the dates; signals read inside the function are not tracked.
   */
  readonly isDateDisabled = input<DfDateConstraints['isDateDisabled']>();
  /**
   * Dates displayed as selected; ignored when a selection directive is applied.
   * @defaultValue `[]`
   */
  readonly selectedDates = input<readonly DfDate[]>([]);
  /**
   * Disables date activation and built-in navigation.
   * @defaultValue `false`
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Navigation anchor: the first displayed month, the displayed year or the displayed year page, according to `view`.
   * Defaults to today, constrained to the bounds. Updated by navigation.
   */
  readonly displayDate = model<DfDate>();
  /**
   * Displayed view.
   * @defaultValue `'days'`
   */
  readonly view = model<DfDatepickerView>('days');
  /**
   * Density and preferred width. The calendar shrinks to the available width.
   * @defaultValue `'md'`
   */
  readonly size = input<DfDatepickerSize>('md');
  /**
   * First day of the week, ISO numbering (Monday = 1 … Sunday = 7).
   * @defaultValue `1`
   */
  readonly firstDayOfWeek = input<DfDatepickerWeekday>(1);
  /**
   * Shows ISO week numbers in the days view.
   * @defaultValue `false`
   */
  readonly showWeekNumbers = input(false, { transform: booleanAttribute });
  /**
   * Number of months displayed side by side, from 1 to 3. Range calendars show one month below the `sm` breakpoint.
   * When several months are visible, month headings are plain text and zoom is unavailable.
   * @defaultValue `1`
   */
  readonly displayMonths = input(1, { transform: (value: unknown) => numberAttribute(value, 1) });
  /**
   * Shows adjacent days before the first and after the last visible month.
   * Selecting one shifts the calendar by one month.
   * @defaultValue `true`
   */
  readonly showOutsideDays = input(true, { transform: booleanAttribute });
  /** Accessible name of the previous button; defaults to the configured label. */
  readonly ariaPreviousLabel = input<string>();
  /** Accessible name of the next button; defaults to the configured label. */
  readonly ariaNextLabel = input<string>();
  /** Accessible description of the month heading button; defaults to the configured label. */
  readonly ariaChooseMonthLabel = input<string>();
  /** Accessible description of the year heading button; defaults to the configured label. */
  readonly ariaChooseYearLabel = input<string>();
  /** Accessible name of the week number column; defaults to the configured label. */
  readonly ariaWeekNumberLabel = input<string>();
  /** Accessible name of the calendar; ignored when `aria-labelledby` is set. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  /** Id of the element labelling the calendar. */
  // eslint-disable-next-line @angular-eslint/no-input-rename
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  /**
   * Day cell content. The calendar keeps the cell interaction, focus, accessibility and state visuals.
   * The `dayTemplate` of the control owning the calendar takes precedence.
   */
  readonly dayTemplate = input<TemplateRef<DfDatepickerDayContext>>();
  /** Month cell content. The calendar keeps the cell interaction, focus, accessibility and state visuals. */
  readonly monthTemplate = input<TemplateRef<DfDatepickerMonthContext>>();
  /** Year cell content. The calendar keeps the cell interaction, focus, accessibility and state visuals. */
  readonly yearTemplate = input<TemplateRef<DfDatepickerYearContext>>();

  /** An eligible day is chosen with a click, Enter or Space, in the days view. Emits intent only. */
  readonly dateSelect = output<DfDate>();
  /** Eligible day under the pointer, or `null` when the pointer leaves eligible days or the days view. */
  readonly dateHover = output<DfDate | null>();
  /** Focused day cell, including disabled days, or `null` when focus leaves day cells. */
  readonly dateFocus = output<DfDate | null>();

  private readonly panel = inject(ɵDF_DATEPICKER_PANEL, { optional: true });

  /** Selection directive on the same host, resolved lazily to avoid a construction cycle. */
  private readonly selection = computed(
    () =>
      this.injector.get(ɵDF_DATEPICKER_SELECTION, null, { self: true, optional: true }) ?? this.panel?.ɵowner() ?? null
  );
  protected readonly resolvedLabelledBy = computed(() => this.ariaLabelledBy() ?? this.selection()?.labelledBy());
  protected readonly resolvedDayTemplate = computed(() => this.selection()?.dayTemplate?.() ?? this.dayTemplate());

  private readonly widget = callWidgetFactoryWithConfig(createDatepicker, {
    events: {
      onDisplayDateChange: (date) => this.displayDate.set(date),
      onViewChange: (view) => this.view.set(view),
      onValueChange: (value) => this.selection()?.setValue(value),
      onDateSelect: (date) => {
        this.dateSelect.emit(date);
        if (this.panel?.closeOnSelect() && this.isSelectionComplete()) {
          void this.panel.close();
        }
      },
      onDateHover: (date) => this.dateHover.emit(date),
      onDateFocus: (date) => this.dateFocus.emit(date)
    }
  });
  protected readonly state = this.widget.state;
  protected readonly api = this.widget.api;

  private isSelectionComplete(): boolean {
    const selection = this.selection();
    const value = selection?.value();
    return selection?.mode === 'range' ? !!(value as DfDateRange | null)?.end : !!value;
  }

  /** Whether the previous month, year or year page contains an eligible date and navigation is enabled. */
  readonly canNavigatePrevious = this.state.canPrevious;
  /** Whether the next month, year or year page contains an eligible date and navigation is enabled. */
  readonly canNavigateNext = this.state.canNext;
  /** Whether `zoomIn()` changes the view; false while several months are displayed. */
  readonly canZoomIn = this.state.canZoomIn;
  /** Whether `zoomOut()` changes the view; false while several months are displayed. */
  readonly canZoomOut = this.state.canZoomOut;

  protected readonly zoomable = computed(() => this.state.displayMonths() === 1);
  protected readonly columns = computed(() => (this.view() === 'days' ? this.state.months().length : 1));

  protected readonly dayGrids = computed(() => {
    const range = this.state.selectionMode() === 'range';
    return this.state.months().map(({ year, month, label, weeks }) => ({
      id: `${this.id}-${year}-${month}`,
      title: label,
      weeks: weeks.map(({ number, days }) => ({
        number,
        days: days.map((cell) => cell && { cell, context: toDayContext(cell, { year, month }, range) })
      }))
    }));
  });

  constructor() {
    useDfDatepickerStyles();
    effect(() => {
      const selection = this.selection();
      this.widget.patch({
        displayDate: this.displayDate() ?? null,
        view: this.view(),
        selectionMode: selection?.mode ?? 'none',
        value: selection?.value() ?? null,
        rangeEndpoint: selection?.endpoint?.() ?? null,
        selectedDates: this.selectedDates(),
        minDate: selection?.minDate?.() ?? this.minDate() ?? null,
        maxDate: selection?.maxDate?.() ?? this.maxDate() ?? null,
        isDateDisabled: selection?.isDateDisabled?.() ?? this.isDateDisabled() ?? null,
        disabled: this.disabled() || !!selection?.disabled(),
        displayMonths: selection?.mode === 'range' && !this.wide() ? 1 : this.displayMonths(),
        firstDayOfWeek: this.firstDayOfWeek(),
        showOutsideDays: this.showOutsideDays(),
        locale: this.locale
      });
    });
    const panel = this.panel;
    if (panel) {
      // Reposition once per opening, including when a shared panel switches fields.
      effect(() => {
        const { displayDate } = panel.ɵopening();
        untracked(() => {
          if (displayDate) {
            this.api.zoom('days');
            this.api.navigateTo(displayDate);
          }
          this.focusAfterRender();
        });
      });
    }
  }

  /** Shows the previous month, year or year page, according to `view`. Never selects a day. */
  previous(): void {
    this.api.previous();
  }

  /** Shows the next month, year or year page, according to `view`. Never selects a day. */
  next(): void {
    this.api.next();
  }

  /** Shows a view around the current anchor. No-op while several months are displayed. */
  zoom(view: DfDatepickerView): void {
    this.api.zoom(view);
  }

  /** Goes from years to months, or from months to days. */
  zoomIn(): void {
    this.api.zoomIn();
  }

  /** Goes from days to months, or from months to years. */
  zoomOut(): void {
    this.api.zoomOut();
  }

  /** Focuses the tabbable cell of the current view. */
  focus(options?: FocusOptions): void {
    this.element.querySelector<HTMLElement>('.df-datepicker-cell[tabindex="0"]')?.focus(options);
  }

  /**
   * Clears the hovered and focused days driving the range preview.
   * @internal
   */
  ɵresetInteraction(): void {
    this.api.hover(null);
    this.api.focus(null);
  }

  protected label(key: keyof DfDatepickerConfig): string {
    return this.configLabel(key);
  }

  protected monthContext(cell: DatepickerMonthCell): DfDatepickerMonthContext {
    const month = { year: cell.year, month: cell.month };
    return {
      $implicit: month,
      month,
      label: cell.label,
      currentMonth: cell.current,
      disabled: cell.disabled,
      focused: cell.tabbable
    };
  }

  protected yearContext(cell: DatepickerYearCell): DfDatepickerYearContext {
    return {
      $implicit: cell.year,
      year: cell.year,
      label: cell.label,
      currentYear: cell.current,
      disabled: cell.disabled,
      focused: cell.tabbable
    };
  }

  protected zoomToMonths(): void {
    this.zoom('months');
    if (this.view() === 'months') {
      afterNextRender(() => this.element.querySelector<HTMLElement>('.df-datepicker-zoom-year')?.focus(), {
        injector: this.injector
      });
    }
  }

  protected selectDay(day: DfDatepickerDayContext): void {
    const displayDate = this.displayDate();
    this.api.select(day.date, day.month);
    if (this.displayDate() !== displayDate) {
      this.focusAfterRender();
    }
  }

  protected chooseMonth(year: number, month: number): void {
    this.api.chooseMonth(year, month);
    this.focusIfViewChanged('days');
  }

  protected chooseYear(year: number): void {
    this.api.chooseYear(year);
    this.focusIfViewChanged('months');
  }

  protected onFocusIn(event: FocusEvent): void {
    if (!(event.target as HTMLElement).matches('.df-datepicker-grid-days .df-datepicker-cell')) {
      this.api.focus(null);
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.element.contains(event.relatedTarget as Node | null)) {
      this.api.focus(null);
    }
  }

  protected onKeydown(event: KeyboardEvent, gridMonth?: DfYearMonth): void {
    this.widget.patch({ rtl: getComputedStyle(this.element).direction === 'rtl' });
    const view = this.view();
    const displayDate = this.displayDate();
    if (!this.api.handleKey(event.key, event.shiftKey, gridMonth)) {
      return;
    }
    event.preventDefault();
    // Outside days move to a new cell when their month comes into view.
    const activation = event.key === 'Enter' || event.key === ' ';
    if (!activation || this.view() !== view || this.displayDate() !== displayDate) {
      this.focusAfterRender();
    }
  }

  private focusIfViewChanged(view: DfDatepickerView): void {
    if (this.view() === view) {
      this.focusAfterRender();
    }
  }

  private focusAfterRender(): void {
    afterNextRender(() => this.focus(), { injector: this.injector });
  }
}

function toDayContext(
  cell: DatepickerDayCell,
  month: { year: number; month: number },
  range: boolean
): DfDatepickerDayContext | DfDatepickerRangeDayContext {
  const { date, outside, disabled, tabbable, today, selected } = cell;
  const context = { $implicit: date, date, month, outsideMonth: outside, disabled, focused: tabbable, today, selected };
  if (!range) {
    return context;
  }
  const { rangeStart, rangeEnd, inRange, inPreview } = cell;
  return { ...context, rangeStart, rangeEnd, inRange, inPreview };
}
