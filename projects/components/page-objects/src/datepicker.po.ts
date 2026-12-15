import type { Locator } from '@playwright/test';
import { BasePO } from './base.po';

/** Gregorian date used to locate a day with the default English accessible label. */
export type DatepickerDate = {
  /** Full Gregorian year. */
  year: number;
  /** One-based month, from 1 (January) to 12 (December). */
  month: number;
  /** One-based day of the month. */
  day: number;
};

/** Shared locators for Design Factory datepickers, using English labels and Gregorian dates. */
export abstract class DatepickerPO extends BasePO {
  /** Accessible names of the previous and next controls. */
  protected abstract readonly navigationLabels: { previous: string; next: string };

  /** Displayed grids, in DOM order. */
  get months(): Locator {
    return this.locatorRoot.getByRole('grid');
  }

  /** Locates a displayed month by zero-based index, independently of text direction. */
  month(index = 0): Locator {
    return this.months.nth(index);
  }

  /**
   * Locates a Gregorian date by its default English accessible label within one displayed month.
   * @param date - Date with a one-based month.
   * @param monthIndex - Zero-based displayed month index; defaults to the first month.
   */
  day(date: DatepickerDate, monthIndex = 0): Locator {
    const name = new Date(date.year, date.month - 1, date.day).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    return this.month(monthIndex).getByRole('gridcell', { name, exact: true });
  }

  /** Previous-month control, located by its default English accessible name. */
  get previousMonthButton(): Locator {
    return this.locatorRoot.getByRole('button', { name: this.navigationLabels.previous, exact: true });
  }

  /** Next-month control, located by its default English accessible name. */
  get nextMonthButton(): Locator {
    return this.locatorRoot.getByRole('button', { name: this.navigationLabels.next, exact: true });
  }
}

/** Page object for DF's legacy ng-bootstrap-based datepicker, inline or inside an open popup. */
export class DfDatepickerLegacyPO extends DatepickerPO {
  protected readonly navigationLabels = { previous: 'Previous month', next: 'Next month' };

  /** Returns the datepicker root selector. */
  override getComponentSelector(): string {
    return 'ngb-datepicker';
  }
}

/**
 * Page object for the DF inline calendar (`df-datepicker`).
 * Day and navigation locators assume the default English locale and Gregorian calendar.
 * @see https://design-factory.amadeus.net/components/datepicker
 */
export class DfDatepickerPO extends DatepickerPO {
  protected readonly navigationLabels = { previous: 'Previous', next: 'Next' };

  /** Returns the datepicker root selector. */
  override getComponentSelector(): string {
    return 'df-datepicker';
  }

  /** Heading button switching to the months view; its text is the displayed month. */
  get zoomMonthButton(): Locator {
    return this.locatorRoot.locator('.df-datepicker-zoom-month');
  }

  /** Heading button switching to the years view; its text is the displayed year or year page. */
  get zoomYearButton(): Locator {
    return this.locatorRoot.locator('.df-datepicker-zoom-year');
  }

  /** Month or year heading of each displayed grid, in DOM order. */
  get titles(): Locator {
    return this.locatorRoot.locator('.df-datepicker-title');
  }

  /** Day, month or year cells of every displayed grid, excluding empty positions. */
  get cells(): Locator {
    return this.locatorRoot.locator('.df-datepicker-cell:not(.df-datepicker-cell-empty)');
  }

  /** Cells marked as selected. */
  get selectedCells(): Locator {
    return this.locatorRoot.locator('.df-datepicker-cell[aria-selected="true"]');
  }

  /** The cell reached with Tab. */
  get tabbableCell(): Locator {
    return this.locatorRoot.locator('.df-datepicker-cell[tabindex="0"]');
  }

  /** Locates a month of the months view by its English accessible label, for example `'May 2026'`. */
  monthCell(label: string): Locator {
    return this.month().getByRole('gridcell', { name: label, exact: true });
  }

  /** Locates a year of the years view. */
  yearCell(year: number): Locator {
    return this.month().getByRole('gridcell', { name: `${year}`, exact: true });
  }
}
