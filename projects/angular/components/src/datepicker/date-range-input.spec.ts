import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormField, readonly, required } from '@angular/forms/signals';
import { DfFormField, DfLabel } from '@design-factory/angular/form-field';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { DfDateInput } from './date-input';
import { DfDateRangeInput, DfRangeEnd, DfRangeStart } from './date-range-input';
import { DfDatepicker } from './datepicker';
import { DfDatepickerPanel } from './datepicker-panel';
import type { DfDateRange } from './datepicker.types';

const may = (day: number) => ({ year: 2026, month: 5, day });

@Component({
  template: `
    <df-form-field>
      <df-label>Stay</df-label>
      <df-date-range-input class="stay" [formField]="tripForm.stay" (touch)="touched()" />
    </df-form-field>
    <df-date-range-input class="composed" #trip [(value)]="dates" [readonly]="readonly()">
      <df-form-field>
        <df-label>Departure</df-label>
        <df-date-input dfRangeStart #departure />
      </df-form-field>
      <df-form-field>
        <df-label>Return</df-label>
        <df-date-input dfRangeEnd #returnDate />
      </df-form-field>
    </df-date-range-input>
    <df-date-range-input
      class="supplied"
      #legInput="dfDateRangeInput"
      [picker]="legPanel"
      textAdapter="day-first"
      [formField]="legForm.dates"
    >
      <df-date-input dfRangeStart class="supplied-start" aria-label="Leg start" />
      <df-date-input dfRangeEnd class="supplied-end" aria-label="Leg end" />
    </df-date-range-input>
    <df-datepicker-panel #legPanel [animated]="false" ariaLabel="Leg dates">
      <ng-template><df-datepicker class="leg-calendar" /></ng-template>
    </df-datepicker-panel>
    <button class="outside">Outside</button>
  `,
  imports: [
    DfDateInput,
    DfDateRangeInput,
    DfDatepicker,
    DfDatepickerPanel,
    DfFormField,
    DfLabel,
    DfRangeEnd,
    DfRangeStart,
    FormField
  ]
})
class DateRangeHost {
  readonly stay = viewChild.required(DfDateRangeInput);
  readonly legInput = viewChild.required<DfDateRangeInput>('legInput');
  readonly touched = vi.fn();
  readonly readonly = signal(false);
  readonly model = signal<{ stay: DfDateRange }>({ stay: { start: may(12), end: may(15) } });
  readonly tripForm = form(this.model, (path) => {
    required(path.stay);
    readonly(path.stay, { when: () => this.readonly() });
  });
  readonly trip = viewChild.required<DfDateRangeInput>('trip');
  readonly departure = viewChild.required<DfDateInput>('departure');
  readonly returnDate = viewChild.required<DfDateInput>('returnDate');
  readonly dates = signal<DfDateRange>({ start: null, end: null });
  readonly legModel = signal<{ dates: DfDateRange }>({ dates: { start: null, end: null } });
  readonly legForm = form(this.legModel, (path) => required(path.dates));
}

