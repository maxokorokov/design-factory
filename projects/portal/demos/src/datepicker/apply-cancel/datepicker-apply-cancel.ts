import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import {
  DfDatepicker,
  DfDatepickerPanel,
  DfDatepickerHeader,
  DfDatepickerFooter,
  DfSingleDateSelection,
  type DfDate
} from '@design-factory/angular/datepicker';

@Component({
  selector: 'df-demo-datepicker-apply-cancel',
  imports: [
    DfDatepicker,
    DfDatepickerPanel,
    DfDatepickerHeader,
    DfDatepickerFooter,
    DfSingleDateSelection,
    DfButton,
    JsonPipe
  ],
  template: `
    <button dfButton (click)="open(panel, $event)">Edit departure</button>
    <p class="mt-4 mb-0">
      Committed <code>{{ committed() | json }}</code>
    </p>
    <df-datepicker-panel #panel closeOnSelect="false" (hidden)="draft.set(committed())">
      <ng-template>
        <df-datepicker-header>Edit departure</df-datepicker-header>
        <df-datepicker dfSingleDate [(value)]="draft" />
        <p class="mb-0">
          Draft <code>{{ draft() | json }}</code>
        </p>
        <df-datepicker-footer>
          <button dfButton appearance="text" (click)="draft.set(null)">Clear</button>
          <div class="d-flex gap-3">
            <button dfButton appearance="outline" (click)="panel.close()">Cancel</button>
            <button dfButton (click)="committed.set(draft()); panel.close()">Apply</button>
          </div>
        </df-datepicker-footer>
      </ng-template>
    </df-datepicker-panel>
  `
})
export class DfDemoDatepickerApplyCancel {
  readonly committed = signal<DfDate | null>({ year: 2027, month: 5, day: 12 });
  readonly draft = signal<DfDate | null>(null);

  open(panel: DfDatepickerPanel, event: MouseEvent): void {
    this.draft.set(this.committed());
    void panel.open({ anchor: event.currentTarget as HTMLButtonElement });
  }
}
