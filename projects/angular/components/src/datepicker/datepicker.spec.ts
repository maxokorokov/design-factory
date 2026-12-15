import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DfDatepicker } from './datepicker';
import { provideDfDatepickerConfig } from './datepicker.config';
import { DfDatepickerDayTemplate, DfDatepickerMonthTemplate, DfDatepickerYearTemplate } from './datepicker.templates';
import type { DfDate, DfDateConstraints, DfDatepickerView } from './datepicker.types';

const date = (year: number, month: number, day: number): DfDate => ({ year, month, day });

@Component({
  imports: [DfDatepicker],
  template: `
    <df-datepicker
      [(displayDate)]="displayDate"
      [(view)]="view"
      [minDate]="minDate()"
      [maxDate]="maxDate()"
      [isDateDisabled]="isDateDisabled"
      [selectedDates]="selectedDates()"
      [disabled]="disabled()"
      [displayMonths]="displayMonths()"
      [showWeekNumbers]="showWeekNumbers()"
      [showOutsideDays]="showOutsideDays()"
      [firstDayOfWeek]="firstDayOfWeek()"
      (dateSelect)="selected.push($event)"
      (dateHover)="hovered.push($event)"
      (dateFocus)="focused.push($event)"
    />
  `
})
class DatepickerHost {
  readonly datepicker = viewChild.required(DfDatepicker);
  readonly displayDate = signal<DfDate | undefined>(date(2026, 5, 13));
  readonly view = signal<DfDatepickerView>('days');
  readonly minDate = signal<DfDate | undefined>(undefined);
  readonly maxDate = signal<DfDate | undefined>(undefined);
  readonly selectedDates = signal<readonly DfDate[]>([]);
  readonly disabled = signal(false);
  readonly displayMonths = signal(1);
  readonly showWeekNumbers = signal(false);
  readonly showOutsideDays = signal(true);
  readonly firstDayOfWeek = signal<1 | 7>(1);
  readonly selected: DfDate[] = [];
  readonly hovered: (DfDate | null)[] = [];
  readonly focused: (DfDate | null)[] = [];
  isDateDisabled: DfDateConstraints['isDateDisabled'] = (value) =>
    value.year === 2026 && value.month === 5 && value.day === 20;
}

@Component({
  imports: [DfDatepicker, DfDatepickerDayTemplate, DfDatepickerMonthTemplate, DfDatepickerYearTemplate],
  template: `
    <df-datepicker
      [displayDate]="{ year: 2026, month: 5, day: 1 }"
      [(view)]="view"
      [dayTemplate]="day"
      [monthTemplate]="month"
      [yearTemplate]="year"
    />
    <ng-template dfDatepickerDay #day let-date let-outside="outsideMonth">
      <b class="custom-day" [class.custom-outside]="outside">{{ date.day }}</b>
    </ng-template>
    <ng-template dfDatepickerMonth #month let-month let-focused="focused">
      <b class="custom-month" [class.custom-focused]="focused">{{ month.month }}</b>
    </ng-template>
    <ng-template dfDatepickerYear #year let-year let-label="label">
      <b class="custom-year" [attr.data-year]="year">{{ label }}</b>
    </ng-template>
  `
})
class TemplateHost {
  readonly view = signal<DfDatepickerView>('days');
}

@Component({
  imports: [DfDatepicker],
  template: `<div dir="rtl"><df-datepicker [displayDate]="{ year: 2026, month: 5, day: 13 }" /></div>`
})
class RtlHost {}

async function setup() {
  const fixture = TestBed.createComponent(DatepickerHost);
  await fixture.whenStable();
  const host = fixture.componentInstance;
  const element: HTMLElement = fixture.nativeElement.querySelector('df-datepicker');
  const cell = (label: string) =>
    [...element.querySelectorAll<HTMLElement>('.df-datepicker-cell[aria-label]')].find((item) =>
      item.getAttribute('aria-label')!.endsWith(label)
    )!;
  const tabbable = () => element.querySelector<HTMLElement>('.df-datepicker-cell[tabindex="0"]')!;
  const press = async (key: string, init: KeyboardEventInit = {}) => {
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
    );
    await fixture.whenStable();
  };
  return { fixture, host, element, cell, tabbable, press };
}

