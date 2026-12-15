/** Let several independently bound range controls reuse one floating calendar. */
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
  selector: 'example-shared-flight-panel',
  imports: [DfDatepicker, DfDateInput, DfDateRangeInput, DfRangeStart, DfRangeEnd, DfDatepickerPanel, FormField],
  template: `
    @for (leg of journey().legs; track leg.id; let i = $index) {
      <df-date-range-input [formField]="journeyForm.legs[i].dates" [picker]="sharedPanel">
        <df-date-input dfRangeStart aria-label="{{ leg.id }} start" />
        <df-date-input dfRangeEnd aria-label="{{ leg.id }} end" />
      </df-date-range-input>
    }
    <df-datepicker-panel #sharedPanel>
      <ng-template><df-datepicker /></ng-template>
    </df-datepicker-panel>
  `
})
export class SharedFlightPanelExample {
  private readonly journey = signal<{ legs: { id: string; dates: DfDateRange }[] }>({
    legs: [
      { id: 'outbound', dates: { start: null, end: null } },
      { id: 'connection', dates: { start: null, end: null } },
      { id: 'return', dates: { start: null, end: null } }
    ]
  });
  private readonly journeyForm = form(this.journey);
  // Each wrapper owns its value/active endpoint. The shared panel connection switches owners internally.
}
