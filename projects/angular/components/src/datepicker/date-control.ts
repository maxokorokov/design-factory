import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  type ModelSignal,
  numberAttribute,
  output,
  type TemplateRef,
  untracked,
  viewChild
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { ɵcalendar } from '@design-factory/angular/icon';
import { DfSizeableFormFieldControl } from '@design-factory/angular/form-field';
import type { DfPopoverPlacementArray } from '@design-factory/angular/popover';
import { getDatepickerTextAdapter, type DatepickerValue } from '@design-factory/core/components/datepicker';
import { DfDatepicker } from './datepicker';
import { useDfDateInputStyles } from './datepicker.styles';
import {
  DfDatepickerFooter,
  DfDatepickerHeader,
  DfDatepickerPanel,
  type DfDatepickerOpenOptions,
  type DfDatepickerPanelTemplateContext
} from './datepicker-panel';
import { ɵinjectDatepickerLabel, ɵisSameDate, type ɵDfDatepickerSelection } from './datepicker.internal';
import type {
  DfDate,
  DfDateConstraints,
  DfDatepickerMonthContext,
  DfDatepickerWeekday,
  DfDatepickerYearContext,
  DfDateTextAdapter,
  DfDateTextFormat
} from './datepicker.types';

export const ɵDF_DATE_CONTROL_IMPORTS = [
  DfDatepicker,
  DfDatepickerFooter,
  DfDatepickerHeader,
  DfDatepickerPanel,
  NgTemplateOutlet
] as const;

/**
 * Text input with a calendar button and a generated or external panel, shared by the date input controls.
 * @internal
 */
