/** Use available width, density and day-view week numbers with a stable body height. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { DfDatepicker, DfSingleDateSelection } from '@design-factory/angular/datepicker';
import type { DfDate } from '../types';

@Component({
  selector: 'example-responsive-calendar',
  imports: [DfDatepicker, DfSingleDateSelection],
  template: `
    <div style="width: 100%; max-width: 28rem">
      <df-datepicker
        dfSingleDate
        [(value)]="departure"
        size="lg"
        [firstDayOfWeek]="1"
        [showWeekNumbers]="true"
        style="display: block; width: 100%"
        aria-label="Departure date"
      />
    </div>
  `
})
export class ResponsiveCalendarExample {
  private readonly departure = signal<DfDate | null>(null);
}
