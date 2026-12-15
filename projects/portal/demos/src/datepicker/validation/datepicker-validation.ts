import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, required, validate } from '@angular/forms/signals';
import { DfButton } from '@design-factory/angular/button';
import { DfDateInput, DfDateRangeInput, type DfDate, type DfDateRange } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel, DfError } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-validation',
  imports: [FormField, FormRoot, DfButton, DfFormField, DfLabel, DfError, DfDateInput, DfDateRangeInput, JsonPipe],
  template: `
    <form [formRoot]="booking" class="d-flex flex-column gap-5" style="max-width: 28rem">
      <df-form-field>
        <df-label>Departure</df-label>
        <df-date-input [formField]="booking.departure" placeholder="YYYY-MM-DD" />
        <df-error on="required parse">Enter a valid departure date.</df-error>
      </df-form-field>
      <df-form-field>
        <df-label>Hotel stay</df-label>
        <df-date-range-input
          [formField]="booking.stay"
          startLabel="Check-in"
          endLabel="Check-out"
          placeholder="YYYY-MM-DD"
        />
        <df-error on="parse incomplete">Enter valid dates for both check-in and check-out.</df-error>
        <df-error on="order">Check-out must follow check-in.</df-error>
      </df-form-field>
      <div class="d-flex gap-3">
        <button dfButton type="submit">Submit</button>
        <button dfButton type="button" appearance="outline" (click)="reset()">Reset form</button>
      </div>
      @if (submitted(); as last) {
        <output>
          Last submission <code>{{ last | json }}</code>
        </output>
      }
    </form>
  `
})
export class DfDemoDatepickerValidation {
  readonly initial: { departure: DfDate | null; stay: DfDateRange } = {
    departure: null,
    stay: { start: null, end: null }
  };
  readonly model = signal(this.initial);
  readonly submitted = signal<typeof this.initial | null>(null);
  readonly booking = form(
    this.model,
    (path) => {
      required(path.departure);
      validate(path.stay, ({ value }) => {
        const { start, end } = value();
        if (!start || !end) return { kind: 'incomplete' };
        return this.dateKey(end) <= this.dateKey(start) ? { kind: 'order' } : null;
      });
    },
    {
      submission: {
        action: () => {
          this.submitted.set(this.model());
          return Promise.resolve();
        }
      }
    }
  );

  private dateKey(date: DfDate): number {
    return date.year * 10000 + date.month * 100 + date.day;
  }

  reset(): void {
    this.booking().reset(this.initial);
    this.submitted.set(null);
  }
}
