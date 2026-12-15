/** Compose header/footer content and observe popup transitions independently of selection. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import {
  DfDatepicker,
  DfDatepickerPanel,
  DfDatepickerHeader,
  DfDatepickerFooter
} from '@design-factory/angular/datepicker';

@Component({
  selector: 'example-panel-content',
  imports: [DfDatepicker, DfDatepickerPanel, DfDatepickerHeader, DfDatepickerFooter],
  template: `
    <button #trigger type="button" (click)="panel.open({ anchor: trigger })">Open calendar</button>
    <df-datepicker-panel
      #panel
      placement="bottom-start"
      container="body"
      [animated]="true"
      (shown)="onPickerShown()"
      (hidden)="onPickerHidden()"
    >
      <ng-template>
        <df-datepicker-header>Choose travel dates</df-datepicker-header>
        <!-- Bare calendar: this example demonstrates navigation and lifecycle, not selection. -->
        <df-datepicker />
        <df-datepicker-footer>
          <span>Dates use your application's calendar locale.</span>
          <button type="button" (click)="panel.close()">Close</button>
        </df-datepicker-footer>
      </ng-template>
    </df-datepicker-panel>
    <p aria-live="polite">{{ lastTransition() }}</p>
  `
})
export class PanelContentExample {
  private readonly lastTransition = signal('Not opened');

  private onPickerShown(): void {
    this.lastTransition.set('Opening transition finished');
  }

  private onPickerHidden(): void {
    this.lastTransition.set('Closing transition finished');
  }
}
