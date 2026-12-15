import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import { DfDateRangeInput, type DfDateRange } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-responsive',
  imports: [DfDateRangeInput, DfFormField, DfLabel, DfButton],
  host: { class: 'd-block p-5' },
  template: `
    <df-form-field style="max-width: 26rem">
      <df-label>Stay</df-label>
      <df-date-range-input
        [(value)]="dates"
        displayMonths="2"
        showOutsideDays="false"
        [headerTemplate]="header"
        [footerTemplate]="footer"
      />
    </df-form-field>
    <ng-template #header>Choose stay dates</ng-template>
    <ng-template #footer let-close="close">
      <button dfButton (click)="close()">Done</button>
    </ng-template>
  `
})
export class DfDemoDatepickerResponsive {
  readonly dates = signal<DfDateRange>({ start: { year: 2027, month: 5, day: 12 }, end: null });
}
