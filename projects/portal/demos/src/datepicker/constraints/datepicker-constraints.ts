import { JsonPipe } from '@angular/common';
import { Component, signal, computed } from '@angular/core';
import { DfDateInput, type DfDate, type DfYearMonth } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';
import { DfToggle } from '@design-factory/angular/toggle';

@Component({
  selector: 'df-demo-datepicker-constraints',
  imports: [DfFormField, DfLabel, DfDateInput, DfToggle, JsonPipe],
  template: `
    <div class="d-flex gap-4 flex-wrap mb-5">
      <df-toggle [(checked)]="weekdaysOnly" aria-label="Weekdays only">Weekdays only</df-toggle>
      <df-toggle [(checked)]="shortSeason" aria-label="End on May 15">End on May 15</df-toggle>
      <df-toggle [(checked)]="blockOutside" aria-label="Disable outside days">Disable outside days</df-toggle>
    </div>
    <div class="row row-cols-1 row-cols-lg-2 g-5">
      <df-form-field>
        <df-label>Departure</df-label>
        <df-date-input
          [(value)]="departure"
          [minDate]="first"
          [maxDate]="last()"
          [isDateDisabled]="unavailable()"
          displayMonths="2"
        />
      </df-form-field>
      <df-form-field>
        <df-label>Return</df-label>
        <df-date-input
          [(value)]="inbound"
          [minDate]="departure() ?? first"
          [maxDate]="last()"
          [isDateDisabled]="unavailable()"
          displayMonths="2"
        />
      </df-form-field>
    </div>
    <p class="mt-4 mb-0">
      Return bounds <code>{{ departure() ?? first | json }}</code> to <code>{{ last() | json }}</code>
    </p>
  `
})
export class DfDemoDatepickerConstraints {
  readonly first = { year: 2027, month: 4, day: 1 };
  readonly departure = signal<DfDate | null>({ year: 2027, month: 5, day: 12 });
  readonly inbound = signal<DfDate | null>({ year: 2027, month: 5, day: 18 });
  readonly weekdaysOnly = signal(true);
  readonly shortSeason = signal(false);
  readonly blockOutside = signal(false);
  readonly last = computed(() =>
    this.shortSeason() ? { year: 2027, month: 5, day: 15 } : { year: 2027, month: 7, day: 31 }
  );
  readonly unavailable = computed(() => {
    const weekdaysOnly = this.weekdaysOnly();
    const blockOutside = this.blockOutside();
    return (date: DfDate, current?: DfYearMonth) => {
      if (blockOutside && current && current.month !== date.month) return true;
      const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
      return weekdaysOnly && (weekday === 0 || weekday === 6);
    };
  });
}