describe('DfDatepicker', () => {
  it('renders an accessible days grid around displayDate', async () => {
    const { element, tabbable } = await setup();

    expect(element.getAttribute('role')).toBe('group');
    expect(element.getAttribute('aria-label')).toBe('Calendar');
    const grid = element.querySelector('[role="grid"]')!;
    expect(grid.getAttribute('aria-labelledby')).toBe(element.querySelector('.df-datepicker-title')!.id);
    expect(grid.querySelectorAll('[role="row"]')).toHaveLength(7);
    expect(grid.querySelectorAll('[role="columnheader"]')[0].getAttribute('aria-label')).toBe('Monday');
    expect(grid.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
    expect(element.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(tabbable().getAttribute('aria-label')).toBe('Wednesday, May 13, 2026');
    expect(element.querySelector('.df-datepicker-zoom-month')!.textContent.trim()).toBe('May');
    expect(element.querySelector('.df-datepicker-zoom-year')!.textContent.trim()).toBe('2026');
  });

  it('reflects selected, disabled and outside days', async () => {
    const { host, fixture, cell, element } = await setup();
    host.selectedDates.set([date(2026, 5, 14)]);
    await fixture.whenStable();

    expect(cell('May 14, 2026').getAttribute('aria-selected')).toBe('true');
    expect(cell('May 15, 2026').getAttribute('aria-selected')).toBe('false');
    expect(cell('May 20, 2026').getAttribute('aria-disabled')).toBe('true');
    expect(cell('April 27, 2026').classList).toContain('df-datepicker-cell-outside');

    host.showOutsideDays.set(false);
    await fixture.whenStable();
    expect(cell('April 27, 2026')).toBeUndefined();
    expect(element.querySelectorAll('.df-datepicker-cell-empty').length).toBeGreaterThan(0);
  });

  it('emits dateSelect for eligible days only, without selecting', async () => {
    const { host, fixture, cell } = await setup();

    cell('May 14, 2026').click();
    cell('May 20, 2026').click();
    await fixture.whenStable();
    expect(host.selected).toEqual([date(2026, 5, 14)]);
    expect(cell('May 14, 2026').getAttribute('aria-selected')).toBe('false');

    host.disabled.set(true);
    await fixture.whenStable();
    cell('May 15, 2026').click();
    expect(host.selected).toHaveLength(1);
  });

  it('keeps focus on the activated day when moving the two-month view across a year boundary', async () => {
    const { host, fixture, cell, tabbable, press } = await setup();
    host.displayDate.set(date(2026, 12, 1));
    host.displayMonths.set(2);
    await fixture.whenStable();

    cell('February 3, 2027').click();
    await fixture.whenStable();
    expect(host.displayDate()).toEqual(date(2027, 1, 3));
    expect(tabbable()).toBe(cell('February 3, 2027'));
    expect(document.activeElement).toBe(tabbable());

    cell('December 31, 2026').focus();
    await press('Enter');
    expect(host.displayDate()).toEqual(date(2026, 12, 31));
    expect(tabbable()).toBe(cell('December 31, 2026'));
    expect(document.activeElement).toBe(tabbable());
    expect(host.selected).toEqual([date(2027, 2, 3), date(2026, 12, 31)]);
  });

  it('ignores disabled outside days for both pointer and keyboard activation', async () => {
    const { host, fixture, element, cell, press } = await setup();
    host.isDateDisabled = (date, current) => date.month !== current?.month;
    host.displayMonths.set(2);
    await fixture.whenStable();

    expect(element.querySelectorAll('[aria-label$="June 1, 2026"]')).toHaveLength(1);
    const outside = cell('July 1, 2026');
    outside.focus();
    outside.click();
    await press('Enter');
    await press(' ');
    expect(host.selected).toEqual([]);
    expect(host.displayDate()).toEqual(date(2026, 5, 13));

    cell('June 1, 2026').focus();
    await press('Enter');
    expect(host.selected).toEqual([date(2026, 6, 1)]);
  });

  it('navigates months with previous and next, within the bounds', async () => {
    const { host, fixture, element } = await setup();
    const previous = element.querySelector<HTMLButtonElement>('.df-datepicker-previous')!;
    const next = element.querySelector<HTMLButtonElement>('.df-datepicker-next')!;
    expect(previous.getAttribute('aria-label')).toBe('Previous');

    next.click();
    await fixture.whenStable();
    expect(host.displayDate()).toEqual(date(2026, 6, 13));

    host.minDate.set(date(2026, 5, 10));
    await fixture.whenStable();
    previous.click();
    await fixture.whenStable();
    expect(host.displayDate()).toEqual(date(2026, 5, 13));
    expect(previous.disabled).toBe(true);
    expect(host.selected).toEqual([]);
  });

  it('zooms to months and years and back to days', async () => {
    const { host, fixture, element } = await setup();
    const zoomMonth = element.querySelector<HTMLButtonElement>('.df-datepicker-zoom-month')!;

    zoomMonth.click();
    await fixture.whenStable();
    expect(host.view()).toBe('months');
    expect(element.querySelector('.df-datepicker-zoom-month')).toBeNull();
    expect(document.activeElement).toBe(element.querySelector('.df-datepicker-zoom-year'));
    expect(element.querySelector('.df-datepicker-zoom-year')!.getAttribute('aria-pressed')).toBe('false');
    const months = element.querySelectorAll<HTMLElement>('.df-datepicker-grid-months [role="gridcell"]');
    expect(months).toHaveLength(12);
    months[8].click();
    await fixture.whenStable();
    expect(host.view()).toBe('days');
    expect(host.displayDate()).toEqual(date(2026, 9, 13));

    element.querySelector<HTMLButtonElement>('.df-datepicker-zoom-year')!.click();
    await fixture.whenStable();
    expect(host.view()).toBe('years');
    expect(element.querySelector('.df-datepicker-zoom-month')).toBeNull();
    expect(element.querySelector('.df-datepicker-zoom-year')!.getAttribute('aria-pressed')).toBe('true');
    const years = element.querySelectorAll(
      '.df-datepicker-grid-years [role="gridcell"]:not(.df-datepicker-cell-empty)'
    );
    expect(years).toHaveLength(12);
    expect(years[0].textContent.trim()).toBe('2016');
    expect(element.querySelector('.df-datepicker-zoom-year')!.textContent.trim()).toBe('2016 – 2027');
  });

  it('moves focus with the keyboard and activates with Enter', async () => {
    const { host, fixture, tabbable, press } = await setup();
    tabbable().focus();
    await fixture.whenStable();
    expect(host.focused).toEqual([date(2026, 5, 13)]);

    await press('ArrowRight');
    expect(document.activeElement!.getAttribute('aria-label')).toBe('Thursday, May 14, 2026');
    await press('ArrowDown');
    expect(document.activeElement!.getAttribute('aria-label')).toBe('Thursday, May 21, 2026');
    await press('Home');
    expect(document.activeElement!.getAttribute('aria-label')).toBe('Monday, May 18, 2026');
    await press('End');
    expect(document.activeElement!.getAttribute('aria-label')).toBe('Sunday, May 24, 2026');
    await press('Enter');
    expect(host.selected).toEqual([date(2026, 5, 24)]);

    await press('PageDown');
    expect(host.displayDate()).toEqual(date(2026, 6, 24));
    expect(document.activeElement!.getAttribute('aria-label')).toBe('Wednesday, June 24, 2026');
    await press('PageUp', { shiftKey: true });
    expect(host.displayDate()).toEqual(date(2025, 6, 24));
  });

  it('does not activate a disabled day with the keyboard', async () => {
    const { host, fixture, cell, press } = await setup();
    cell('May 19, 2026').focus();
    await fixture.whenStable();
    await press('ArrowRight');
    expect(document.activeElement!.getAttribute('aria-label')).toBe('Wednesday, May 20, 2026');
    await press(' ');
    expect(host.selected).toEqual([]);
  });

  it('mirrors horizontal arrows in RTL', async () => {
    const fixture = TestBed.createComponent(RtlHost);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    element.querySelector<HTMLElement>('.df-datepicker-cell[tabindex="0"]')!.focus();
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(document.activeElement!.getAttribute('aria-label')).toBe('Tuesday, May 12, 2026');
  });

  it('emits dateHover for eligible days and null when the pointer leaves', async () => {
    const { host, fixture, cell, element } = await setup();

    cell('May 14, 2026').dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    cell('May 20, 2026').dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    cell('May 15, 2026').dispatchEvent(new MouseEvent('mouseenter'));
    await fixture.whenStable();
    element.querySelector('.df-datepicker-body')!.dispatchEvent(new MouseEvent('mouseleave'));
    await fixture.whenStable();

    expect(host.hovered).toEqual([date(2026, 5, 14), null, date(2026, 5, 15), null]);
  });

  it('renders several months side by side without zoom', async () => {
    const { host, fixture, element } = await setup();
    host.displayMonths.set(2);
    await fixture.whenStable();

    expect(element.querySelectorAll('.df-datepicker-grid-days')).toHaveLength(2);
    expect(element.querySelector('.df-datepicker-zoom-month')).toBeNull();
    const titles = [...element.querySelectorAll('.df-datepicker-title')].map((title) => title.textContent.trim());
    expect(titles).toEqual(['May 2026', 'June 2026']);
    expect(element.style.getPropertyValue('--df-internal-datepicker-months')).toBe('2');
  });

  it('shows week numbers and honours firstDayOfWeek', async () => {
    const { host, fixture, element } = await setup();
    host.showWeekNumbers.set(true);
    host.firstDayOfWeek.set(7);
    await fixture.whenStable();

    expect(element.classList).toContain('df-datepicker-week-numbers');
    expect(element.querySelector('[role="columnheader"]')!.getAttribute('aria-label')).toBe('Week number');
    expect(element.querySelectorAll('[role="columnheader"]')[1].getAttribute('aria-label')).toBe('Sunday');
    expect(element.querySelector('[role="rowheader"]')!.textContent.trim()).toBe('18');
  });

  it('renders custom day, month and year content with their contexts', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('.custom-day')).toHaveLength(42);
    expect(element.querySelector('.custom-day')!.classList).toContain('custom-outside');
    expect(element.querySelector('.df-datepicker-cell[tabindex="0"] .custom-day')!.textContent).toBe('1');

    fixture.componentInstance.view.set('months');
    await fixture.whenStable();
    expect(element.querySelectorAll('.custom-month')).toHaveLength(12);
    expect(element.querySelector('.custom-focused')!.textContent).toBe('5');

    fixture.componentInstance.view.set('years');
    await fixture.whenStable();
    expect(element.querySelector('.custom-year[data-year="2026"]')!.textContent).toBe('2026');
  });

  it('uses configured labels', async () => {
    TestBed.configureTestingModule({
      providers: [provideDfDatepickerConfig({ ariaLabel: 'Travel dates', ariaNextLabel: 'Next month' })]
    });
    const { element } = await setup();

    expect(element.getAttribute('aria-label')).toBe('Travel dates');
    expect(element.querySelector('.df-datepicker-next')!.getAttribute('aria-label')).toBe('Next month');
  });

  it('focuses the tabbable cell with focus()', async () => {
    const { host, tabbable } = await setup();
    host.datepicker().focus();
    expect(document.activeElement).toBe(tabbable());
  });
});