const setup = async () => {
  const fixture = TestBed.createComponent(DateRangeHost);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  const query = <T extends HTMLElement = HTMLElement>(selector: string) =>
    element.ownerDocument.querySelector<T>(selector);
  const queryAll = (selector: string) => Array.from(element.ownerDocument.querySelectorAll<HTMLElement>(selector));
  const toggles = (control: string) => queryAll(`${control} .df-datepicker-toggle`) as HTMLButtonElement[];
  const type = async (input: HTMLInputElement, text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const day = async (label: string) => {
    query(`.df-datepicker-panel [aria-label$="${label}"]`)!.click();
    await fixture.whenStable();
  };
  const stayInputs = () => queryAll('.stay input') as HTMLInputElement[];
  return { fixture, host: fixture.componentInstance, query, queryAll, toggles, type, day, stayInputs };
};

describe('DfDateRangeInput', () => {
  beforeAll(async () => {
    // The generated panel is a popover from the `sm` breakpoint.
    await page.viewport(1024, 768);
    // Empty ranges open the calendar on today.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 4, 1));
  });
  afterAll(() => vi.useRealTimers());

  test('should render a labelled group of two named inputs and one calendar button', async () => {
    const { query, toggles, stayInputs } = await setup();
    const group = query('.stay')!;
    const [start, end] = stayInputs();

    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-labelledby')).toBe(
      query('.stay')!.closest('df-form-field')!.querySelector('label')!.id
    );
    expect(start.id).toBe(`${group.id}-start`);
    expect(end.id).toBe(`${group.id}-end`);
    expect(start.getAttribute('aria-label')).toBe('From');
    expect(end.getAttribute('aria-label')).toBe('To');
    expect(start.value).toBe('2026-05-12');
    expect(end.value).toBe('2026-05-15');
    expect(start.getAttribute('aria-required')).toBe('true');
    expect(toggles('.stay')).toHaveLength(1);
  });

  test('should parse each endpoint and report invalid text as a parse error', async () => {
    const { host, type, stayInputs } = await setup();
    const [start, end] = stayInputs();

    await type(end, '2026-05-18');
    expect(host.model().stay).toEqual({ start: may(12), end: may(18) });

    await type(start, 'tomorrow');
    expect(host.model().stay).toEqual({ start: may(12), end: may(18) });
    expect(host.tripForm.stay().errors()).toContainEqual(expect.objectContaining({ kind: 'parse' }));

    await type(start, '');
    expect(host.model().stay).toEqual({ start: null, end: may(18) });
    expect(host.tripForm.stay().errors()).not.toContainEqual(expect.objectContaining({ kind: 'parse' }));
  });

  test('should pick the start then the end from the generated calendar', async () => {
    const { fixture, host, query, toggles, day, stayInputs } = await setup();
    host.model.set({ stay: { start: null, end: null } });
    await fixture.whenStable();

    toggles('.stay')[0].click();
    await fixture.whenStable();
    expect(host.stay().activeEndpoint()).toBe('start');
    expect(query('.stay df-popover-window')).not.toBeNull();

    await day('May 20, 2026');
    expect(host.model().stay).toEqual({ start: may(20), end: null });
    expect(host.stay().activeEndpoint()).toBe('end');
    expect(query('.stay df-popover-window')).not.toBeNull();

    await day('May 23, 2026');
    expect(host.model().stay).toEqual({ start: may(20), end: may(23) });
    expect(stayInputs().map((input) => input.value)).toEqual(['2026-05-20', '2026-05-23']);
    expect(query('.stay df-popover-window')).not.toBeNull();

    toggles('.stay')[0].click();
    await vi.waitFor(() => expect(query('.stay df-popover-window')).toBeNull());
  });

  test('should replace the endpoint focused before opening', async () => {
    const { fixture, host, toggles, day, stayInputs } = await setup();

    stayInputs()[1].focus();
    toggles('.stay')[0].click();
    await fixture.whenStable();
    expect(host.stay().activeEndpoint()).toBe('end');

    await day('May 19, 2026');
    expect(host.model().stay).toEqual({ start: may(12), end: may(19) });
  });

  test('should open a composed range for the endpoint of the clicked button', async () => {
    const { fixture, host, query, queryAll, toggles, day } = await setup();
    const [startButton, endButton] = toggles('.composed');
    const labels = queryAll('.composed df-label label');

    expect(labels.map((label) => label.textContent?.trim())).toEqual(['Departure', 'Return']);
    expect(labels.map((label) => label.getAttribute('for'))).toEqual(
      (queryAll('.composed input') as HTMLInputElement[]).map((input) => input.id)
    );

    endButton.click();
    await fixture.whenStable();
    expect(endButton.classList).toContain('df-show');
    expect(startButton.classList).not.toContain('df-show');

    await day('May 25, 2026');
    expect(host.dates()).toEqual({ start: null, end: may(25) });
    expect(query('.composed df-popover-window')).not.toBeNull();

    await day('May 21, 2026');
    expect(host.dates()).toEqual({ start: may(21), end: may(25) });
  });

  test('shares text, focus and control state between projected fields and their range', async () => {
    const { fixture, host, queryAll, type, toggles } = await setup();
    const [start, end] = queryAll('.composed input') as HTMLInputElement[];
    expect(queryAll('.composed df-datepicker-panel')).toHaveLength(1);
    expect(toggles('.composed')).toHaveLength(2);
    host.trip().focusEndpoint('end');
    expect(document.activeElement).toBe(end);
    expect(host.trip().activeEndpoint()).toBe('end');
    await type(end, '2026-05-25');
    await type(start, '2026-05-12');
    expect(host.dates()).toEqual({ start: may(12), end: may(25) });
    host.returnDate().clear();
    await fixture.whenStable();
    expect(host.dates()).toEqual({ start: may(12), end: null });
    host.readonly.set(true);
    await fixture.whenStable();
    expect(start.readOnly && end.readOnly).toBe(true);
    expect(toggles('.composed').every((button) => button.disabled)).toBe(true);
  });

  test('opens on the requested endpoint and honors a one-time display date without changing the range', async () => {
    const { fixture, host, query, toggles } = await setup();
    const value = { start: may(12), end: { year: 2027, month: 8, day: 18 } };
    host.dates.set(value);
    await fixture.whenStable();
    const expectFocus = async (label: string) => {
      await fixture.whenStable();
      await vi.waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toContain(label));
    };
    await host.returnDate().open();
    await expectFocus('August 18, 2027');
    await host.trip().open('start');
    await expectFocus('May 12, 2026');
    expect(toggles('.composed')[0].classList).toContain('df-show');
    await host.returnDate().open({ displayDate: { year: 2027, month: 7, day: 1 } });
    await expectFocus('July 1, 2027');
    expect(query('.composed [aria-selected="true"]')).toBeNull();
    await host.trip().open('end');
    await expectFocus('August 18, 2027');
    expect(host.dates()).toEqual(value);
  });

  test('should validate the two composed inputs as one form field using the range text adapter', async () => {
    const { fixture, host, query, type } = await setup();
    const start = query<HTMLInputElement>('.supplied-start input')!;
    const end = query<HTMLInputElement>('.supplied-end input')!;
    expect(start.getAttribute('aria-required')).toBe('true');
    start.focus();
    await type(start, 'invalid');
    end.focus();
    await type(end, '28/05/2026');
    expect(host.legModel().dates).toEqual({ start: null, end: may(28) });
    expect(host.legForm.dates().touched()).toBe(false);
    expect(host.legForm.dates().errors()).toContainEqual(expect.objectContaining({ kind: 'parse' }));
    query('.outside')!.focus();
    await fixture.whenStable();
    expect(host.legForm.dates().touched()).toBe(true);
    expect(start.getAttribute('aria-invalid')).toBe('true');
    await type(start, '14/05/2026');
    expect(host.legModel().dates).toEqual({ start: may(14), end: may(28) });
    expect(host.legForm.dates().errors()).toEqual([]);
    expect(start.hasAttribute('aria-invalid')).toBe(false);
  });

  test('should open an external panel for a supplied endpoint', async () => {
    const { fixture, host, query, day } = await setup();
    const end = query<HTMLInputElement>('.supplied-end input')!;

    expect(end.classList).toContain('df-input');
    expect(query('.supplied df-datepicker-panel')).toBeNull();

    await host.legInput().open('end');
    await fixture.whenStable();
    expect(query('.leg-calendar')).not.toBeNull();

    await day('May 28, 2026');
    expect(host.legModel().dates).toEqual({ start: null, end: may(28) });
    expect(end.value).toBe('28/05/2026');
    await vi.waitFor(() => expect(query('.leg-calendar')).toBeNull());
    expect(document.activeElement).toBe(query('.supplied-end button'));
  });

  test('should mark the control touched once focus leaves both inputs', async () => {
    const { fixture, host, query, stayInputs } = await setup();
    const [start, end] = stayInputs();

    start.focus();
    end.focus();
    await fixture.whenStable();
    expect(host.touched).not.toHaveBeenCalled();

    query('.outside')!.focus();
    await fixture.whenStable();
    expect(host.touched).toHaveBeenCalledOnce();
    expect(host.tripForm.stay().touched()).toBe(true);
    expect(host.stay().activeEndpoint()).toBeNull();
  });

  test('should clear the range', async () => {
    const { fixture, host, stayInputs } = await setup();

    host.stay().clear();
    await fixture.whenStable();
    expect(host.model().stay).toEqual({ start: null, end: null });
    expect(stayInputs().map((input) => input.value)).toEqual(['', '']);
  });

  test('should support readonly by keeping inputs readonly, closing any open panel and blocking opening', async () => {
    const { fixture, host, query, toggles, stayInputs } = await setup();

    toggles('.stay')[0].click();
    await fixture.whenStable();
    expect(query('.stay df-popover-window')).not.toBeNull();

    host.readonly.set(true);
    await fixture.whenStable();
    await vi.waitFor(() => expect(query('.stay df-popover-window')).toBeNull());
    expect(stayInputs().every((input) => input.readOnly && !input.disabled)).toBe(true);
    expect(toggles('.stay')[0].disabled).toBe(true);

    await host.stay().open('start');
    expect(query('.stay df-popover-window')).toBeNull();
  });
});
