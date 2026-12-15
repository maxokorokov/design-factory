/** Keep a single-date draft outside the panel and commit only through Apply. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import {
  DfDatepicker,
  DfDatepickerPanel,
  DfDatepickerHeader,
  DfDatepickerFooter,
  DfSingleDateSelection
} from '@design-factory/angular/datepicker';
import type { DfDate } from '../types';
import type { DfDatepickerPanelApi } from '../angular';

@Component({
  selector: 'example-apply-cancel',
  imports: [DfDatepicker, DfDatepickerPanel, DfDatepickerHeader, DfDatepickerFooter, DfSingleDateSelection],
  template: `
    <button #trigger type="button" (click)="openPicker(panel, trigger)">Choose date</button>
    <df-datepicker-panel #panel closeOnSelect="false">
      <ng-template>
        <df-datepicker-header>Choose a date</df-datepicker-header>
        <df-datepicker dfSingleDate [(value)]="draft" [disabled]="!panel.opened()" />
        <df-datepicker-footer>
          <button type="button" [disabled]="!panel.opened()" (click)="draft.set(null)">Clear</button>
          <button type="button" [disabled]="!panel.opened()" (click)="cancel(panel)">Cancel</button>
          <button type="button" [disabled]="!panel.opened()" (click)="apply(panel)">Apply</button>
        </df-datepicker-footer>
      </ng-template>
    </df-datepicker-panel>
    <p>Committed date: {{ value()?.year }}-{{ value()?.month }}-{{ value()?.day }}</p>
  `
})
export class ApplyCancelExample {
  private readonly value = signal<DfDate | null>(null);
  private readonly draft = signal<DfDate | null>(null);

  private openPicker(panel: DfDatepickerPanelApi, trigger: HTMLElement): void {
    this.draft.set(this.value());
    void panel.open({ anchor: trigger });
  }

  private apply(panel: DfDatepickerPanelApi): void {
    this.value.set(this.draft());
    void panel.close();
  }

  private cancel(panel: DfDatepickerPanelApi): void {
    this.draft.set(null);
    void panel.close();
  }

  // Escape/outside dismissal never commits; the next opening replaces the draft with the current value.
  // This standalone transaction example is not a complete form wrapper. Reset, external writes during editing,
  // close-start cleanup and shared-owner transitions still need implementation integration and tests.
}
