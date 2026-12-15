/** Application-owned mixed selection policy. Review-only: the proposed DfDatepicker does not exist yet. */
import { Component, computed, input, model, output, signal, viewChild } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { DfDatepicker, DfDatepickerDayTemplate } from '@design-factory/angular/datepicker';
import type { DfDatepickerApi } from '../angular';
import type { DfDate, DfDateRange } from '../types';

export interface JourneySelection {
  dates: readonly DfDate[];
  ranges: readonly DfDateRange[];
}

@Component({
  selector: 'app-journey-picker',
  imports: [DfDatepicker, DfDatepickerDayTemplate],
  template: `
    <div (focusout)="onFocusOut($event)">
      <button
        type="button"
        [disabled]="disabled()"
        [attr.aria-pressed]="selectionTarget() === 'dates'"
        (click)="selectionTarget.set('dates')"
      >
        Edit individual dates
      </button>
      <button type="button" [disabled]="disabled()" (click)="addRange()">Add range</button>

      @for (range of value().ranges; track $index; let i = $index) {
        <button type="button" [disabled]="disabled()" (click)="activeRangeIndex.set(i); selectionTarget.set('start')">
          Edit range {{ i + 1 }} start
        </button>
        <button type="button" [disabled]="disabled()" (click)="activeRangeIndex.set(i); selectionTarget.set('end')">
          Edit range {{ i + 1 }} end
        </button>
      }

      <!-- This custom wrapper supplies range decoration through its own state. -->
      <ng-template dfDatepickerDay #day let-date let-selected="selected">
        <span [class.selected]="selected" [class.context-range]="isInsideRange(date)">{{ date.day }}</span>
      </ng-template>

      <df-datepicker
        #calendar
        [selectedDates]="selectedDates()"
        [disabled]="disabled()"
        [dayTemplate]="day"
        (dateSelect)="selectDate($event)"
      />
    </div>
  `
})
export class JourneyPicker implements FormValueControl<JourneySelection> {
  readonly value = model<JourneySelection>({ dates: [], ranges: [] });
  readonly disabled = input(false);
  readonly touch = output<void>();

  private readonly calendar = viewChild.required<DfDatepickerApi>('calendar');
  private readonly selectionTarget = signal<'dates' | 'start' | 'end'>('dates');
  private readonly activeRangeIndex = signal(0);
  private readonly selectedDates = computed(() => {
    const { dates, ranges } = this.value();
    return [
      ...dates,
      ...ranges.flatMap((range) => [range.start, range.end].filter((date): date is DfDate => date !== null))
    ];
  });

  focus(options?: FocusOptions): void {
    this.calendar().focus(options);
  }

  private addRange(): void {
    const index = this.value().ranges.length;
    this.value.update((value) => ({ ...value, ranges: [...value.ranges, { start: null, end: null }] }));
    this.activeRangeIndex.set(index);
    this.selectionTarget.set('start');
  }

  private selectDate(date: DfDate): void {
    const target = this.selectionTarget();
    this.value.update((value) => {
      if (target === 'dates') {
        const key = this.dateKey(date);
        const exists = value.dates.some((selected) => this.dateKey(selected) === key);
        return {
          ...value,
          dates: exists ? value.dates.filter((selected) => this.dateKey(selected) !== key) : [...value.dates, date]
        };
      }
      return {
        ...value,
        ranges: value.ranges.map((range, index) =>
          index === this.activeRangeIndex() ? { ...range, [target]: date } : range
        )
      };
    });
    if (target === 'start') {
      this.selectionTarget.set('end');
    }
  }

  private isInsideRange(date: DfDate): boolean {
    const key = this.dateKey(date);
    return this.value().ranges.some(
      (range) =>
        range.start !== null && range.end !== null && this.dateKey(range.start) <= key && key <= this.dateKey(range.end)
    );
  }

  private dateKey(date: DfDate): number {
    return date.year * 10000 + date.month * 100 + date.day;
  }

  private onFocusOut(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement;
    if (!host.contains(event.relatedTarget as Node | null)) {
      this.touch.emit();
    }
  }

  // This demonstrates composition, not a shipped mixed-selection control. The application owns range-order,
  // incomplete-range and business validation. Range calculations here belong to this custom wrapper;
  // consumers of the built-in range wrapper do not repeat them. No generic DF base class is required.
}
