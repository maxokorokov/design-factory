import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import {
  DfDateInput,
  DfDateRangeInput,
  DfRangeStart,
  DfRangeEnd,
  type DfDateRange
} from '@design-factory/angular/datepicker';
import { DfFormField, DfHint, DfLabel } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-composed-range',
  imports: [DfDateInput, DfDateRangeInput, DfRangeStart, DfRangeEnd, DfFormField, DfHint, DfLabel, DfButton, JsonPipe],
  template: `
    <df-date-range-input #trip [(value)]="dates" class="row g-4" aria-label="Trip dates">
      <df-form-field class="col-12 col-sm-6">
        <df-label>Departure</df-label>
        <df-date-input dfRangeStart placeholder="YYYY-MM-DD" />
        <df-hint>First day of travel</df-hint>
      </df-form-field>
      <df-form-field class="col-12 col-sm-6">
        <df-label>Return</df-label>
        <df-date-input #returnDate dfRangeEnd placeholder="YYYY-MM-DD" />
      </df-form-field>
    </df-date-range-input>
    <div class="d-flex flex-wrap gap-3 my-4">
      <button dfButton appearance="outline" (click)="returnDate.open({ displayDate: august })">
        Open return in August
      </button>
      <button dfButton appearance="text" (click)="trip.clear()">Clear range</button>
    </div>
    <div>
      Active endpoint <code>{{ trip.activeEndpoint() ?? 'none' }}</code>
    </div>
    <div>
      Range <code>{{ dates() | json }}</code>
    </div>
  `
})
export class DfDemoDatepickerComposedRange {
  readonly august = { year: 2027, month: 8, day: 1 };
  readonly dates = signal<DfDateRange>({
    start: { year: 2027, month: 5, day: 12 },
    end: { year: 2027, month: 6, day: 18 }
  });
}
