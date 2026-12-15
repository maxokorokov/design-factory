import { Component } from '@angular/core';
import { DfDatepicker } from '@design-factory/angular/datepicker';

@Component({
  imports: [DfDatepicker],
  template: `<df-datepicker [displayDate]="{ year: 2026, month: 5, day: 1 }" />`
})
export class DatepickerBasic {}
