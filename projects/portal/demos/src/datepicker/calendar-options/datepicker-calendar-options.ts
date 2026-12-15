import { Component, signal } from '@angular/core';
import { DfDatepicker, DfDateRangeSelection, type DfDatepickerSize } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';
import { DfSelect } from '@design-factory/angular/select';
import { DfToggle } from '@design-factory/angular/toggle';

@Component({
  selector: 'df-demo-datepicker-calendar-options',
  imports: [DfDatepicker, DfDateRangeSelection, DfToggle, DfSelect, DfFormField, DfLabel],
  template: `
    <div class="d-flex flex-wrap gap-4 mb-5">
      <df-form-field>
        <df-label>Months</df-label>
        <df-select [options]="monthCounts" [(value)]="months" />
      </df-form-field>
      <df-form-field>
        <df-label>Size</df-label>
        <df-select [options]="sizes" [(value)]="size" />
      </df-form-field>
    </div>
    <div class="d-flex flex-wrap gap-4 mb-5">
      <df-toggle [(checked)]="weeks" aria-label="Week numbers">Week numbers</df-toggle>
      <df-toggle [(checked)]="outside" aria-label="Outside days">Outside days</df-toggle>
      <df-toggle [(checked)]="sunday" aria-label="Sunday first">Sunday first</df-toggle>
    </div>
    <df-datepicker
      dfDateRange
      aria-label="Stay dates"
      [size]="size() ?? 'md'"
      [displayMonths]="months() ?? 1"
      [firstDayOfWeek]="sunday() ? 7 : 1"
      [showWeekNumbers]="weeks()"
      [showOutsideDays]="outside()"
    />
  `
})
export class DfDemoDatepickerCalendarOptions {
  readonly monthCounts = [1, 2, 3];
  readonly months = signal<number | null>(2);
  readonly sizes: DfDatepickerSize[] = ['sm', 'md', 'lg'];
  readonly size = signal<DfDatepickerSize | null>('md');
  readonly weeks = signal(false);
  readonly outside = signal(true);
  readonly sunday = signal(false);
}
