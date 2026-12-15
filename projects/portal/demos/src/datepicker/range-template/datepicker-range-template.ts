import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import {
  DfDatepicker,
  DfDateRangeSelection,
  DfDatepickerRangeDayTemplate,
  type DfDate,
  type DfDateRange
} from '@design-factory/angular/datepicker';

@Component({
  selector: 'df-demo-datepicker-range-template',
  imports: [DatePipe, DfDatepicker, DfDateRangeSelection, DfDatepickerRangeDayTemplate, DfButton],
  template: `
    <df-datepicker
      dfDateRange
      #range="dfDateRange"
      aria-label="Hotel stay"
      [(value)]="dates"
      (dateHover)="hovered.set($event)"
      (dateFocus)="focused.set($event)"
      (keydown)="$event.defaultPrevented && hovered() && range.reset()"
      [dayTemplate]="stayDay"
      displayMonths="2"
      showOutsideDays="false"
      size="lg"
    />
    <ng-template dfDatepickerRangeDay #stayDay let-date let-start="rangeStart" let-end="rangeEnd">
      <span class="stay-day">
        {{ date.day }}
        @if (start || end) {
          <small>{{ start && end ? 'Day' : start ? 'In' : 'Out' }}</small>
        }
      </span>
    </ng-template>

    @let stay = summary();
    <output class="row g-4 border-top mt-5">
      <span class="col-6 col-sm-4">
        <small>Check-in</small><br />
        <strong>{{ (stay.start | date: 'd MMM y' : 'UTC') ?? 'Select date' }}</strong>
      </span>
      <span class="col-6 col-sm-4">
        <small>Check-out</small><br />
        <strong>{{ (stay.end | date: 'd MMM y' : 'UTC') ?? 'Select date' }}</strong>
      </span>
      <span class="col-12 col-sm-4 text-sm-end">
        <small>{{ dates().end ? 'Total' : 'Estimate' }}</small><br />
        @if (stay.nights > 0) {
          <strong>{{ stay.nights }} {{ stay.nights === 1 ? 'night' : 'nights' }} · €{{ stay.nights * rate }}</strong>
        } @else {
          <strong>{{ dates().end ? 'Min. 1 night' : '€' + rate + ' / night' }}</strong>
        }
      </span>
    </output>
    <button class="mt-4" dfButton appearance="outline" [disabled]="!dates().start" (click)="range.clear()">
      Clear stay
    </button>
  `,
  styles: `
    :host {
      display: block;
      inline-size: fit-content;
      max-inline-size: 100%;
      margin-inline: auto;
    }
    .stay-day {
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
      container-type: size;
    }
    .stay-day small {
      position: absolute;
      bottom: 1px;
      font-size: var(--df-typo-sizing-xsmall);
      line-height: 1;
    }
    @container (height < 2.625rem) {
      .stay-day small {
        display: none;
      }
    }
  `
})
export class DfDemoDatepickerRangeTemplate {
  readonly dates = signal<DfDateRange>({ start: { year: 2027, month: 5, day: 12 }, end: null });
  readonly hovered = signal<DfDate | null>(null);
  readonly focused = signal<DfDate | null>(null);
  readonly rate = 120;

  readonly summary = computed(() => {
    const { start, end } = this.dates();
    const candidate = end ?? this.hovered() ?? this.focused();
    const checkIn = start && this.midnight(start);
    const checkOut = candidate && this.midnight(candidate);
    const nights = checkIn !== null && checkOut !== null ? (checkOut - checkIn) / 86_400_000 : 0;
    return { start: checkIn, end: end || nights > 0 ? checkOut : null, nights };
  });

  // Count calendar nights without daylight saving time changes.
  private midnight({ year, month, day }: DfDate): number {
    return new Date(0).setUTCFullYear(year, month - 1, day);
  }
}
