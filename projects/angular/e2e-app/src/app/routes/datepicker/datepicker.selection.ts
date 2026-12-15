import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import {
  DfDatepicker,
  DfDateRangeSelection,
  DfSingleDateSelection,
  type DfDate,
  type DfDateRange
} from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  imports: [DfDatepicker, DfDateRangeSelection, DfFormField, DfLabel, DfSingleDateSelection, FormField, JsonPipe],
  template: `
    <div class="d-flex flex-wrap gap-6 align-items-start">
      <df-form-field>
        <df-label>Single date</df-label>
        <df-datepicker dfSingleDate [formField]="singleForm.date" />
        <output class="single-value">{{ singleForm.date().value() | json }}</output>
      </df-form-field>
      <df-form-field>
        <df-label>Date range</df-label>
        <df-datepicker dfDateRange displayMonths="2" showOutsideDays="false" [(value)]="range" />
        <output class="range-value">{{ range() | json }}</output>
      </df-form-field>
    </div>
  `
})
export class DatepickerSelection {
  private readonly singleModel = signal<{ date: DfDate | null }>({ date: { year: 2026, month: 5, day: 12 } });
  readonly singleForm = form(this.singleModel);
  readonly range = signal<DfDateRange>({ start: { year: 2026, month: 5, day: 4 }, end: null });
}
