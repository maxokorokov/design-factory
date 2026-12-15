import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { disabled, form, FormField, readonly, required } from '@angular/forms/signals';
import { DfError, DfFormField, DfLabel } from '@design-factory/angular/form-field';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { DfDateInput } from './date-input';
import { DfDatepicker } from './datepicker';
import { DfDatepickerDayTemplate } from './datepicker.templates';
import { DfDatepickerPanel } from './datepicker-panel';
import type { DfDate, DfDateTextAdapter, DfDateTextFormat } from './datepicker.types';

@Component({
  template: `
    <df-form-field>
      <df-label>Departure</df-label>
      <df-date-input
        class="departure"
        [formField]="tripForm.departure"
        [textAdapter]="textAdapter()"
        [headerTemplate]="showHeader() ? header : undefined"
        [footerTemplate]="showFooter() ? footer : undefined"
        (touch)="touched()"
      />
      <df-error on="parse">Enter a valid date</df-error>
    </df-form-field>
    <ng-template #header>Choose departure</ng-template>
    <ng-template #footer>Departure actions</ng-template>
    <df-date-input class="outbound" #outboundInput [picker]="shared" [(value)]="outbound" displayMonths="2" />
    <df-date-input
      class="inbound"
      #inboundInput
      [picker]="shared"
      [(value)]="inbound"
      [minDate]="outbound() ?? undefined"
      [dayTemplate]="inboundDay"
    />
    <df-datepicker-panel #shared [animated]="false">
      <ng-template>
        <df-datepicker class="shared-calendar" [minDate]="{ year: 2026, month: 5, day: 5 }" [dayTemplate]="sharedDay" />
      </ng-template>
    </df-datepicker-panel>
    <ng-template dfDatepickerDay #sharedDay let-date
      ><i class="shared-day">{{ date.day }}</i></ng-template
    >
    <ng-template dfDatepickerDay #inboundDay let-date
      ><i class="inbound-day">{{ date.day }}</i></ng-template
    >
  `,
  imports: [
    DfDateInput,
    DfDatepicker,
    DfDatepickerDayTemplate,
    DfDatepickerPanel,
    DfError,
    DfFormField,
    DfLabel,
    FormField
  ]
})
class DateInputHost {
  readonly input = viewChild.required(DfDateInput);
  readonly showHeader = signal(false);
  readonly showFooter = signal(false);
  readonly outboundInput = viewChild.required<DfDateInput>('outboundInput');
  readonly inboundInput = viewChild.required<DfDateInput>('inboundInput');
  readonly textAdapter = signal<DfDateTextFormat | DfDateTextAdapter>('iso');
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly touched = vi.fn();
  readonly model = signal<{ departure: DfDate | null }>({ departure: { year: 2026, month: 5, day: 12 } });
  readonly tripForm = form(this.model, (path) => {
    required(path.departure);
    disabled(path.departure, { when: () => this.disabled() });
    readonly(path.departure, { when: () => this.readonly() });
  });
  readonly outbound = signal<DfDate | null>({ year: 2026, month: 5, day: 12 });
  readonly inbound = signal<DfDate | null>({ year: 2026, month: 5, day: 20 });
}

