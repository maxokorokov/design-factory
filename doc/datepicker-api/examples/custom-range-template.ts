/** Customize range appearance using flags calculated by the range wrapper. */
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import {
  DfDatepicker,
  DfDatepickerRangeDayTemplate,
  DfDateInput,
  DfDateRangeInput,
  DfRangeStart,
  DfRangeEnd,
  DfDatepickerPanel
} from '@design-factory/angular/datepicker';
import type { DfDateRange } from '../types';

@Component({
  selector: 'example-custom-range-template',
  imports: [
    DfDatepicker,
    DfDatepickerRangeDayTemplate,
    DfDateInput,
    DfDateRangeInput,
    DfRangeStart,
    DfRangeEnd,
    DfDatepickerPanel,
    FormField
  ],
  template: `
    <ng-template
      dfDatepickerRangeDay
      #rangeDay
      let-date
      let-start="rangeStart"
      let-end="rangeEnd"
      let-inRange="inRange"
      let-preview="inPreview"
    >
      <span
        class="stay-day"
        [class.range-start]="start"
        [class.range-end]="end"
        [class.in-range]="inRange"
        [class.preview]="preview"
        >{{ date.day }}</span
      >
    </ng-template>
    <df-date-range-input [formField]="bookingForm.stay" [picker]="stayPanel" [dayTemplate]="rangeDay">
      <df-date-input dfRangeStart aria-label="Arrival" />
      <df-date-input dfRangeEnd aria-label="Departure" />
    </df-date-range-input>

    <df-datepicker-panel #stayPanel>
      <ng-template><df-datepicker /></ng-template>
    </df-datepicker-panel>
  `
})
export class CustomRangeTemplateExample {
  private readonly booking = signal({ stay: { start: null, end: null } as DfDateRange });
  private readonly bookingForm = form(this.booking);
  // The rangeDay template receives DfDatepickerRangeDayContext from the wrapper, not the bare calendar.
  // On an inline calendar, bind [dayTemplate]="rangeDay" directly on <df-datepicker dfDateRange>.
  // Classes below are example styling hooks, not shipped DF classes.
}
