import {
  computed,
  Component,
  contentChild,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  signal,
  type TemplateRef,
  untracked,
  viewChildren
} from '@angular/core';
import { transformedValue } from '@angular/forms/signals';
import { DfIconButton } from '@design-factory/angular/button';
import { DfFormFieldControl } from '@design-factory/angular/form-field';
import { DfIcon, ɵarrowRight } from '@design-factory/angular/icon';
import { ɵDF_DATE_CONTROL_IMPORTS, ɵDfDateControl } from './date-control';
import { DfDateInput, ɵDF_RANGE_ENDPOINT } from './date-input';
import type { DfDatepickerOpenOptions } from './datepicker-panel';
import type { DfDate, DfDatepickerRangeDayContext, DfDateRange, DfDateRangeEndpoint } from './datepicker.types';

type RangeText = Record<DfDateRangeEndpoint, string>;

/**
 * Marks the date input editing the start of the enclosing range. Bind the value on the range.
 * @since 23.0
 */
@Directive({
  selector: 'df-date-input[dfRangeStart]',
  exportAs: 'dfRangeStart',
  providers: [
    { provide: ɵDF_RANGE_ENDPOINT, useFactory: () => ({ range: inject(DfDateRangeInput), endpoint: 'start' }) }
  ]
})
export class DfRangeStart {}

/**
 * Marks the date input editing the end of the enclosing range. Bind the value on the range.
 * @since 23.0
 */
@Directive({
  selector: 'df-date-input[dfRangeEnd]',
  exportAs: 'dfRangeEnd',
  providers: [{ provide: ɵDF_RANGE_ENDPOINT, useFactory: () => ({ range: inject(DfDateRangeInput), endpoint: 'end' }) }]
})
export class DfRangeEnd {}

/**
 * One form control editing both endpoints of a date range. By default the dates share a field and calendar button.
 * Project two `df-date-input` children marked with `dfRangeStart` and `dfRangeEnd` for separate fields.
 * Invalid text leaves its endpoint unchanged and reports a `parse` error to Signal Forms.
 * The generated panel stays open after a pick; its calendar button, Escape or a click outside closes it.
 *
 * @since 23.0
 */
