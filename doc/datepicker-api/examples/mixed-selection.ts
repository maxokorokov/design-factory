/** Bind an application-provided mixed-selection component as one Signal Forms control. Review-only. */
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { JourneyPicker, type JourneySelection } from './journey-picker';

@Component({
  selector: 'example-mixed-selection',
  imports: [FormField, JourneyPicker],
  template: ` <app-journey-picker [formField]="bookingForm.itinerary" /> `
})
export class MixedSelectionExample {
  private readonly booking = signal({ itinerary: { dates: [], ranges: [] } as JourneySelection });
  private readonly bookingForm = form(this.booking);
}
