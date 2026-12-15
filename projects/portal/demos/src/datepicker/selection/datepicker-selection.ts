import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import { DfDateInput, type DfDate } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-selection',
  imports: [DfFormField, DfLabel, DfDateInput, DfButton, JsonPipe],
  template: `
    <df-form-field style="max-width: 22rem">
      <df-label>Appointment</df-label>
      <df-date-input #input [(value)]="appointment" placeholder="YYYY-MM-DD" />
    </df-form-field>
    <p class="my-4">
      Value <code>{{ appointment() | json }}</code>
    </p>
    <div class="d-flex flex-wrap gap-3">
      <button dfButton (click)="selectToday()">Select today</button>
      <button dfButton appearance="outline" (click)="input.focus()">Focus</button>
      <button dfButton appearance="outline" (click)="input.reset()">Reset text</button>
      <button dfButton appearance="text" (click)="input.clear()">Clear</button>
    </div>
  `
})
export class DfDemoDatepickerSelection {
  readonly appointment = signal<DfDate | null>({ year: 2027, month: 5, day: 12 });

  selectToday(): void {
    const today = new Date();
    this.appointment.set({ year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() });
  }
}
