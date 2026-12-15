/** Select a partial or complete range with built-in range presentation. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { DfDatepicker, DfDateRangeSelection } from '@design-factory/angular/datepicker';
import type { DfDateRange } from '../types';

@Component({
  selector: 'example-inline-date-range',
  imports: [DfDatepicker, DfDateRangeSelection, FormField],
  template: `
    <df-datepicker dfDateRange [(value)]="stay" aria-label="Standalone stay" />
    <df-datepicker dfDateRange [formField]="bookingForm.stay" aria-label="Form stay" />
  `
})
export class InlineDateRangeExample {
  private readonly stay = signal<DfDateRange>({ start: null, end: null });
  private readonly booking = signal({ stay: { start: null, end: null } as DfDateRange });
  private readonly bookingForm = form(this.booking);
}
