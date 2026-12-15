/** Control navigation and zoom through two-way signals without selecting a date. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { DfDatepicker, DfSingleDateSelection } from '@design-factory/angular/datepicker';
import type { DfDate, DfDatepickerView } from '../types';

@Component({
  selector: 'example-zoom-navigation',
  imports: [DfDatepicker, DfSingleDateSelection],
  template: `
    <df-datepicker dfSingleDate [(value)]="departure" [(displayDate)]="displayDate" [(view)]="view" />
    <button type="button" (click)="showYearChoices()">Browse years around 2030</button>
    <button type="button" (click)="showMarch()">Show March 2027</button>
    <p>Current view: {{ view() }}</p>
  `
})
export class ZoomNavigationExample {
  private readonly departure = signal<DfDate | null>(null);
  private readonly displayDate = signal<DfDate>({ year: 2027, month: 3, day: 1 });
  private readonly view = signal<DfDatepickerView>('days');

  private showYearChoices(): void {
    this.displayDate.set({ year: 2030, month: 1, day: 1 });
    this.view.set('years');
  }

  private showMarch(): void {
    this.displayDate.set({ year: 2027, month: 3, day: 1 });
    this.view.set('days');
  }
}
