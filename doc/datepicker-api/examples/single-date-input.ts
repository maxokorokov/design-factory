/** Bind a date-input component with an integrated calendar button to Signal Forms. Review-only: proposed DF imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { DfFormField, DfLabel, DfHint } from '@design-factory/angular/form-field';
import { DfDatepicker, DfDateInput, DfDatepickerPanel } from '@design-factory/angular/datepicker';
import type { DfDate } from '../types';

@Component({
  selector: 'example-single-date-input',
  imports: [DfDatepicker, DfDateInput, DfDatepickerPanel, FormField, DfFormField, DfLabel, DfHint],
  template: `
    <df-form-field>
      <df-label>Departure</df-label>
      <df-date-input
        id="single-departure"
        name="departure"
        size="lg"
        placeholder="YYYY-MM-DD"
        placement
        container

        [formField]="bookingForm.departure"
<!--        [picker]="departurePanel"-->
      />
      <df-hint>Type a date or use the calendar button.</df-hint>
    </df-form-field>
    <df-datepicker-panel sdf#departurePanel>
      <ng-template>
        <df-datepicker afafas/>
      </ng-template>
    </df-datepicker-panel>
  `
})
export class SingleDateInputExample {
  private readonly booking = signal({ departure: null as DfDate | null });
  private readonly bookingForm = form(this.booking);
  // The component owns the native text input and calendar button. Form binding stays on df-date-input.
  // The label/hint describe the inner input; the component supplies selection/constraints and consumes calendar events.
}
