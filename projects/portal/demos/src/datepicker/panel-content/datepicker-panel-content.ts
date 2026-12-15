import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import { DfDateInput, type DfDate } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';

@Component({
  selector: 'df-demo-datepicker-panel-content',
  imports: [DfDateInput, DfFormField, DfLabel, DfButton],
  template: `
    <df-form-field style="max-width: 22rem">
      <df-label>Departure</df-label>
      <df-date-input #input [(value)]="date" [headerTemplate]="header" [footerTemplate]="footer" />
    </df-form-field>
    <ng-template #header>Choose departure</ng-template>
    <ng-template #footer let-close="close">
      <button dfButton appearance="text" (click)="input.clear()">Clear</button>
      <div class="d-flex gap-3">
        <button dfButton appearance="outline" (click)="selectToday(); close()">Today</button>
        <button dfButton (click)="close()">Close</button>
      </div>
    </ng-template>
  `
})
export class DfDemoDatepickerPanelContent {
  readonly date = signal<DfDate | null>(null);

  selectToday(): void {
    const today = new Date();
    this.date.set({ year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() });
  }
}
