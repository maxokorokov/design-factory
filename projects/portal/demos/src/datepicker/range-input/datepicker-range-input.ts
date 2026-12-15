import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import { DfDateRangeInput, type DfDateRange } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-range-input',
  imports: [DfFormField, DfLabel, DfDateRangeInput, DfButton, JsonPipe],
  template: `
    <div class="d-flex flex-column gap-5" style="max-width: 30rem">
      <df-form-field>
        <df-label>Trip dates</df-label>
        <df-date-range-input
          #trip="dfDateRangeInput"
          [(value)]="dates"
          startLabel="Departure"
          endLabel="Return"
          placeholder="YYYY-MM-DD"
        />
      </df-form-field>
      <div class="d-flex flex-wrap gap-3">
        <button dfButton appearance="outline" (click)="trip.focusEndpoint('start')">Edit departure</button>
        <button dfButton appearance="outline" (click)="trip.focusEndpoint('end')">Edit return</button>
        <button dfButton appearance="outline" (click)="trip.open('end')">Open return calendar</button>
        <button dfButton appearance="text" (click)="trip.clear()">Clear</button>
      </div>
      <div>
        Active endpoint <code>{{ trip.activeEndpoint() ?? 'none' }}</code><br />
        Start <code>{{ dates().start | json }}</code><br />End <code>{{ dates().end | json }}</code>
      </div>
    </div>
  `
})
export class DfDemoDatepickerRangeInput {
  readonly dates = signal<DfDateRange>({
    start: { year: 2027, month: 5, day: 12 },
    end: { year: 2027, month: 5, day: 18 }
  });
}
