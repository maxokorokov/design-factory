import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DfButton } from '@design-factory/angular/button';
import {
  DfDatepicker,
  DfDatepickerFooter,
  DfDatepickerHeader,
  DfDatepickerPanel,
  DfSingleDateSelection,
  type DfDate
} from '@design-factory/angular/datepicker';

@Component({
  imports: [
    DfButton,
    DfDatepicker,
    DfDatepickerFooter,
    DfDatepickerHeader,
    DfDatepickerPanel,
    DfSingleDateSelection,
    JsonPipe
  ],
  template: `
    <div class="d-flex flex-column gap-3 align-items-start">
      <input class="panel-other form-control" aria-label="Other field" />
      <div #field class="panel-field d-flex gap-2 align-items-center border rounded p-2">
        <input class="panel-input form-control" aria-label="Date" [value]="value() | json" readonly />
        <button
          #trigger
          type="button"
          class="panel-trigger"
          (click)="panel.open({ anchor: field, trigger, returnFocus: input })"
        >
          Open calendar
        </button>
      </div>
      <button #input type="button" class="panel-return-focus">Return focus target</button>
      <div #applyField class="apply-field d-flex gap-2 align-items-center border rounded p-2">
        <input class="apply-input form-control" aria-label="Applied date" [value]="applied() | json" readonly />
        <button
          #applyTrigger
          type="button"
          class="apply-trigger"
          (click)="apply.open({ anchor: applyField, trigger: applyTrigger })"
        >
          Open calendar with footer
        </button>
      </div>
      <button #modalTrigger type="button" class="modal-trigger" (click)="modal.open({ anchor: modalTrigger })">
        Open modal calendar
      </button>
      <output class="modal-value">{{ modalValue() | json }}</output>
      <output class="panel-events">{{ events().join(', ') }}</output>
      <output class="panel-opened">{{ panel.opened() }}</output>
    </div>

    <df-datepicker-panel #panel (shown)="log('shown')" (hidden)="log('hidden')">
      <ng-template>
        <df-datepicker-header>Select date</df-datepicker-header>
        <df-datepicker dfSingleDate [(value)]="value" />
      </ng-template>
    </df-datepicker-panel>

    <df-datepicker-panel #apply closeOnSelect="false" (hidden)="draft.set(applied())">
      <ng-template>
        <df-datepicker-header>Select date</df-datepicker-header>
        <df-datepicker dfSingleDate [(value)]="draft" />
        <df-datepicker-footer>
          <button dfButton appearance="text" size="lg" class="apply-clear" (click)="draft.set(null)">Clear</button>
          <span class="d-flex gap-3">
            <button dfButton appearance="text" size="lg" (click)="apply.close()">Cancel</button>
            <button dfButton appearance="text" size="lg" (click)="applied.set(draft()); apply.close()">Done</button>
          </span>
        </df-datepicker-footer>
      </ng-template>
    </df-datepicker-panel>

    <df-datepicker-panel #modal ariaLabel="Modal calendar">
      <ng-template>
        <df-datepicker dfSingleDate [(value)]="modalValue" />
      </ng-template>
    </df-datepicker-panel>
  `
})
export class DatepickerPanel {
  readonly value = signal<DfDate | null>({ year: 2026, month: 5, day: 12 });
  readonly applied = signal<DfDate | null>({ year: 2026, month: 5, day: 12 });
  readonly draft = signal<DfDate | null>(this.applied());
  readonly modalValue = signal<DfDate | null>(null);
  readonly events = signal<string[]>([]);

  log(event: string): void {
    this.events.update((events) => [...events, event]);
  }
}
