import { Component, signal } from '@angular/core';
import { DfDateInput } from '@design-factory/angular/datepicker';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';
import { DfToggle } from '@design-factory/angular/toggle';

@Component({
  selector: 'df-demo-datepicker-states',
  imports: [DfFormField, DfLabel, DfDateInput, DfToggle],
  template: `
    <div class="d-flex flex-wrap gap-5 mb-5">
      <df-toggle [(checked)]="disabled" aria-label="Disabled">Disabled</df-toggle>
      <df-toggle [(checked)]="readOnly" aria-label="Read only">Read only</df-toggle>
      <df-toggle [(checked)]="required" aria-label="Required">Required</df-toggle>
    </div>
    <div class="d-flex flex-column gap-5" style="max-width: 22rem">
      @for (size of sizes; track size) {
        <df-form-field [size]="size">
          <df-label>Departure ({{ size }})</df-label>
          <df-date-input
            [disabled]="disabled()"
            [readonly]="readOnly()"
            [required]="required()"
            placeholder="YYYY-MM-DD"
          />
        </df-form-field>
      }
    </div>
  `
})
export class DfDemoDatepickerStates {
  readonly sizes = ['sm', 'md', 'lg'] as const;
  readonly disabled = signal(false);
  readonly readOnly = signal(false);
  readonly required = signal(true);
}
