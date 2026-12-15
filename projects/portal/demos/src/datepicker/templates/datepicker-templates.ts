import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import {
  DfDatepicker,
  DfSingleDateSelection,
  DfDatepickerDayTemplate,
  DfDatepickerMonthTemplate,
  DfDatepickerYearTemplate,
  type DfDate,
  type DfDatepickerView
} from '@design-factory/angular/datepicker';
import { DfTooltip } from '@design-factory/angular/tooltip';

@Component({
  selector: 'df-demo-datepicker-templates',
  imports: [
    DatePipe,
    DfDatepicker,
    DfSingleDateSelection,
    DfDatepickerDayTemplate,
    DfDatepickerMonthTemplate,
    DfDatepickerYearTemplate,
    DfTooltip
  ],
  template: `
    <df-datepicker
      dfSingleDate
      [(value)]="departure"
      [(view)]="view"
      (dateHover)="preview.set($event)"
      (dateFocus)="preview.set($event)"
      [minDate]="{ year: 2026, month: 1, day: 1 }"
      [maxDate]="{ year: 2028, month: 12, day: 31 }"
      size="lg"
      aria-label="Departure fares"
      showOutsideDays="false"
      [dayTemplate]="fare"
      [monthTemplate]="month"
      [yearTemplate]="year"
    />

    <ng-template dfDatepickerDay #fare let-date let-selected="selected">
      @let amount = price(date);
      @let extra = amount - monthlyFares[date.month - 1];
      <span
        class="cell day"
        [class]="selected ? '' : tier(amount)"
        dfTooltip="€{{ amount }} · {{ extra ? '€' + extra + ' above monthly low' : 'Lowest fare this month' }}"
        dfTooltipSize="sm"
      >
        {{ date.day }}
      </span>
    </ng-template>

    <ng-template dfDatepickerMonth #month let-month let-label="label">
      @let lowest = monthlyFares[month.month - 1];
      <span class="cell month" dfTooltip="One-way fares from €{{ lowest }} in {{ label }} {{ month.year }}">
        {{ label }}
        <small [class]="tier(lowest)">from €{{ lowest }}</small>
      </span>
    </ng-template>

    <ng-template dfDatepickerYear #year let-label="label" let-disabled="disabled">
      <span
        class="cell"
        [class.available]="!disabled"
        [dfTooltip]="disabled ? 'No flights in ' + label : 'Flights available in ' + label"
      >
        {{ label }}
      </span>
    </ng-template>

    @if (view() === 'years') {
      <div class="mt-4 text-center small">Flights available from 2026 through 2028</div>
    } @else {
      <div class="legend d-flex gap-2 my-4">
        <span class="low">Under €70</span>
        <span class="typical">€70–99</span>
        <span class="high">€100+</span>
      </div>
      @if (view() === 'days' && details(); as flight) {
        <output class="d-flex justify-content-between align-items-center gap-3 border-top pt-4">
          <span>
            <strong class="d-block">Paris → Barcelona</strong>
            <small>{{ flight.date | date: 'EEE, d MMM y' }}<span class="d-none d-sm-inline"> · Direct</span></small>
          </span>
          <span class="text-end">
            <strong class="d-block">€{{ flight.amount }}</strong>
            <small>{{ flight.lowest ? 'Lowest fare' : 'One way' }}</small>
          </span>
        </output>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      inline-size: fit-content;
      max-inline-size: 100%;
      margin-inline: auto;
    }
    .cell {
      display: flex;
      align-items: center;
      justify-content: center;
      inline-size: 100%;
      block-size: 100%;
    }
    .day {
      border: var(--df-spacing-1) solid transparent;
      border-radius: inherit;
      background-clip: padding-box;
      font-weight: var(--df-typo-weight-bold);
    }
    .day:hover {
      box-shadow: inset 0 0 0 1px currentColor;
    }
    .month {
      flex-direction: column;
      gap: var(--df-spacing-1);
    }
    .month small,
    .legend span {
      border-radius: var(--df-borderRadius-main-small);
      font-size: var(--df-typo-sizing-xsmall);
      font-weight: var(--df-typo-weight-medium);
      line-height: 1rem;
      white-space: nowrap;
    }
    .month small {
      padding-inline: var(--df-spacing-1);
    }
    .legend span {
      flex: 1;
      text-align: center;
      padding-block: var(--df-spacing-2);
    }
    .low {
      color: var(--df-color-success-soft-default-foreground);
      background-color: var(--df-color-dataVisualization-semantic-positive-30);
    }
    .typical {
      color: var(--df-color-chromatic1-soft-default-foreground);
      background-color: var(--df-color-dataVisualization-semantic-attention-30);
    }
    .high {
      color: var(--df-color-danger-soft-default-foreground);
      background-color: var(--df-color-dataVisualization-semantic-negative-30);
    }
    .available::after {
      content: '';
      position: absolute;
      inset: 70% 0 auto;
      margin-inline: auto;
      width: 0.375rem;
      height: 0.375rem;
      border-radius: 50%;
      background: var(--df-color-success-alt-default-foreground);
    }
  `
})
export class DfDemoDatepickerTemplates {
  readonly departure = signal<DfDate | null>({ year: 2027, month: 5, day: 12 });
  readonly view = signal<DfDatepickerView>('days');
  readonly preview = signal<DfDate | null>(null);
  readonly monthlyFares = [89, 65, 72, 105, 49, 129, 169, 185, 55, 79, 69, 149];
  readonly details = computed(() => {
    const day = this.preview() ?? this.departure();
    if (!day) return null;
    const amount = this.price(day);
    return {
      date: new Date(day.year, day.month - 1, day.day),
      amount,
      lowest: amount === this.monthlyFares[day.month - 1]
    };
  });

  price({ month, day }: DfDate): number {
    // Sample daily premiums over the lowest one-way fare for the month.
    const premiums = [25, 40, 10, 0, 15, 35, 60, 65, 30, 0, 10, 25];
    return this.monthlyFares[month - 1] + premiums[(day - 1) % premiums.length];
  }

  tier(amount: number): string {
    return amount < 70 ? 'low' : amount < 100 ? 'typical' : 'high';
  }
}
