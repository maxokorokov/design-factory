/** Use the bare calendar and explicitly own selection updates in the application. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { DfDatepicker } from '@design-factory/angular/datepicker';
import type { DfDate } from '../types';

@Component({
  selector: 'example-controlled-calendar',
  imports: [DfDatepicker],
  template: ` <df-datepicker [selectedDates]="selectedDates()" (dateSelect)="selectedDates.set([$event])" /> `
})
export class ControlledCalendarExample {
  private readonly selectedDates = signal<readonly DfDate[]>([]);
}
