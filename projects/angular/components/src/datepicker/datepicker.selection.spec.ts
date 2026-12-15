import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField } from '@angular/forms/signals';
import { DfFormField, DfHint, DfLabel } from '@design-factory/angular/form-field';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { DfDatepicker } from './datepicker';
import { DfDateRangeSelection, DfSingleDateSelection } from './datepicker.selection';
import { DfDatepickerRangeDayTemplate } from './datepicker.templates';
import type { DfDate, DfDateRange } from './datepicker.types';

const date = (year: number, month: number, day: number): DfDate => ({ year, month, day });

@Component({
  imports: [DfDatepicker, DfSingleDateSelection],
  template: `<df-datepicker dfSingleDate [(value)]="value" [minDate]="minDate()" [isDateDisabled]="isDateDisabled" />`
})
class SingleHost {
  readonly selection = viewChild.required(DfSingleDateSelection);
  readonly value = signal<DfDate | null>(date(2026, 5, 13));
  readonly minDate = signal<DfDate | undefined>(undefined);
  isDateDisabled = (value: DfDate) => value.day === 20;
}

@Component({
  imports: [DfDatepicker, DfDateRangeSelection],
  template: `<df-datepicker
    dfDateRange
    #range="dfDateRange"
    [(value)]="value"
    [maxDate]="maxDate()"
    [displayMonths]="2"
  />`
})
class RangeHost {
  readonly selection = viewChild.required<DfDateRangeSelection>('range');
  readonly value = signal<DfDateRange>({ start: date(2026, 5, 10), end: null });
  readonly maxDate = signal<DfDate | undefined>(undefined);
}

@Component({
  imports: [DfDatepicker, DfDateRangeSelection, DfDatepickerRangeDayTemplate],
  template: `
    <df-datepicker dfDateRange [value]="{ start: { year: 2026, month: 5, day: 10 }, end: null }" [dayTemplate]="day" />
    <ng-template dfDatepickerRangeDay #day let-date let-start="rangeStart" let-preview="inPreview">
      <b class="custom-day" [class.custom-start]="start" [class.custom-preview]="preview">{{ date.day }}</b>
    </ng-template>
  `
})
class RangeTemplateHost {}

@Component({
  imports: [DfDatepicker, DfSingleDateSelection, DfFormField, DfHint, DfLabel, FormField],
  template: `
    <df-form-field>
      <df-label>Departure</df-label>
      <df-datepicker dfSingleDate [formField]="dateForm.departure" />
      <df-hint>Pick a weekday</df-hint>
    </df-form-field>
  `
})
class SignalFormsHost {
  readonly selection = viewChild.required(DfSingleDateSelection);
  readonly locked = signal(false);
  readonly model = signal<{ departure: DfDate | null }>({ departure: date(2026, 5, 13) });
  readonly dateForm = form(this.model, (path) => {
    disabled(path.departure, { when: () => this.locked() });
  });
}

@Component({
  imports: [DfDatepicker, DfSingleDateSelection, ReactiveFormsModule],
  template: `<df-datepicker dfSingleDate [formControl]="control" />`
})
class ReactiveHost {
  readonly control = new FormControl<DfDate | null>(date(2026, 5, 13));
}

async function setup<T>(type: new () => T) {
  const fixture = TestBed.createComponent(type);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement.querySelector('df-datepicker');
  const cell = (label: string) =>
    [...element.querySelectorAll<HTMLElement>('.df-datepicker-cell[aria-label]')].find((item) =>
      item.getAttribute('aria-label')!.endsWith(label)
    )!;
  const click = async (label: string) => {
    cell(label).click();
    await fixture.whenStable();
  };
  const hover = async (label: string) => {
    cell(label).dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
  };
  const labels = (className: string) =>
    [...element.querySelectorAll(`.${className}`)].map((item) => item.getAttribute('aria-label'));
  return { fixture, host: fixture.componentInstance, element, cell, click, hover, labels };
}

