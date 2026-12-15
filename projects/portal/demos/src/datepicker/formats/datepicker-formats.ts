import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfDateInput, type DfDate, type DfDateTextAdapter } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-formats',
  imports: [DfFormField, DfLabel, DfDateInput, JsonPipe],
  template: `
    <div class="row row-cols-1 row-cols-lg-2 g-5">
      @for (format of formats; track format.label) {
        <df-form-field>
          <df-label>{{ format.label }}</df-label>
          <df-date-input
            [(value)]="date"
            [textAdapter]="format.adapter"
            [ariaOpenCalendarLabel]="'Open calendar for ' + format.label"
          />
        </df-form-field>
      }
    </div>
    <p class="mt-4 mb-0">
      Shared value <code>{{ date() | json }}</code>
    </p>
  `
})
export class DfDemoDatepickerFormats {
  readonly date = signal<DfDate | null>({ year: 2027, month: 5, day: 12 });
  readonly compact: DfDateTextAdapter = {
    parse(text) {
      const digits = text.trim();
      if (!/^\d{8}$/.test(digits)) return null;
      const year = Number(digits.slice(0, 4));
      const month = Number(digits.slice(4, 6));
      const day = Number(digits.slice(6));
      const check = new Date(0);
      check.setUTCFullYear(year, month - 1, day);
      return year > 0 &&
        check.getUTCFullYear() === year &&
        check.getUTCMonth() === month - 1 &&
        check.getUTCDate() === day
        ? { year, month, day }
        : null;
    },
    format(value) {
      return value
        ? String(value.year).padStart(4, '0') +
            String(value.month).padStart(2, '0') +
            String(value.day).padStart(2, '0')
        : '';
    }
  };
  readonly formats = [
    { label: 'ISO (YYYY-MM-DD)', adapter: 'iso' },
    { label: 'Day first (DD/MM/YYYY)', adapter: 'day-first' },
    { label: 'Month first (MM/DD/YYYY)', adapter: 'month-first' },
    { label: 'Custom (YYYYMMDD)', adapter: this.compact }
  ] as const;
}
