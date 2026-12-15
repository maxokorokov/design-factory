import {
  Component,
  computed,
  ElementRef,
  inject,
  InjectionToken,
  input,
  model,
  type TemplateRef,
  untracked,
  viewChild
} from '@angular/core';
import { transformedValue } from '@angular/forms/signals';
import { DfIconButton } from '@design-factory/angular/button';
import { DfFormFieldControl } from '@design-factory/angular/form-field';
import { ɵDF_DATE_CONTROL_IMPORTS, ɵDfDateControl } from './date-control';
import type { DfDatepickerOpenOptions } from './datepicker-panel';
import type { DfDateRangeInput } from './date-range-input';
import type { DfDate, DfDatepickerDayContext, DfDateRangeEndpoint } from './datepicker.types';

/** @internal */
export const ɵDF_RANGE_ENDPOINT = new InjectionToken<{ range: DfDateRangeInput; endpoint: DfDateRangeEndpoint }>(
  'ɵDF_RANGE_ENDPOINT'
);

/**
 * Date field: a text input typed in the `textAdapter` format, and a button opening a calendar.
 *
 * Its value is a date, or `null` when the text is empty. Text that is not a valid date leaves the value unchanged and
 * reports a `parse` error to Signal Forms.
 * With `dfRangeStart` or `dfRangeEnd`, bind the value, constraints, text adapter and picker on the parent range.
 *
 * @since 23.0
 */
@Component({
  selector: 'df-date-input',
  exportAs: 'dfDateInput',
  imports: [DfIconButton, ...ɵDF_DATE_CONTROL_IMPORTS],
  providers: [{ provide: DfFormFieldControl, useExisting: DfDateInput }],
  host: {
    class: 'df-date-input',
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null'
  },
  template: `
    <div
      #group
      class="df-input-group"
      [class.df-input-group-sm]="sizeApplied() === 'sm'"
      [class.df-input-group-lg]="sizeApplied() === 'lg'"
    >
      <div class="df-input-container">
        <input
          #input
          type="text"
          class="df-input"
          [class.df-input-sm]="sizeApplied() === 'sm'"
          [class.df-input-lg]="sizeApplied() === 'lg'"
          [class.df-input-invalid]="touchedInvalid()"
          [id]="id()"
          [attr.name]="name() || null"
          [attr.placeholder]="placeholder()"
          [attr.autocomplete]="autocomplete()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledBy()"
          [attr.aria-describedby]="ariaDescribedByApplied()"
          [attr.aria-required]="requiredApplied() || null"
          [attr.aria-invalid]="touchedInvalid() ? 'true' : null"
          [disabled]="disabledApplied()"
          [attr.readonly]="readonlyApplied() || null"
          [value]="fieldText()"
          (input)="setText($any($event.target).value)"
          (focus)="activate()"
          (blur)="reformat()"
        />
        <button
          #button
          dfIconButton
          variant="primary"
          appearance="text"
          transparent
          class="df-datepicker-toggle"
          [class.df-show]="buttonOpen()"
          [size]="sizeApplied()"
          [icon]="calendarIcon"
          [attr.aria-label]="openCalendarLabel()"
          [attr.aria-describedby]="rangeField ? associatedLabelId() : null"
          [disabled]="disabledApplied() || readonlyApplied()"
          (click)="toggle()"
        ></button>
      </div>
    </div>
    @if (!rangeField && !picker()) {
      <df-datepicker-panel
        [placement]="placement()"
        [ariaLabelledBy]="headerTemplate() ? undefined : associatedLabelId()"
        [ariaLabel]="calendarLabel()"
      >
        <ng-template>
          @if (headerTemplate(); as header) {
            <df-datepicker-header>
              <ng-container *ngTemplateOutlet="header; context: { datepicker: calendar, close: closePanel }" />
            </df-datepicker-header>
          }
          <df-datepicker
            #calendar
            [size]="sizeApplied()"
            [firstDayOfWeek]="firstDayOfWeek()"
            [showWeekNumbers]="showWeekNumbers()"
            [displayMonths]="displayMonths()"
            [showOutsideDays]="showOutsideDays()"
            [monthTemplate]="monthTemplate()"
            [yearTemplate]="yearTemplate()"
          />
          @if (footerTemplate(); as footer) {
            <df-datepicker-footer>
              <ng-container *ngTemplateOutlet="footer; context: { datepicker: calendar, close: closePanel }" />
            </df-datepicker-footer>
          }
        </ng-template>
      </df-datepicker-panel>
    }
  `
})
export class DfDateInput extends ɵDfDateControl<DfDate | null> {
  /**
   * Selected date. Supports two-way binding with `[(value)]` and Signal Forms.
   *
   * @defaultValue `null`
   */
  readonly value = model<DfDate | null>(null);

