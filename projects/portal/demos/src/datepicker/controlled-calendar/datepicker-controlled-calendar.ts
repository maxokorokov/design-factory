import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import { DfDatepicker, type DfDate } from '@design-factory/angular/datepicker';

@Component({
  selector: 'df-demo-datepicker-controlled-calendar',
  imports: [DfDatepicker, DfButton, JsonPipe],
  template: `
    <div class="d-flex flex-wrap gap-5 align-items-start">
      <df-datepicker
        aria-label="Travel days"
        [selectedDates]="selected()"
        (dateSelect)="toggle($event)"
        (dateHover)="hovered.set($event)"
        (dateFocus)="focused.set($event)"
      />
      <div>
        <p>
          Hover <code>{{ hovered() | json }}</code><br />Focus <code>{{ focused() | json }}</code>
        </p>
        <strong>Travel days ({{ selected().length }})</strong>
        <ul>
          @for (date of selected(); track date) {
            <li>
              <code>{{ date | json }}</code>
            </li>
          }
        </ul>
        <button dfButton appearance="outline" (click)="selected.set([])">Clear dates</button>
      </div>
    </div>
  `
})
export class DfDemoDatepickerControlledCalendar {
  readonly selected = signal<DfDate[]>([]);
  readonly hovered = signal<DfDate | null>(null);
  readonly focused = signal<DfDate | null>(null);

  toggle(date: DfDate): void {
    const dates = this.selected();
    const match = dates.find((d) => d.year === date.year && d.month === date.month && d.day === date.day);
    this.selected.set(match ? dates.filter((d) => d !== match) : [...dates, date]);
  }
}
