/** Observe day hover and focus independently without committing any selection. Review-only: proposed DF runtime imports are not implemented yet. */
import { Component, signal } from '@angular/core';
import { DfDatepicker } from '@design-factory/angular/datepicker';
import type { DfDate } from '../types';

@Component({
  selector: 'example-hover-and-focus',
  imports: [DfDatepicker],
  template: `
    <df-datepicker (dateHover)="hoveredDate.set($event)" (dateFocus)="focusedDate.set($event)" />
    <p>Hovered day: {{ hoveredDate()?.day ?? 'none' }}</p>
    <p>Focused day: {{ focusedDate()?.day ?? 'none' }}</p>
  `
})
export class HoverAndFocusExample {
  private readonly hoveredDate = signal<DfDate | null>(null);
  private readonly focusedDate = signal<DfDate | null>(null);
}
