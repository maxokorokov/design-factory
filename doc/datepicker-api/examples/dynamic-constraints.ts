/** Update bounds, disabled state and signal-backed availability by deriving a new callback. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, computed, signal } from '@angular/core';
import { DfDatepicker, DfSingleDateSelection } from '@design-factory/angular/datepicker';
import type { DfDate, DfYearMonth } from '../types';

@Component({
  selector: 'example-dynamic-constraints',
  imports: [DfDatepicker, DfSingleDateSelection],
  template: `
    <df-datepicker
      dfSingleDate
      [(value)]="departure"
      [minDate]="minDate()"
      [maxDate]="maxDate()"
      [isDateDisabled]="isDateDisabled()"
      [disabled]="disabled()"
    />
    <button type="button" (click)="updateAvailability()">Update availability</button>
    <button type="button" (click)="toggleDisabled()">Toggle disabled</button>
  `
})
export class DynamicConstraintsExample {
  private readonly departure = signal<DfDate | null>(null);
  private readonly minDate = signal<DfDate>({ year: 2027, month: 1, day: 1 });
  private readonly maxDate = signal<DfDate>({ year: 2027, month: 12, day: 31 });
  private readonly disabled = signal(false);
  private readonly blockedPeriod = signal({ fromYear: 1900, throughYear: 1999 });

  // The callback is pure: a new function is derived when the blocked period changes.
  private readonly isDateDisabled = computed(() => {
    const blocked = this.blockedPeriod();
    return (date: DfDate, current?: DfYearMonth): boolean => {
      const blockedYear = date.year >= blocked.fromYear && date.year <= blocked.throughYear;
      const outsideMonth = current !== undefined && (date.year !== current.year || date.month !== current.month);
      return blockedYear || outsideMonth;
    };
  });

  private updateAvailability(): void {
    this.maxDate.set({ year: 2027, month: 6, day: 30 });
    this.blockedPeriod.set({ fromYear: 2027, throughYear: 2027 });
  }

  private toggleDisabled(): void {
    this.disabled.update((value) => !value);
  }
}
