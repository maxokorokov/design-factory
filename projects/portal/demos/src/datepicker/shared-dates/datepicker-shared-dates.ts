import { Component, signal } from '@angular/core';
import { DfDateInput, DfDatepicker, DfDatepickerPanel, type DfDate } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-shared-dates',
  imports: [DfDateInput, DfDatepicker, DfDatepickerPanel, DfFormField, DfLabel],
  template: `
    <div class="row row-cols-1 row-cols-lg-3 g-4">
      <df-form-field>
        <df-label>Departure</df-label>
        <df-date-input [(value)]="departure" [picker]="shared" ariaOpenCalendarLabel="Open departure calendar" />
      </df-form-field>
      <df-form-field>
        <df-label>Stopover</df-label>
        <df-date-input
          [(value)]="stopover"
          [minDate]="departure() ?? undefined"
          [picker]="shared"
          ariaOpenCalendarLabel="Open stopover calendar"
        />
      </df-form-field>
      <df-form-field>
        <df-label>Return</df-label>
        <df-date-input
          [(value)]="returnDate"
          [minDate]="stopover() ?? departure() ?? undefined"
          [picker]="shared"
          ariaOpenCalendarLabel="Open return calendar"
        />
      </df-form-field>
    </div>
    <df-datepicker-panel #shared ariaLabel="Travel date">
      <ng-template><df-datepicker /></ng-template>
    </df-datepicker-panel>
  `
})
export class DfDemoDatepickerSharedDates {
  readonly departure = signal<DfDate | null>({ year: 2027, month: 5, day: 28 });
  readonly stopover = signal<DfDate | null>({ year: 2027, month: 6, day: 2 });
  readonly returnDate = signal<DfDate | null>({ year: 2027, month: 7, day: 8 });
}