describe('DfSingleDateSelection', () => {
  it('opens on the selected date and replaces it on activation', async () => {
    const { host, cell, click } = await setup(SingleHost);
    expect(cell('May 13, 2026').getAttribute('aria-selected')).toBe('true');
    expect(cell('May 13, 2026').getAttribute('tabindex')).toBe('0');

    await click('May 14, 2026');
    expect(host.value()).toEqual(date(2026, 5, 14));
    expect(cell('May 13, 2026').getAttribute('aria-selected')).toBe('false');
    expect(cell('May 14, 2026').getAttribute('aria-selected')).toBe('true');

    await click('May 14, 2026');
    expect(host.value()).toEqual(date(2026, 5, 14));

    await click('May 20, 2026');
    expect(host.value()).toEqual(date(2026, 5, 14));
  });

  it('selects an outside day in its own month', async () => {
    const { host, element, cell, click } = await setup(SingleHost);
    await click('April 30, 2026');
    expect(host.value()).toEqual(date(2026, 4, 30));
    expect(element.querySelector('.df-datepicker-zoom-month')!.textContent.trim()).toBe('April');
    expect(cell('April 30, 2026').getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(cell('April 30, 2026'));
  });

  it('follows the value until a date is selected, then keeps the displayed month', async () => {
    const { host, fixture, element, click } = await setup(SingleHost);
    const zoomMonth = () => element.querySelector('.df-datepicker-zoom-month')!.textContent.trim();
    host.value.set(date(2027, 1, 5));
    await fixture.whenStable();
    expect(zoomMonth()).toBe('January');

    await click('January 10, 2027');
    host.value.set(date(2028, 6, 1));
    await fixture.whenStable();
    expect(zoomMonth()).toBe('January');
  });

  it('clears the value', async () => {
    const { host, fixture } = await setup(SingleHost);
    host.selection().clear();
    await fixture.whenStable();
    expect(host.value()).toBeNull();
  });

  it('integrates with Signal Forms and the form field', async () => {
    const { host, fixture, element, click } = await setup(SignalFormsHost);
    const label = fixture.nativeElement.querySelector('label');
    const hint = fixture.nativeElement.querySelector('.df-hint');
    expect(element.getAttribute('aria-labelledby')).toBe(label.id);
    expect(element.getAttribute('aria-label')).toBeNull();
    expect(element.getAttribute('aria-describedby')).toContain(hint.id);

    await click('May 15, 2026');
    expect(host.model().departure).toEqual(date(2026, 5, 15));

    host.model.set({ departure: date(2026, 5, 18) });
    await fixture.whenStable();
    expect(host.selection().value()).toEqual(date(2026, 5, 18));

    expect(host.dateForm.departure().touched()).toBe(false);
    element.querySelector<HTMLElement>('.df-datepicker-cell[tabindex="0"]')!.focus();
    (document.activeElement as HTMLElement).blur();
    await fixture.whenStable();
    expect(host.dateForm.departure().touched()).toBe(true);

    host.locked.set(true);
    await fixture.whenStable();
    expect(element.getAttribute('aria-disabled')).toBe('true');
    await click('May 19, 2026');
    expect(host.model().departure).toEqual(date(2026, 5, 18));
  });

  it('integrates with reactive forms', async () => {
    const { host, fixture, click } = await setup(ReactiveHost);
    await click('May 15, 2026');
    expect(host.control.value).toEqual(date(2026, 5, 15));

    host.control.disable();
    await fixture.whenStable();
    await click('May 16, 2026');
    expect(host.control.value).toEqual(date(2026, 5, 15));
  });
});

describe('DfDateRangeSelection', () => {
  it('respects changes to the calendar bounds', async () => {
    const { host, fixture, click } = await setup(RangeHost);
    host.maxDate.set(date(2026, 5, 15));
    await fixture.whenStable();
    await click('May 16, 2026');
    expect(host.value().end).toBeNull();

    host.maxDate.set(undefined);
    await fixture.whenStable();
    await click('May 16, 2026');
    expect(host.value().end).toEqual(date(2026, 5, 16));
  });

  it('completes, restarts and replaces the range', async () => {
    const { host, click } = await setup(RangeHost);

    await click('May 12, 2026');
    expect(host.value()).toEqual({ start: date(2026, 5, 10), end: date(2026, 5, 12) });

    await click('May 20, 2026');
    expect(host.value()).toEqual({ start: date(2026, 5, 20), end: null });

    await click('May 15, 2026');
    expect(host.value()).toEqual({ start: date(2026, 5, 15), end: null });

    await click('May 15, 2026');
    expect(host.value()).toEqual({ start: date(2026, 5, 15), end: date(2026, 5, 15) });
  });

  it('styles the endpoints and the days between them across two months', async () => {
    await page.viewport(1024, 768);
    const { host, fixture, labels, cell } = await setup(RangeHost);
    expect(cell('May 10, 2026').classList).toContain('df-datepicker-cell-range-start');
    expect(cell('May 10, 2026').classList).not.toContain('df-datepicker-cell-in-range');

    host.value.set({ start: date(2026, 5, 30), end: date(2026, 6, 2) });
    await fixture.whenStable();

    expect(cell('May 30, 2026').classList).toContain('df-datepicker-cell-range-start');
    expect(cell('May 30, 2026').classList).toContain('df-datepicker-cell-in-range');
    expect(labels('df-datepicker-cell-range-end')).toEqual(['Tuesday, June 2, 2026']);
    expect(labels('df-datepicker-cell-range-between')).toEqual(['Sunday, May 31, 2026', 'Monday, June 1, 2026']);
    expect(cell('May 30, 2026').getAttribute('aria-selected')).toBe('true');
    expect(cell('May 31, 2026').getAttribute('aria-selected')).toBe('false');
  });

  it('previews the range from the start to the hovered or focused day', async () => {
    const { host, fixture, element, hover, cell, labels } = await setup(RangeHost);

    await hover('May 12, 2026');
    expect(labels('df-datepicker-cell-range-preview')).toEqual([
      'Sunday, May 10, 2026',
      'Monday, May 11, 2026',
      'Tuesday, May 12, 2026'
    ]);
    expect(labels('df-datepicker-cell-range-preview-end')).toEqual(['Tuesday, May 12, 2026']);

    await hover('May 8, 2026');
    expect(labels('df-datepicker-cell-range-preview')).toEqual([]);

    element.querySelector('.df-datepicker-body')!.dispatchEvent(new MouseEvent('mouseleave'));
    cell('May 11, 2026').focus();
    await fixture.whenStable();
    expect(labels('df-datepicker-cell-range-preview')).toHaveLength(2);

    host.selection().reset();
    await fixture.whenStable();
    expect(labels('df-datepicker-cell-range-preview')).toEqual([]);
  });

  it('passes range flags to a custom day template', async () => {
    const { fixture, element, hover } = await setup(RangeTemplateHost);
    await hover('May 12, 2026');
    await fixture.whenStable();

    const texts = (selector: string) => [...element.querySelectorAll(selector)].map((day) => day.textContent);
    expect(texts('.custom-start')).toEqual(['10']);
    expect(texts('.custom-preview')).toEqual(['10', '11', '12']);
  });

  it('clears the range', async () => {
    const { host, fixture } = await setup(RangeHost);
    host.value.set({ start: date(2026, 5, 10), end: date(2026, 5, 12) });
    host.selection().clear();
    await fixture.whenStable();
    expect(host.value()).toEqual({ start: null, end: null });
  });
});
