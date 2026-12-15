/** Use two input endpoints as one range form control with a shared floating calendar. */
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import {
  DfDatepicker,
  DfDateInput,
  DfDateRangeInput,
  DfRangeStart,
  DfRangeEnd,
  DfDatepickerPanel
} from '@design-factory/angular/datepicker';
import type { DfDateRange } from '../types';

@Component({
  selector: 'example-date-range-input',
  imports: [DfDatepicker, DfDateInput, DfDateRangeInput, DfRangeStart, DfRangeEnd, DfDatepickerPanel, FormField],
  template: `
    <df-date-range-input [formField]="bookingForm.stay" [picker]="stayPanel">
      <df-date-input dfRangeStart aria-label="Arrival" />
      <df-date-input dfRangeEnd aria-label="Departure" />
    </df-date-range-input>

    <df-datepicker-panel #stayPanel>
      <ng-template><df-datepicker /></ng-template>
    </df-datepicker-panel>
  `
})
export class DateRangeInputExample {
  private readonly booking = signal({ stay: { start: null, end: null } as DfDateRange });
  private readonly bookingForm = form(this.booking);
}