@Directive({
  host: {
    '[attr.aria-describedby]': 'null',
    '(focusout)': 'onFocusout($event)'
  }
})
export abstract class ɵDfDateControl<T extends DatepickerValue>
  extends DfSizeableFormFieldControl
  implements FormValueControl<T>
{
  abstract readonly value: ModelSignal<T>;

  constructor() {
    super();
    useDfDateInputStyles();
    effect(() => {
      if ((this.disabled() || this.readonly()) && untracked(() => this.isOpen())) {
        void this.closePanel();
      }
    });
  }

  /** Earliest selectable date. */
  readonly minDate = input<DfDate>();
  /** Latest selectable date. */
  readonly maxDate = input<DfDate>();
  /** Returns `true` for dates that cannot be selected; `current` is omitted when validating the value. */
  readonly isDateDisabled = input<DfDateConstraints['isDateDisabled']>();
  /**
   * If `true`, the text and calendar button are disabled.
   * @defaultValue `false`
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * If `true`, the text input is read-only and the calendar cannot be opened.
   * @defaultValue `false`
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  /**
   * Omit to generate a panel and calendar configured by this control.
   *
   * For an external panel, put a bare `df-datepicker` in its template. Configure placement and content on the
   * panel, and layout and month/year templates on the calendar. The opening control supplies the value and
   * overrides each calendar constraint and the day template when set.
   */
  readonly picker = input<DfDatepickerPanel>();
  /**
   * Text format: a built-in format name or a custom adapter.
   * @defaultValue `'iso'`
   */
  readonly textAdapter = input<DfDateTextFormat | DfDateTextAdapter>('iso');

  /**
   * First day of the week of the generated calendar, from `1` (Monday) to `7` (Sunday).
   * @defaultValue `1`
   */
  readonly firstDayOfWeek = input<DfDatepickerWeekday>(1);
  /**
   * Shows ISO week numbers in the generated calendar.
   * @defaultValue `false`
   */
  readonly showWeekNumbers = input(false, { transform: booleanAttribute });
  /**
   * Number of months displayed side by side in the generated calendar, from 1 to 3.
   * @defaultValue `1`
   */
  readonly displayMonths = input(1, { transform: (value: unknown) => numberAttribute(value, 1) });
  /**
   * Shows adjacent days before the first and after the last visible month in the generated calendar.
   * @defaultValue `true`
   */
  readonly showOutsideDays = input(true, { transform: booleanAttribute });
  /** Month cell template of the generated calendar. */
  readonly monthTemplate = input<TemplateRef<DfDatepickerMonthContext>>();
  /** Year cell template of the generated calendar. */
  readonly yearTemplate = input<TemplateRef<DfDatepickerYearContext>>();
  /** Header content of the generated panel. */
  readonly headerTemplate = input<TemplateRef<DfDatepickerPanelTemplateContext>>();
  /** Footer content of the generated panel. */
  readonly footerTemplate = input<TemplateRef<DfDatepickerPanelTemplateContext>>();
  /**
   * Popover placement preferences of the generated panel.
   * @defaultValue `'bottom-start top-start bottom-end top-end'`
   */
  readonly placement = input<DfPopoverPlacementArray>('bottom-start top-start bottom-end top-end');
  /** Accessible name of the calendar button; defaults to the configured label. */
  readonly ariaOpenCalendarLabel = input<string>();

  /** Emitted when focus leaves the control. Angular forms use it to mark the control as touched. */
  readonly touch = output<void>();

  protected readonly calendarIcon = ɵcalendar;
  protected readonly element: HTMLElement = inject(ElementRef).nativeElement;
  private readonly configLabel = ɵinjectDatepickerLabel();
  protected readonly calendarLabel = computed(() => this.configLabel('ariaLabel'));
  protected readonly openCalendarLabel = computed(
    () => this.ariaOpenCalendarLabel() ?? this.configLabel('ariaOpenCalendarLabel')
  );
  protected readonly startLabelDefault = computed(() => this.configLabel('startLabel'));
  protected readonly endLabelDefault = computed(() => this.configLabel('endLabel'));
  protected readonly adapter = computed(() => {
    const adapter = this.textAdapter();
    return typeof adapter === 'string' ? getDatepickerTextAdapter(adapter) : adapter;
  });

  private readonly group = viewChild<ElementRef<HTMLElement>>('group');
  private readonly button = viewChild('button', { read: ElementRef<HTMLElement> });
  private readonly generatedPanel = viewChild(DfDatepickerPanel);
  protected readonly panel = computed(() => this.picker() ?? this.generatedPanel());
  protected abstract readonly selection: ɵDfDatepickerSelection;

  /** Whether the panel is open for this control. */
  protected readonly isOpen = computed(() => {
    const panel = this.panel();
    return !!panel?.opened() && panel.ɵowner() === this.selection;
  });

  protected readonly closePanel = (): Promise<void> => this.panel()?.close() ?? Promise.resolve();

  /** Focuses the text input. */
  abstract focus(options?: FocusOptions): void;

  /** Discards the text being typed and shows the current value. */
  abstract reset(): void;

  /** Writes the empty value of the control. */
  abstract clear(): void;

  /** Called when focus leaves the control and its panel. */
  protected onLeave(): void {
    this.touch.emit();
  }

  protected createSelection(
    mode: ɵDfDatepickerSelection['mode'],
    extra: Pick<ɵDfDatepickerSelection, 'setValue' | 'dayTemplate' | 'endpoint'>
  ): ɵDfDatepickerSelection {
    return {
      mode,
      value: this.value,
      minDate: this.minDate,
      maxDate: this.maxDate,
      isDateDisabled: this.isDateDisabled,
      disabled: computed(() => this.disabled() || this.readonly()),
      labelledBy: this.associatedLabelId,
      ...extra
    };
  }

  protected openPanel(
    options: Partial<DfDatepickerOpenOptions>,
    initialDate: DfDate | null,
    field: this | ɵDfDateControl<DfDate | null> = this
  ): Promise<void> {
    const panel = this.panel();
    const anchor = options.anchor ?? field.group()?.nativeElement;
    if (this.disabled() || this.readonly() || !panel || !anchor) {
      return Promise.resolve();
    }
    panel.ɵowner.set(this.selection);
    const now = new Date();
    return panel.open({
      anchor,
      trigger: options.trigger ?? field.button()?.nativeElement,
      returnFocus: options.returnFocus,
      displayDate: options.displayDate ??
        initialDate ?? { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }
    });
  }

  /** Returns `null` for empty text, `undefined` for invalid text, and `current` when the text denotes it. */
  protected parseText(text: string, current: DfDate | null): DfDate | null | undefined {
    if (!text.trim()) {
      return null;
    }
    const date = this.adapter().parse(text);
    if (!date) {
      return undefined;
    }
    return ɵisSameDate(date, current) ? current : date;
  }

  protected onFocusout(event: FocusEvent): void {
    const target = event.relatedTarget as Element | null;
    if (this.element.contains(target) || (this.isOpen() && target?.closest('.df-datepicker-panel'))) {
      return;
    }
    this.onLeave();
  }
}
