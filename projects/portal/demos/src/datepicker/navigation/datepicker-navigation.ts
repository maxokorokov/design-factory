import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import {
  DfDatepicker,
  DfSingleDateSelection,
  type DfDate,
  type DfDatepickerView
} from '@design-factory/angular/datepicker';

@Component({
  selector: 'df-demo-datepicker-navigation',
  imports: [DfDatepicker, DfSingleDateSelection, DfButton, JsonPipe],
  template: `
    <div class="d-flex flex-wrap gap-5 align-items-start">
      <df-datepicker
        #calendar
        dfSingleDate
        [(displayDate)]="anchor"
        [(view)]="view"
        [(value)]="date"
        aria-label="Browse dates"
      />
      <div class="d-flex flex-column gap-4">
        <div>
          Selected <code>{{ date() | json }}</code><br />Anchor <code>{{ anchor() | json }}</code><br />View
          <code>{{ view() }}</code>
        </div>
        <div class="d-flex flex-wrap gap-3">
          <button
            dfButton
            appearance="outline"
            [disabled]="!calendar.canNavigatePrevious()"
            (click)="calendar.previous()"
          >
            Previous
          </button>
          <button dfButton appearance="outline" [disabled]="!calendar.canNavigateNext()" (click)="calendar.next()">
            Next
          </button>
        </div>
        <div class="d-flex flex-wrap gap-3">
          <button dfButton appearance="outline" [disabled]="!calendar.canZoomOut()" (click)="calendar.zoomOut()">
            Zoom out
          </button>
          <button dfButton appearance="outline" [disabled]="!calendar.canZoomIn()" (click)="calendar.zoomIn()">
            Zoom in
          </button>
        </div>
        <button dfButton appearance="text" (click)="anchor.set(december); view.set('days')">Show December 2027</button>
      </div>
    </div>
  `
})
export class DfDemoDatepickerNavigation {
  readonly date = signal<DfDate | null>({ year: 2027, month: 5, day: 12 });
  readonly anchor = signal<DfDate | undefined>(this.date() ?? undefined);
  readonly view = signal<DfDatepickerView>('days');
  readonly december = { year: 2027, month: 12, day: 1 };
}
