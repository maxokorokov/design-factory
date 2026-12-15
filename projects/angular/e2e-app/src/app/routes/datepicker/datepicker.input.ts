import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import {
  DfDateInput,
  DfDatepicker,
  DfDatepickerPanel,
  type DfDate,
  type DfDateTextFormat
} from '@design-factory/angular/datepicker';
import { DfError, DfFormField, DfHint, DfLabel } from '@design-factory/angular/form-field';

@Component({
  imports: [DfDateInput, DfDatepicker, DfDatepickerPanel, DfError, DfFormField, DfHint, DfLabel, FormField, JsonPipe],
  template: `
    <div class="d-flex flex-column gap-6" style="max-width: 24rem">
      <df-form-field class="departure-field">
        <df-label>Departure</df-label>
        <df-date-input
          class="departure-input"
          placeholder="YYYY-MM-DD"
          [formField]="tripForm.departure"
          [textAdapter]="format()"
          [minDate]="minDate"
          [maxDate]="maxDate"
        />
        <df-hint>Between May 4 and June 20, 2026</df-hint>
        <df-error on="required">Choose a departure date</df-error>
        <df-error on="parse">Enter a valid date</df-error>
      </df-form-field>
      <output class="departure-value">{{ tripForm.departure().value() | json }}</output>
      <output class="departure-touched">{{ tripForm.departure().touched() }}</output>

      <df-form-field>
        <df-label>Disabled date</df-label>
        <df-date-input class="disabled-input" disabled [value]="minDate" />
      </df-form-field>

      <div class="d-flex gap-4">
        <df-form-field>
          <df-label>Outbound</df-label>
          <df-date-input class="outbound-input" [picker]="shared" [(value)]="outbound" />
        </df-form-field>
        <df-form-field>
          <df-label>Return</df-label>
          <df-date-input class="return-input" [picker]="shared" [(value)]="inbound" />
        </df-form-field>
      </div>
      <output class="shared-value">{{ [outbound(), inbound()] | json }}</output>
    </div>

    <df-datepicker-panel #shared>
      <ng-template><df-datepicker class="shared-calendar" showWeekNumbers /></ng-template>
    </df-datepicker-panel>
  `
})
export class DatepickerInput {
  readonly minDate: DfDate = { year: 2026, month: 5, day: 4 };
  readonly maxDate: DfDate = { year: 2026, month: 6, day: 20 };
  readonly format = signal<DfDateTextFormat>('iso');
  private readonly tripModel = signal<{ departure: DfDate | null }>({ departure: { year: 2026, month: 5, day: 12 } });
  readonly tripForm = form(this.tripModel, (path) => {
    required(path.departure);
  });
  readonly outbound = signal<DfDate | null>({ year: 2026, month: 5, day: 12 });
  readonly inbound = signal<DfDate | null>(null);
}
