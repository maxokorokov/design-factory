import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import {
  DfDatepicker,
  DfDatepickerHeader,
  DfDatepickerPanel,
  DfDatepickerFooter,
  DfSingleDateSelection,
  type DfDate
} from '@design-factory/angular/datepicker';
import { DfToggle } from '@design-factory/angular/toggle';

@Component({
  selector: 'df-demo-datepicker-panel',
  imports: [
    DfDatepicker,
    DfDatepickerHeader,
    DfDatepickerPanel,
    DfDatepickerFooter,
    DfSingleDateSelection,
    DfButton,
    DfToggle,
    JsonPipe
  ],
  template: `
    <div class="d-flex flex-wrap gap-4 mb-5">
      <df-toggle [(checked)]="above" aria-label="Prefer above">Prefer above</df-toggle>
      <df-toggle [(checked)]="body" aria-label="Attach to body">Attach to body</df-toggle>
      <df-toggle [(checked)]="animated" aria-label="Animate">Animate</df-toggle>
      <df-toggle [(checked)]="autoClose" aria-label="Close on selection">Close on selection</df-toggle>
    </div>
    <div class="d-flex flex-wrap gap-4 align-items-center">
      <button dfButton (click)="open(panel, $event)">Choose date</button>
      <code>{{ date() | json }}</code>
    </div>
    <p class="mt-4 mb-0">
      Open <code>{{ panel.opened() }}</code> · Last events <code>{{ events().join(' → ') || 'none' }}</code>
    </p>
    <df-datepicker-panel
      #panel
      [placement]="above() ? 'top-start bottom-start' : 'bottom-start top-start'"
      [container]="body() ? 'body' : null"
      [animated]="animated()"
      [closeOnSelect]="autoClose()"
      (shown)="log('shown')"
      (hidden)="log('hidden')"
    >
      <ng-template>
        <df-datepicker-header>Choose date</df-datepicker-header>
        <df-datepicker dfSingleDate [(value)]="date" />
        <df-datepicker-footer>
          <button dfButton appearance="text" (click)="panel.close()">Close</button>
        </df-datepicker-footer>
      </ng-template>
    </df-datepicker-panel>
  `
})
export class DfDemoDatepickerPanel {
  readonly date = signal<DfDate | null>(null);
  readonly above = signal(false);
  readonly body = signal(false);
  readonly animated = signal(true);
  readonly autoClose = signal(true);
  readonly events = signal<string[]>([]);

  log(event: string): void {
    this.events.update((events) => [...events.slice(-3), event]);
  }

  open(panel: DfDatepickerPanel, event: MouseEvent): void {
    void panel.open({ anchor: event.currentTarget as HTMLButtonElement });
  }
}