  /**
   * Name of the text input.
   * @defaultValue `''`
   */
  readonly name = input('');
  /** Placeholder of the text input. */
  readonly placeholder = input<string>();
  /** `autocomplete` attribute of the text input. */
  readonly autocomplete = input<string>();
  /** Accessible name of the text input, when it has no label. */
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });
  /** Id of the element labelling the text input, when it has no label. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- Exposes the native ARIA attribute name.
  readonly ariaLabelledBy = input<string>(undefined, { alias: 'aria-labelledby' });
  /** Day cell template of the calendar; takes precedence over the calendar's own. */
  readonly dayTemplate = input<TemplateRef<DfDatepickerDayContext>>();

  protected override readonly labelAssociatedThroughFor = true;

  protected readonly rangeField = inject(ɵDF_RANGE_ENDPOINT, { self: true, optional: true });
  private readonly range = this.rangeField?.range;
  protected readonly disabledApplied = computed(() => this.disabled() || !!this.range?.disabled());
  protected readonly readonlyApplied = computed(() => this.readonly() || !!this.range?.readonly());
  protected override readonly requiredApplied = computed(
    () =>
      this.required() ??
      this.range?.['requiredApplied']() ??
      (this.ngControl?.['isRequired'] as boolean | undefined) ??
      false
  );
  protected override validationControl() {
    return this.range?.['validationControl']() ?? super.validationControl();
  }

  protected readonly buttonOpen = computed(() =>
    this.rangeField
      ? this.rangeField.range['isOpen']() && this.rangeField.range['openedFor']() === this.rangeField.endpoint
      : this.isOpen()
  );

  protected readonly fieldText = computed(() =>
    this.rangeField ? this.rangeField.range['text']()[this.rangeField.endpoint] : this.text()
  );

  private readonly text = transformedValue(this.value, {
    parse: (text: string) => {
      const date = this.parseText(text, untracked(this.value));
      return date === undefined ? { error: { kind: 'parse' } } : { value: date };
    },
    format: (value) => this.adapter().format(value)
  });

  protected readonly selection = this.createSelection('single', {
    setValue: (value) => {
      this.value.set(value as DfDate | null);
      this.reformat(true);
    },
    dayTemplate: this.dayTemplate
  });

  private readonly inputElement = viewChild.required<ElementRef<HTMLInputElement>>('input');

  focus(options?: FocusOptions): void {
    this.inputElement().nativeElement.focus(options);
  }

  protected activate(): void {
    this.rangeField?.range['activate'](this.rangeField.endpoint);
  }

  protected setText(text: string): void {
    if (this.rangeField) {
      this.rangeField.range['setText'](this.rangeField.endpoint, text);
    } else {
      this.text.set(text);
    }
  }

  reset(): void {
    this.reformat(true);
  }

  clear(): void {
    if (this.rangeField) {
      this.setText('');
    } else {
      this.value.set(null);
      this.reformat(true);
    }
  }

  /**
   * Opens the panel for this control or its range endpoint. Set `displayDate` to focus a date without selecting it.
   *
   * @param options - Elements overriding the defaults: the field as anchor, and the calendar button as trigger and
   * focus target on closing.
   * @returns A promise resolved after the opening transition.
   */
  open(options: Partial<DfDatepickerOpenOptions> = {}): Promise<void> {
    if (this.rangeField) {
      return this.rangeField.range.open(this.rangeField.endpoint, options);
    }
    return this.openPanel(options, this.value());
  }

  protected toggle(): void {
    if (this.buttonOpen()) {
      void (this.range ?? this)['closePanel']();
    } else {
      void this.open();
    }
  }

  /** Shows the value in the text format, unless the text is invalid and `force` is not set. */
  protected reformat(force = false): void {
    if (this.range) {
      this.range['reformat'](force);
    } else if (force || !this.text.parseErrors().length) {
      this.text.set(this.adapter().format(this.value()));
    }
  }
}