@Component({
  selector: 'df-date-range-input',
  exportAs: 'dfDateRangeInput',
  imports: [DfIcon, DfIconButton, ...ɵDF_DATE_CONTROL_IMPORTS],
  providers: [{ provide: DfFormFieldControl, useExisting: DfDateRangeInput }],
  host: {
    class: 'df-date-range',
    role: 'group',
    '[attr.id]': 'id()',
    '[attr.aria-labelledby]': 'associatedLabelId()'
  },
  template: `
    <ng-content />
    @if (!composed()) {
      <div
        #group
        class="df-input-group"
        [class.df-input-group-sm]="sizeApplied() === 'sm'"
        [class.df-input-group-lg]="sizeApplied() === 'lg'"
      >
        <div class="df-input-container">
          @for (endpoint of endpoints; track endpoint) {
            @if (endpoint === 'end') {
              <df-icon class="df-date-range-separator" [icon]="separatorIcon" />
            }
            <input
              #field
              type="text"
              class="df-input"
              [class.df-input-sm]="sizeApplied() === 'sm'"
              [class.df-input-lg]="sizeApplied() === 'lg'"
              [class.df-input-invalid]="touchedInvalid()"
              [id]="id() + '-' + endpoint"
              [attr.aria-label]="
                endpoint === 'start' ? (startLabel() ?? startLabelDefault()) : (endLabel() ?? endLabelDefault())
              "
              [attr.aria-describedby]="ariaDescribedByApplied()"
              [attr.aria-required]="requiredApplied() || null"
              [attr.aria-invalid]="touchedInvalid() ? 'true' : null"
              [attr.placeholder]="placeholder()"
              [disabled]="disabled()"
              [attr.readonly]="readonly() || null"
              [value]="text()[endpoint]"
              (input)="setText(endpoint, $any($event.target).value)"
              (focus)="activate(endpoint)"
              (blur)="reformat()"
            />
          }
          <button
            #button
            dfIconButton
            variant="primary"
            appearance="text"
            transparent
            class="df-datepicker-toggle"
            [class.df-show]="isOpen()"
            [size]="sizeApplied()"
            [icon]="calendarIcon"
            [attr.aria-label]="openCalendarLabel()"
            [disabled]="disabled() || readonly()"
            (click)="toggle()"
          ></button>
        </div>
      </div>
    }
    @if (!picker()) {
      <df-datepicker-panel
        [closeOnSelect]="false"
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
export class DfDateRangeInput extends ɵDfDateControl<DfDateRange> {
  /**
   * Selected range with inclusive endpoints. Supports two-way binding with `[(value)]` and Signal Forms.
   *
   * @defaultValue `{ start: null, end: null }`
   */
  readonly value = model<DfDateRange>({ start: null, end: null });

  /** Accessible name of the combined field's start input. Defaults to the configured label. */
  readonly startLabel = input<string>();
  /** Accessible name of the combined field's end input. Defaults to the configured label. */
  readonly endLabel = input<string>();
  /** Placeholder of the generated inputs. */
  readonly placeholder = input<string>();
  /** Day cell template of the calendar; takes precedence over the calendar's own. Its context includes the range state. */
  readonly dayTemplate = input<TemplateRef<DfDatepickerRangeDayContext>>();

  protected readonly openedFor = signal<DfDateRangeEndpoint | null>(null);
  private readonly activeEndpointState = signal<DfDateRangeEndpoint | null>(null);
  /** Endpoint being edited, replaced by the next date picked in the calendar; `null` when the range is not edited. */
  readonly activeEndpoint = this.activeEndpointState.asReadonly();

  protected readonly separatorIcon = ɵarrowRight;

  protected readonly text = transformedValue<DfDateRange, RangeText>(this.value, {
    parse: (text) => {
      const current = untracked(this.value);
      const start = this.parseText(text.start, current.start);
      const end = this.parseText(text.end, current.end);
      const next = { start: start === undefined ? current.start : start, end: end === undefined ? current.end : end };
      const value = next.start === current.start && next.end === current.end ? current : next;
      return start === undefined || end === undefined ? { value, error: { kind: 'parse' } } : { value };
    },
    format: (value) => this.formatRange(value)
  });

  protected readonly selection = this.createSelection('range', {
    setValue: (value) => {
      const range = value as DfDateRange;
      this.value.set(range);
      this.reformat(true);
      this.activeEndpointState.set(range.start && !range.end ? 'end' : !range.start && range.end ? 'start' : null);
    },
    dayTemplate: this.dayTemplate,
    endpoint: this.activeEndpoint
  });

  protected readonly endpoints = ['start', 'end'] as const;
  private readonly start = contentChild(DfRangeStart, { read: DfDateInput });
  private readonly end = contentChild(DfRangeEnd, { read: DfDateInput });
  protected readonly composed = computed(() => !!(this.start() || this.end()));
  private readonly fields = viewChildren<ElementRef<HTMLInputElement>>('field');

  /** Endpoint opened by the combined field button: the one being edited, otherwise the first empty one. */
  protected readonly defaultEndpoint = computed<DfDateRangeEndpoint>(
    () => this.activeEndpoint() ?? (this.value().start && !this.value().end ? 'end' : 'start')
  );

  /** Focuses the input of the start date. */
  focus(options?: FocusOptions): void {
    this.focusEndpoint('start', options);
  }

  /** Focuses the input of an endpoint. */
  focusEndpoint(endpoint: DfDateRangeEndpoint, options?: FocusOptions): void {
    const input = this.endpointInput(endpoint);
    if (input) {
      input.focus(options);
    } else {
      this.fields()[endpoint === 'start' ? 0 : 1]?.nativeElement.focus(options);
    }
  }

  reset(): void {
    this.reformat(true);
  }

  clear(): void {
    this.value.set({ start: null, end: null });
    this.reformat(true);
  }

  /**
   * Opens the panel to edit an endpoint.
   *
   * @param endpoint - Endpoint replaced by the next date picked in the calendar.
   * @param options - Elements overriding the defaults: the field of the endpoint as anchor, and its calendar button as
   * trigger and focus target on closing. Set `displayDate` to focus a different date without selecting it.
   * @returns A promise resolved after the opening transition.
   */
  open(endpoint: DfDateRangeEndpoint, options: Partial<DfDatepickerOpenOptions> = {}): Promise<void> {
    const input = this.endpointInput(endpoint);
    if (this.disabled() || this.readonly() || input?.disabled() || input?.readonly()) {
      return Promise.resolve();
    }
    this.openedFor.set(endpoint);
    this.activeEndpointState.set(endpoint);
    const value = this.value();
    return this.openPanel(options, value[endpoint] ?? value.start ?? value.end, input);
  }

  protected toggle(): void {
    void (this.isOpen() ? this.closePanel() : this.open(this.defaultEndpoint()));
  }

  protected setText(endpoint: DfDateRangeEndpoint, text: string): void {
    this.text.update((current) => ({ ...current, [endpoint]: text }));
  }

  protected activate(endpoint: DfDateRangeEndpoint): void {
    this.activeEndpointState.set(endpoint);
  }

  /** Shows the value in the text format, unless the text is invalid and `force` is not set. */
  protected reformat(force = false): void {
    if (force || !this.text.parseErrors().length) {
      this.text.set(this.formatRange(this.value()));
    }
  }

  protected override onLeave(): void {
    if (!this.isOpen()) {
      this.activeEndpointState.set(null);
    }
    super.onLeave();
  }

  private formatRange(value: DfDateRange): RangeText {
    const format = (date: DfDate | null) => this.adapter().format(date);
    return { start: format(value.start), end: format(value.end) };
  }

  private endpointInput(endpoint: DfDateRangeEndpoint): DfDateInput | undefined {
    return endpoint === 'start' ? this.start() : this.end();
  }
}
