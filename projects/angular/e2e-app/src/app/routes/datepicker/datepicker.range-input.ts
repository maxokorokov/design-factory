import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import {
  DfDateInput,
  DfDateRangeInput,
  DfDatepicker,
  DfDatepickerPanel,
  DfRangeEnd,
  DfRangeStart,
  type DfDateRange
} from '@design-factory/angular/datepicker';
import { DfError, DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  imports: [
    DfDateInput,
    DfDateRangeInput,
    DfDatepicker,
    DfDatepickerPanel,
    DfError,
    DfFormField,
    DfLabel,
    DfRangeEnd,
    DfRangeStart,
    FormField,
    JsonPipe
  ],
  styles: `
    .composed-input,
    .supplied-input {
      display: grid;
      gap: var(--df-spacing-4);
      @media (width >= 576px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  `,
  template: `
    <div class="d-flex flex-column gap-6" style="max-width: 24rem">
      <df-form-field class="stay-field">
        <df-label>Stay</df-label>
        <df-date-range-input class="stay-input" displayMonths="2" [formField]="stayForm.stay" />
        <df-error on="parse">Enter valid dates</df-error>
      </df-form-field>
      <output class="stay-value">{{ stayForm.stay().value() | json }}</output>
      <output class="stay-touched">{{ stayForm.stay().touched() }}</output>

      <df-date-range-input class="composed-input" aria-label="Trip" [(value)]="trip">
        <df-form-field>
          <df-label>Departure</df-label>
          <df-date-input dfRangeStart />
        </df-form-field>
        <df-form-field>
          <df-label>Return</df-label>
          <df-date-input dfRangeEnd />
        </df-form-field>
      </df-date-range-input>
      <output class="composed-value">{{ trip() | json }}</output>

      <df-date-range-input class="supplied-input" [picker]="legPanel" [(value)]="leg">
        <df-form-field>
          <df-label>Leg start</df-label>
          <df-date-input dfRangeStart ariaOpenCalendarLabel="Open leg start" />
        </df-form-field>
        <df-form-field>
          <df-label>Leg end</df-label>
          <df-date-input dfRangeEnd ariaOpenCalendarLabel="Open leg end" />
        </df-form-field>
      </df-date-range-input>
      <output class="supplied-value">{{ leg() | json }}</output>
    </div>

    <df-datepicker-panel #legPanel ariaLabel="Leg dates">
      <ng-template><df-datepicker /></ng-template>
    </df-datepicker-panel>
  `
})
export class DatepickerRangeInput {
  private readonly stayModel = signal<{ stay: DfDateRange }>({
    stay: { start: { year: 2026, month: 5, day: 12 }, end: { year: 2026, month: 5, day: 15 } }
  });
  readonly stayForm = form(this.stayModel, (path) => {
    required(path.stay);
  });
  readonly trip = signal<DfDateRange>({ start: null, end: null });
  readonly leg = signal<DfDateRange>({ start: { year: 2026, month: 5, day: 4 }, end: null });
}
