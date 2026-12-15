import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import {
  DfDatepicker,
  DfSingleDateSelection,
  DfDateRangeSelection,
  type DfDate,
  type DfDateRange
} from '@design-factory/angular/datepicker';

@Component({
  selector: 'df-demo-datepicker-inline',
  imports: [DfDatepicker, DfSingleDateSelection, DfDateRangeSelection, DfButton, JsonPipe],
  template: `
    <div class="d-flex flex-wrap gap-6 align-items-start">
      <div>
        <h4>Single date</h4>
        <df-datepicker dfSingleDate #single="dfSingleDate" aria-label="Single date" [(value)]="date" />
        <p class="my-3">
          <code>{{ date() | json }}</code>
        </p>
        <button dfButton appearance="outline" (click)="single.clear()">Clear date</button>
      </div>
      <div>
        <h4>Date range</h4>
        <df-datepicker dfDateRange #range="dfDateRange" aria-label="Date range" [(value)]="stay" />
        <p class="my-3">
          Start <code>{{ stay().start | json }}</code><br />End <code>{{ stay().end | json }}</code>
        </p>
        <button dfButton appearance="outline" (click)="range.clear()">Clear range</button>
      </div>
    </div>
  `
})
export class DfDemoDatepickerInline {
  readonly date = signal<DfDate | null>({ year: 2027, month: 5, day: 12 });
  readonly stay = signal<DfDateRange>({ start: { year: 2027, month: 5, day: 12 }, end: null });
}
