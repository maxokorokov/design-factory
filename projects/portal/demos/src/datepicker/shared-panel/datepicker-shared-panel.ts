import { Component, signal } from '@angular/core';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';
import { DfButton } from '@design-factory/angular/button';
import {
  DfDateInput,
  DfDateRangeInput,
  DfRangeStart,
  DfRangeEnd,
  DfDatepicker,
  DfDatepickerPanel,
  DfDatepickerHeader,
  DfDatepickerFooter,
  type DfDateRange
} from '@design-factory/angular/datepicker';

@Component({
  selector: 'df-demo-datepicker-shared-panel',
  imports: [
    DfDateInput,
    DfDateRangeInput,
    DfRangeStart,
    DfRangeEnd,
    DfDatepicker,
    DfDatepickerPanel,
    DfDatepickerHeader,
    DfDatepickerFooter,
    DfFormField,
    DfLabel,
    DfButton
  ],
  template: `
    @for (flight of flights(); track flight.id; let i = $index) {
      <fieldset class="mb-5">
        <legend class="h5">Flight {{ flight.id }}</legend>
        <df-date-range-input
          class="row g-4 align-items-end"
          [attr.aria-label]="'Flight ' + flight.id + ' dates'"
          [(value)]="flight.dates"
          [picker]="shared"
          [minDate]="i > 0 ? (flights()[i - 1].dates().end ?? undefined) : undefined"
        >
          <df-form-field class="col-12 col-md">
            <df-label>Departure</df-label>
            <df-date-input
              dfRangeStart
              placeholder="YYYY-MM-DD"
              [ariaOpenCalendarLabel]="'Open departure calendar for flight ' + flight.id"
            />
          </df-form-field>
          <df-form-field class="col-12 col-md">
            <df-label>Return</df-label>
            <df-date-input
              dfRangeEnd
              placeholder="YYYY-MM-DD"
              [ariaOpenCalendarLabel]="'Open return calendar for flight ' + flight.id"
            />
          </df-form-field>
          <div class="col-auto">
            <button dfButton appearance="text" (click)="shared.close(); remove(flight.id)">Remove flight</button>
          </div>
        </df-date-range-input>
      </fieldset>
    }
    <button dfButton (click)="add()">Add flight</button>
    <df-datepicker-panel #shared closeOnSelect="false">
      <ng-template>
        <df-datepicker-header>Flight dates</df-datepicker-header>
        <df-datepicker displayMonths="2" showOutsideDays="false" />
        <df-datepicker-footer>
          <button dfButton (click)="shared.close()">Done</button>
        </df-datepicker-footer>
      </ng-template>
    </df-datepicker-panel>
  `
})
export class DfDemoDatepickerSharedPanel {
  private nextId = 3;
  readonly flights = signal([
    {
      id: 1,
      dates: signal<DfDateRange>({ start: { year: 2027, month: 5, day: 12 }, end: { year: 2027, month: 5, day: 15 } })
    },
    { id: 2, dates: signal<DfDateRange>({ start: { year: 2027, month: 5, day: 18 }, end: null }) }
  ]);

  add(): void {
    this.flights.update((flights) => [
      ...flights,
      { id: this.nextId++, dates: signal<DfDateRange>({ start: null, end: null }) }
    ]);
  }

  remove(id: number): void {
    this.flights.update((flights) => flights.filter((flight) => flight.id !== id));
  }
}
