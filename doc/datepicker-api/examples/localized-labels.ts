/** Configure translated UI labels at component scope; date labels use application localization. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { DfDatepicker, DfSingleDateSelection } from '@design-factory/angular/datepicker';
import type { DfDate } from '../types';
import { provideDfDatepickerConfig } from '@design-factory/angular/datepicker';

@Component({
  selector: 'example-localized-labels',
  imports: [DfDatepicker, DfSingleDateSelection],

  providers: [
    provideDfDatepickerConfig({
      ariaLabel: $localize`Choose a date`,
      ariaPreviousLabel: $localize`Previous period`,
      ariaNextLabel: $localize`Next period`,
      ariaChooseMonthLabel: $localize`Choose month`,
      ariaChooseYearLabel: $localize`Choose year`,
      ariaWeekNumberLabel: $localize`Week number`,
      ariaOpenCalendarLabel: $localize`Open calendar`
    })
  ],

  template: `
    <df-datepicker
      dfSingleDate
      [(value)]="departure"
      aria-label="Departure date"
      ariaChooseYearLabel="Choose departure year"
    />
  `
})
export class LocalizedLabelsExample {
  private readonly departure = signal<DfDate | null>(null);
}
