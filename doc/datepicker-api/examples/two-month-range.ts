/** Generated range panel showing two months without outside days, as in the Figma range composition. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { DfDateRangeInput } from '@design-factory/angular/datepicker';
import type { DfDateRange } from '../types';

@Component({
  selector: 'example-two-month-range',
  imports: [DfDateRangeInput, FormField],
  template: `
    <!-- No picker and no endpoints: both are generated. Accessible naming of generated endpoints is still open. -->
    <df-date-range-input [formField]="bookingForm.stay" [displayMonths]="2" [showOutsideDays]="false" />
  `
})
export class TwoMonthRangeExample {
  private readonly booking = signal({ stay: { start: null, end: null } as DfDateRange });
  private readonly bookingForm = form(this.booking);
  // Previous/next move by one month; the month headings are plain labels, so zoom views are not reachable here.
}