const setup = async () => {
  const fixture = TestBed.createComponent(DateInputHost);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  const query = <T extends HTMLElement = HTMLElement>(selector: string) =>
    element.ownerDocument.querySelector<T>(selector);
  const nativeInput = (control: string) => query<HTMLInputElement>(`${control} input`)!;
  const toggle = (control: string) => query<HTMLButtonElement>(`${control} .df-datepicker-toggle`)!;
  const type = async (control: string, text: string) => {
    const input = nativeInput(control);
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const isOpen = (control: string) => toggle(control).classList.contains('df-show');
  const day = (label: string) => query(`.df-datepicker-panel [aria-label$="${label}"]`)!;
  return { fixture, host: fixture.componentInstance, query, nativeInput, toggle, isOpen, type, day };
};

describe('DfDateInput', () => {
  // The generated panel is a popover from the `sm` breakpoint.
  beforeAll(() => page.viewport(1024, 768));

  test('should render a labelled text input with a calendar button', async () => {
    const { query, nativeInput, toggle } = await setup();

    const input = nativeInput('.departure');
    expect(input.value).toBe('2026-05-12');
    expect(query('df-label label')?.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(query('.departure')?.hasAttribute('id')).toBe(false);
    expect(toggle('.departure').getAttribute('aria-label')).toBe('Open calendar');
  });

  test('should parse typed text and report invalid text as a parse error', async () => {
    const { fixture, host, query, nativeInput, type } = await setup();

    nativeInput('.departure').focus();
    await type('.departure', '2026-06-01');
    expect(host.model().departure).toEqual({ year: 2026, month: 6, day: 1 });

    await type('.departure', '');
    expect(host.model().departure).toBeNull();

    await type('.departure', '2026-13-01');
    expect(host.model().departure).toBeNull();
    expect(host.tripForm.departure().errors()).toContainEqual(expect.objectContaining({ kind: 'parse' }));

    nativeInput('.outbound').focus();
    await fixture.whenStable();
    expect(nativeInput('.departure').value).toBe('2026-13-01');
    expect(nativeInput('.departure').classList).toContain('df-input-invalid');
    expect(query('df-error')?.textContent).toContain('Enter a valid date');
  });

  test('should reformat valid text when the input loses focus', async () => {
    const { fixture, host, nativeInput, type } = await setup();
    host.textAdapter.set('day-first');
    await fixture.whenStable();
    expect(nativeInput('.departure').value).toBe('12/05/2026');

    await type('.departure', '3/6/2026');
    expect(host.model().departure).toEqual({ year: 2026, month: 6, day: 3 });
    expect(nativeInput('.departure').value).toBe('3/6/2026');

    nativeInput('.departure').dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(nativeInput('.departure').value).toBe('03/06/2026');
  });

  test('should use a custom text adapter', async () => {
    const { fixture, host, nativeInput, type } = await setup();
    host.textAdapter.set({
      format: (date) => (date ? `${date.day}.${date.month}` : ''),
      parse: (text) => {
        const [day, month] = text.split('.').map(Number);
        return day && month ? { year: 2026, month, day } : null;
      }
    });
    await fixture.whenStable();
    expect(nativeInput('.departure').value).toBe('12.5');

    await type('.departure', '1.7');
    expect(host.model().departure).toEqual({ year: 2026, month: 7, day: 1 });
  });

  test('renders only the supplied templates in the generated popover', async () => {
    const { fixture, host, query } = await setup();
    await host.input().open();
    const popover = query('.departure df-popover-window')!;
    expect(popover.querySelector('df-datepicker-header')).toBeNull();
    expect(popover.querySelector('df-datepicker-footer')).toBeNull();

    host.showHeader.set(true);
    host.showFooter.set(true);
    await fixture.whenStable();
    const header = popover.querySelector('df-datepicker-header')!;
    expect(header.checkVisibility()).toBe(true);
    expect(header.textContent).toBe('Choose departure');
    expect(popover.getAttribute('aria-labelledby')).toBe(header.id);
    expect(popover.querySelector('df-datepicker-footer')?.textContent).toBe('Departure actions');

    host.showHeader.set(false);
    await fixture.whenStable();
    expect(popover.querySelector('df-datepicker-header')).toBeNull();
    expect(popover.getAttribute('aria-labelledby')).toBe(query('df-label label')?.id);
    expect(popover.querySelector('df-datepicker-footer')?.textContent).toBe('Departure actions');
  });

  test('should pick a date from the generated panel, close it and return focus to the button', async () => {
    const { fixture, host, query, nativeInput, toggle, isOpen, day } = await setup();

    toggle('.departure').click();
    await fixture.whenStable();
    expect(isOpen('.departure')).toBe(true);
    await vi.waitFor(() => expect(toggle('.departure').getAttribute('aria-expanded')).toBe('true'));
    expect(toggle('.departure').getAttribute('aria-haspopup')).toBe('dialog');
    expect(query('.departure df-popover-window')?.getAttribute('aria-labelledby')).toBe(query('df-label label')?.id);
    await vi.waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toMatch(/May 12, 2026$/));

    day('May 20, 2026').click();
    await fixture.whenStable();

    expect(host.model().departure).toEqual({ year: 2026, month: 5, day: 20 });
    expect(nativeInput('.departure').value).toBe('2026-05-20');
    await vi.waitFor(() => expect(isOpen('.departure')).toBe(false));
    expect(document.activeElement).toBe(toggle('.departure'));
  });

  test('should toggle the panel and not open it while disabled', async () => {
    const { fixture, host, toggle, isOpen } = await setup();

    toggle('.departure').click();
    await fixture.whenStable();
    expect(isOpen('.departure')).toBe(true);
    toggle('.departure').click();
    await fixture.whenStable();
    await vi.waitFor(() => expect(isOpen('.departure')).toBe(false));

    host.disabled.set(true);
    await fixture.whenStable();
    expect(toggle('.departure').disabled).toBe(true);
    await host.input().open();
    expect(isOpen('.departure')).toBe(false);
  });

  test('should support readonly by keeping the input readonly, closing any open panel and blocking opening', async () => {
    const { fixture, host, nativeInput, toggle, isOpen } = await setup();

    toggle('.departure').click();
    await fixture.whenStable();
    expect(isOpen('.departure')).toBe(true);

    host.readonly.set(true);
    await fixture.whenStable();
    await vi.waitFor(() => expect(isOpen('.departure')).toBe(false));
    expect(nativeInput('.departure').readOnly).toBe(true);
    expect(nativeInput('.departure').disabled).toBe(false);
    expect(toggle('.departure').disabled).toBe(true);

    await host.input().open();
    expect(isOpen('.departure')).toBe(false);
  });

  test('should keep the external calendar layout and switch constraints with the active control', async () => {
    const { fixture, toggle, day, query } = await setup();
    toggle('.inbound').click();
    await fixture.whenStable();
    expect(day('May 11, 2026').getAttribute('aria-disabled')).toBe('true');
    expect(day('May 12, 2026').hasAttribute('aria-disabled')).toBe(false);

    toggle('.outbound').click();
    await fixture.whenStable();
    await vi.waitFor(() => expect(day('May 11, 2026').hasAttribute('aria-disabled')).toBe(false));
    expect(day('May 4, 2026').getAttribute('aria-disabled')).toBe('true');
    expect(query('.shared-calendar')?.querySelectorAll('[role="grid"]')).toHaveLength(1);
  });

  test('switches the displayed date with the owner, clamps overrides and leaves both values intact', async () => {
    const { fixture, host, query } = await setup();
    const inbound = { year: 2027, month: 3, day: 2 };
    host.inbound.set(inbound);
    await fixture.whenStable();
    await host.outboundInput().open({ displayDate: { year: 2026, month: 7, day: 15 } });
    expect(document.activeElement?.getAttribute('aria-label')).toContain('July 15, 2026');
    query('.shared-calendar .df-datepicker-next')!.click();
    await fixture.whenStable();
    await host.inboundInput().open();
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-label')).toContain('March 2, 2027');
    await host.inboundInput().open({ displayDate: { year: 2026, month: 4, day: 15 } });
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-label')).toContain('May 12, 2026');
    expect(host.inbound()).toEqual(inbound);
    expect(host.outbound()).toEqual({ year: 2026, month: 5, day: 12 });
  });

  test('should switch a shared picker to the control that opened it', async () => {
    const { fixture, host, query, toggle, day } = await setup();
    const selected = () => query('.shared-calendar [aria-selected="true"]')?.getAttribute('aria-label');

    toggle('.outbound').click();
    await fixture.whenStable();
    expect(selected()).toMatch(/May 12, 2026$/);
    expect(toggle('.outbound').classList).toContain('df-show');
    // The calendar template applies unless the owning control sets its own.
    expect(query('.shared-calendar .shared-day')).not.toBeNull();

    toggle('.inbound').click();
    await fixture.whenStable();
    await vi.waitFor(() => expect(selected()).toMatch(/May 20, 2026$/));
    expect(toggle('.outbound').classList).not.toContain('df-show');
    expect(toggle('.inbound').classList).toContain('df-show');
    expect(query('.shared-calendar .inbound-day')).not.toBeNull();
    expect(query('.shared-calendar .shared-day')).toBeNull();

    day('May 25, 2026').click();
    await fixture.whenStable();
    expect(host.inbound()).toEqual({ year: 2026, month: 5, day: 25 });
    expect(host.outbound()).toEqual({ year: 2026, month: 5, day: 12 });
  });

  test('should mark the control touched when focus leaves it', async () => {
    const { fixture, host, nativeInput } = await setup();

    nativeInput('.departure').focus();
    nativeInput('.outbound').focus();
    await fixture.whenStable();

    expect(host.touched).toHaveBeenCalledOnce();
    expect(host.tripForm.departure().touched()).toBe(true);
  });

  test('should clear and reset the value', async () => {
    const { fixture, host, nativeInput, type } = await setup();

    await type('.departure', 'invalid');
    host.input().clear();
    await fixture.whenStable();
    expect(host.model().departure).toBeNull();
    expect(nativeInput('.departure').value).toBe('');
    expect(host.tripForm.departure().errors()).not.toContainEqual(expect.objectContaining({ kind: 'parse' }));
  });
});
