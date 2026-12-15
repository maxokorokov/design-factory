import { Component, signal } from '@angular/core';
import { DfDateInput, DfDateRangeInput, type DfDate, type DfDateRange } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-basic',
  imports: [DfFormField, DfLabel, DfDateInput, DfDateRangeInput],
  template: `
    <div class="d-flex flex-column gap-5 my-5" style="max-width: 26rem">
      <df-form-field>
        <df-label>Departure</df-label>
        <df-date-input [(value)]="departure" placeholder="YYYY-MM-DD" ariaOpenCalendarLabel="Open departure calendar" />
      </df-form-field>
      <df-form-field>
        <df-label>Stay</df-label>
        <df-date-range-input
          [(value)]="stay"
          startLabel="Check-in"
          endLabel="Check-out"
          ariaOpenCalendarLabel="Open stay calendar"
        />
      </df-form-field>
    </div>
  `
})
export class DfDemoDatepickerBasic {
  readonly departure = signal<DfDate | null>(null);
  readonly stay = signal<DfDateRange>({
    start: { year: 2027, month: 5, day: 12 },
    end: { year: 2027, month: 5, day: 18 }
  });
}
