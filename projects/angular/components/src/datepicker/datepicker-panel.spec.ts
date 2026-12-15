import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { DfDatepicker } from './datepicker';
import { DfDateRangeSelection, DfSingleDateSelection } from './datepicker.selection';
import type { DfDate, DfDateRange } from './datepicker.types';
import { DfDatepickerFooter, DfDatepickerHeader, DfDatepickerPanel } from './datepicker-panel';

@Component({
  template: `
    <div #anchor class="anchor">
      <button #trigger type="button" class="trigger">Open</button>
    </div>
    <button #returnFocus type="button" class="return-focus">Return</button>
    <df-datepicker-panel
      [animated]="false"
      [ariaLabel]="ariaLabel()"
      [ariaLabelledBy]="ariaLabelledBy()"
      [closeOnSelect]="closeOnSelect()"
      (shown)="onShown()"
      (hidden)="onHidden()"
    >
      <ng-template>
        @if (header()) {
          <df-datepicker-header id="panel-header">Select date</df-datepicker-header>
        }
        @if (range()) {
          <df-datepicker dfDateRange [(value)]="rangeValue" [displayDate]="{ year: 2026, month: 5, day: 1 }" />
        } @else {
          <df-datepicker dfSingleDate [(value)]="value" />
        }
        <df-datepicker-footer><button type="button">Done</button></df-datepicker-footer>
      </ng-template>
    </df-datepicker-panel>
  `,
  imports: [
    DfDatepicker,
    DfDatepickerFooter,
    DfDatepickerHeader,
    DfDatepickerPanel,
    DfDateRangeSelection,
    DfSingleDateSelection
  ]
})
class PanelHost {
  readonly panel = viewChild.required(DfDatepickerPanel);
  readonly header = signal(true);
  readonly ariaLabel = signal<string | undefined>('Calendar');
  readonly ariaLabelledBy = signal<string | undefined>(undefined);
  readonly closeOnSelect = signal(true);
  readonly range = signal(false);
  readonly value = signal<DfDate | null>({ year: 2026, month: 5, day: 12 });
  readonly rangeValue = signal<DfDateRange>({ start: null, end: null });
  readonly onShown = vi.fn();
  readonly onHidden = vi.fn();
}

const setup = async (width = 576) => {
  await page.viewport(width, 768);
  const fixture = TestBed.createComponent(PanelHost);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  const query = (selector: string) => element.ownerDocument.querySelector<HTMLElement>(selector);
  const open = () =>
    fixture.componentInstance.panel().open({
      anchor: query('.anchor')!,
      trigger: query('.trigger')!,
      returnFocus: query('.return-focus')!
    });
  return { fixture, host: fixture.componentInstance, query, open };
};

const isFocusedCell = (container: Element | null) =>
  !!container?.contains(document.activeElement) && document.activeElement!.classList.contains('df-datepicker-cell');

