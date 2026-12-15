import { Component } from '@angular/core';
import { DfDatepicker } from '@design-factory/angular/datepicker';

@Component({
  imports: [DfDatepicker],
  styles: `
    :host {
      display: grid;
      gap: var(--df-spacing-7);
      justify-items: start;
    }
  `,
  template: `
    <df-datepicker size="sm" [displayDate]="displayDate" />
    <df-datepicker size="lg" [displayDate]="displayDate" />
    <df-datepicker showWeekNumbers [displayDate]="displayDate" />
    <df-datepicker displayMonths="2" [displayDate]="displayDate" [selectedDates]="selected" />
    <df-datepicker [displayDate]="displayDate" [minDate]="minDate" [maxDate]="maxDate" />
    <df-datepicker disabled [displayDate]="displayDate" />
  `
})
export class DatepickerVariants {
  protected readonly displayDate = { year: 2026, month: 5, day: 1 };
  protected readonly selected = [{ year: 2026, month: 5, day: 14 }];
  protected readonly minDate = { year: 2026, month: 5, day: 5 };
  protected readonly maxDate = { year: 2026, month: 5, day: 25 };
}
