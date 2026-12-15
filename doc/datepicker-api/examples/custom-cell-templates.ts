/** Override day, month and year content while the calendar owns interaction and focus. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import {
  DfDatepicker,
  DfDatepickerDayTemplate,
  DfDatepickerMonthTemplate,
  DfDatepickerYearTemplate,
  DfSingleDateSelection
} from '@design-factory/angular/datepicker';
import type { DfDate } from '../types';

@Component({
  selector: 'example-custom-cell-templates',
  imports: [
    DfDatepicker,
    DfDatepickerDayTemplate,
    DfDatepickerMonthTemplate,
    DfDatepickerYearTemplate,
    DfSingleDateSelection
  ],
  template: `
    <ng-template dfDatepickerDay #day let-date let-today="today" let-selected="selected" let-disabled="disabled">
      <span class="booking-day" [class.today]="today" [class.selected]="selected" [class.unavailable]="disabled">
        {{ date.day }}
      </span>
    </ng-template>
    <ng-template dfDatepickerMonth #month let-period let-label="label" let-current="currentMonth">
      <span [class.current-month]="current">{{ label }}</span>
    </ng-template>
    <ng-template dfDatepickerYear #year let-yearNumber let-label="label" let-current="currentYear">
      <span [class.current-year]="current">{{ label }}</span>
    </ng-template>
    <df-datepicker
      dfSingleDate
      [(value)]="departure"
      [dayTemplate]="day"
      [monthTemplate]="month"
      [yearTemplate]="year"
    />
  `
})
export class CustomCellTemplatesExample {
  private readonly departure = signal<DfDate | null>(null);
  // Markers type the let- bindings: DfDatepickerDayContext, DfDatepickerMonthContext and DfDatepickerYearContext.
  // Example CSS classes are hooks, not shipped DF classes; no visual styling is implemented here.
}