describe('DfDatepickerPanel', () => {
  test('should open a popover labelled by its header and return focus when closed', async () => {
    const { fixture, host, query, open } = await setup();

    await open();
    await fixture.whenStable();

    const popover = query('df-popover-window');
    expect(popover?.getAttribute('role')).toBe('dialog');
    expect(popover?.getAttribute('aria-labelledby')).toBe('panel-header');
    expect(popover?.hasAttribute('aria-label')).toBe(false);
    expect(query('df-datepicker-header')?.hidden).toBe(false);
    expect(query('df-datepicker-footer')?.hidden).toBe(false);
    expect(query('.trigger')?.getAttribute('aria-expanded')).toBe('true');
    expect(host.panel().opened()).toBe(true);
    expect(host.onShown).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(isFocusedCell(popover)).toBe(true));

    await host.panel().close();
    await fixture.whenStable();

    expect(query('df-popover-window')).toBeNull();
    expect(host.panel().opened()).toBe(false);
    expect(host.onHidden).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(query('.return-focus'));
  });

  test('should focus a requested date for one opening without changing the selection', async () => {
    const { fixture, host, query, open } = await setup();
    await host.panel().open({ anchor: query('.anchor')!, displayDate: { year: 2027, month: 7, day: 1 } });
    await fixture.whenStable();
    await vi.waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toContain('July 1, 2027'));
    expect(host.value()).toEqual({ year: 2026, month: 5, day: 12 });
    await host.panel().close();
    await open();
    await fixture.whenStable();
    await vi.waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toContain('May 12, 2026'));
    await host.panel().close();
  });

  test('should label the modal dialog with ariaLabel or ariaLabelledBy', async () => {
    const { fixture, host, query, open } = await setup(575);
    host.header.set(false);
    await fixture.whenStable();

    await open();
    await fixture.whenStable();

    const dialog = query('df-datepicker-panel dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('df-datepicker-header')).toBeNull();
    expect(dialog.querySelector('df-datepicker-footer')?.textContent).toBe('Done');
    expect(dialog.getAttribute('aria-label')).toBe('Calendar');
    expect(dialog.hasAttribute('aria-labelledby')).toBe(false);
    await vi.waitFor(() => expect(isFocusedCell(dialog)).toBe(true));

    host.ariaLabelledBy.set('external-label');
    await fixture.whenStable();
    expect(dialog.getAttribute('aria-labelledby')).toBe('external-label');
    expect(dialog.hasAttribute('aria-label')).toBe(false);

    await host.panel().close();
    expect(dialog.open).toBe(false);
    expect(host.onHidden).toHaveBeenCalledOnce();
  });

  test('should move an open panel from a popover to a modal below 576px', async () => {
    const { fixture, host, query, open } = await setup();

    await open();
    await fixture.whenStable();
    expect(query('df-popover-window')).not.toBeNull();

    await page.viewport(575, 768);
    await fixture.whenStable();

    await vi.waitFor(() => expect((query('df-datepicker-panel dialog') as HTMLDialogElement | null)?.open).toBe(true));
    expect(query('df-popover-window')).toBeNull();
    expect(query('df-datepicker-header')?.hidden).toBe(false);
    expect(query('df-datepicker-footer')?.hidden).toBe(false);
    expect(host.panel().opened()).toBe(true);
    expect(host.onShown).toHaveBeenCalledOnce();
    expect(host.onHidden).not.toHaveBeenCalled();
  });

  test('should close after a date is selected unless closeOnSelect is disabled', async () => {
    const { fixture, host, query, open } = await setup();
    const day = (label: string) => query(`df-popover-window [aria-label$="${label}"]`)!;

    await open();
    await fixture.whenStable();
    day('May 20, 2026').click();
    await fixture.whenStable();

    expect(host.value()).toEqual({ year: 2026, month: 5, day: 20 });
    expect(host.panel().opened()).toBe(false);

    host.closeOnSelect.set(false);
    await open();
    await fixture.whenStable();
    day('May 21, 2026').click();
    await fixture.whenStable();

    expect(host.value()).toEqual({ year: 2026, month: 5, day: 21 });
    expect(host.panel().opened()).toBe(true);
  });

  test('should close a range panel once the range end is selected', async () => {
    const { fixture, host, query, open } = await setup();
    const day = (label: string) => query(`df-popover-window [aria-label$="${label}"]`)!;
    host.range.set(true);
    await fixture.whenStable();

    await open();
    await fixture.whenStable();
    day('May 20, 2026').click();
    await fixture.whenStable();
    expect(host.panel().opened()).toBe(true);

    day('May 22, 2026').click();
    await fixture.whenStable();
    expect(host.rangeValue()).toEqual({
      start: { year: 2026, month: 5, day: 20 },
      end: { year: 2026, month: 5, day: 22 }
    });
    expect(host.panel().opened()).toBe(false);
  });
});
