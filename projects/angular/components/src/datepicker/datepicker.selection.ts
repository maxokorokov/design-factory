import { booleanAttribute, Directive, ElementRef, inject, input, model, type ModelSignal, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { DfFormFieldControl } from '@design-factory/angular/form-field';
import type { DatepickerValue } from '@design-factory/core/components/datepicker';
import { DfDatepicker } from './datepicker';
import { ɵDF_DATEPICKER_SELECTION, type ɵDfDatepickerSelection } from './datepicker.internal';
import type { DfDate, DfDateRange } from './datepicker.types';

/**
 * Shared value-control behavior of the inline selection directives. The calendar applies the selection rules.
 * @internal
 */
@Directive({
  host: {
    '[attr.id]': 'id()',
    '[attr.aria-describedby]': 'ariaDescribedByApplied()',
    '(focusout)': 'onFocusout($event)'
  }
})
export abstract class DfDateSelectionBase<T extends DatepickerValue>
  extends DfFormFieldControl
  implements FormValueControl<T>
{
  abstract readonly value: ModelSignal<T>;

  /**
   * If `true`, the calendar cannot be navigated or selected.
   *
   * @defaultValue `false`
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Emitted when focus leaves the calendar. Angular forms use it to mark the control as touched. */
  readonly touch = output<void>();

  private readonly datepicker = inject(DfDatepicker, { self: true });
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  /** Writes the empty value of the control. */
  abstract clear(): void;

  /** Clears transient interaction state, such as the range preview, without changing the value. */
  reset(): void {
    this.datepicker.ɵresetInteraction();
  }

  /** Focuses the calendar's current focus target. */
  focus(options?: FocusOptions): void {
    this.datepicker.focus(options);
  }

  protected createSelection(mode: ɵDfDatepickerSelection['mode']): ɵDfDatepickerSelection {
    return {
      mode,
      value: this.value,
      setValue: (value) => this.value.set(value as T),
      disabled: this.disabled,
      labelledBy: this.associatedLabelId
    };
  }

  protected onFocusout(event: FocusEvent): void {
    if (!this.element.contains(event.relatedTarget as Node | null)) {
      this.touch.emit();
    }
  }
}

/**
 * Selects one date in an inline calendar and exposes it as a form value.
 *
 * Activating a day replaces the value; activating the selected day keeps it.
 *
 * @since 23.0
 */
@Directive({
  selector: 'df-datepicker[dfSingleDate]',
  exportAs: 'dfSingleDate',
  providers: [
    { provide: DfFormFieldControl, useExisting: DfSingleDateSelection },
    { provide: ɵDF_DATEPICKER_SELECTION, useFactory: () => inject(DfSingleDateSelection, { self: true }).ɵselection }
  ]
})
export class DfSingleDateSelection extends DfDateSelectionBase<DfDate | null> {
  /**
   * Selected date. Supports two-way binding with `[(value)]` and Signal Forms.
   *
   * @defaultValue `null`
   */
  readonly value = model<DfDate | null>(null);

  /** @internal */
  readonly ɵselection = this.createSelection('single');

  clear(): void {
    this.value.set(null);
  }
}

/**
 * Selects a date range in an inline calendar and exposes it as a form value.
 *
 * The first activation starts a range, the second one completes it. Activating a day before the start, or any day
 * once the range is complete, starts a new range. Hovering or focusing a day previews the range being chosen.
 *
 * @since 23.0
 */
@Directive({
  selector: 'df-datepicker[dfDateRange]',
  exportAs: 'dfDateRange',
  providers: [
    { provide: DfFormFieldControl, useExisting: DfDateRangeSelection },
    { provide: ɵDF_DATEPICKER_SELECTION, useFactory: () => inject(DfDateRangeSelection, { self: true }).ɵselection }
  ]
})
export class DfDateRangeSelection extends DfDateSelectionBase<DfDateRange> {
  /**
   * Selected range with inclusive endpoints. Supports two-way binding with `[(value)]` and Signal Forms.
   *
   * @defaultValue `{ start: null, end: null }`
   */
  readonly value = model<DfDateRange>({ start: null, end: null });

  /** @internal */
  readonly ɵselection = this.createSelection('range');

  clear(): void {
    this.value.set({ start: null, end: null });
  }
}
