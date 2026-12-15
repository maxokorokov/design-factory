/** Single-date selection, standalone and with Signal Forms. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { DfDatepicker, DfSingleDateSelection } from '@design-factory/angular/datepicker';
import type { DfDate } from '../types';

@Component({
  selector: 'example-inline-single-date',
  imports: [DfDatepicker, DfSingleDateSelection, FormField],
  template: `
    <df-datepicker dfSingleDate [(value)]="departure" aria-label="Standalone departure" />
    <df-datepicker dfSingleDate [formField]="bookingForm.departure" aria-label="Form departure" />
  `
})
export class InlineSingleDateExample {
  private readonly departure = signal<DfDate | null>(null);
  private readonly booking = signal({ departure: null as DfDate | null });
  private readonly bookingForm = form(this.booking);
}
