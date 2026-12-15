import { expect, type Locator } from '@playwright/test';
import { test } from '../../test';

const json = (output: Locator) => async () => JSON.parse((await output.textContent()) ?? 'null');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime('2026-05-13T12:00:00Z');
});

test('single date selection with mouse and keyboard @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/selection');
  const calendar = DatepickerPO.get(0);
  const output = page.locator('.single-value');
  const day = (date: number) => calendar.day({ year: 2026, month: 5, day: date });

  await expect(day(12)).toHaveAttribute('aria-selected', 'true');
  await expect(day(12)).toHaveAttribute('tabindex', '0');
  await expect(calendar.locatorRoot).toHaveAccessibleName('Single date');

  await day(20).click();
  await expect(day(20)).toHaveAttribute('aria-selected', 'true');
  await expect(day(12)).toHaveAttribute('aria-selected', 'false');
  await expect.poll(json(output)).toEqual({ year: 2026, month: 5, day: 20 });

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect.poll(json(output)).toEqual({ year: 2026, month: 5, day: 21 });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(json(output)).toEqual({ year: 2026, month: 5, day: 28 });
  await expect(calendar.selectedCells).toHaveCount(1);
});

test('inline range shows one month below the sm breakpoint @non-legacy', async ({ page, DatepickerPO }) => {
  await page.setViewportSize({ width: 575, height: 768 });
  await page.goto('/datepicker/selection');
  const calendar = DatepickerPO.get(1);
  await expect(calendar.months).toHaveCount(1);
  await page.setViewportSize({ width: 576, height: 768 });
  await expect(calendar.months).toHaveCount(2);
});

test('date range selection with preview @non-legacy', async ({ page, snapshot, DatepickerPO }) => {
  await page.goto('/datepicker/selection');
  const calendar = DatepickerPO.get(1);
  const value = page.locator('.range-value');
  const day = (month: number, date: number) => calendar.day({ year: 2026, month, day: date }, month - 5);
  const crop = { target: calendar.locatorRoot, padding: 8 };

  await expect(calendar.months).toHaveCount(2);
  await expect(calendar.month()).toHaveAttribute('aria-multiselectable', 'true');
  await expect(day(5, 4)).toHaveClass(/df-datepicker-cell-range-start/);

  await day(6, 3).hover();
  await expect(calendar.locatorRoot.locator('.df-datepicker-cell-range-preview')).toHaveCount(31);
  await snapshot.expect({ crop, suffix: 'preview' });

  await day(6, 3).click();
  await page.mouse.move(0, 0);
  await expect.poll(json(value)).toEqual({
    start: { year: 2026, month: 5, day: 4 },
    end: { year: 2026, month: 6, day: 3 }
  });
  await expect(day(6, 3)).toHaveClass(/df-datepicker-cell-range-end/);
  await expect(day(5, 20)).toHaveClass(/df-datepicker-cell-range-between/);
  await expect(calendar.locatorRoot.locator('.df-datepicker-cell-range-preview')).toHaveCount(0);
  await expect(calendar.selectedCells).toHaveCount(2);
  await snapshot.expect({ crop, suffix: 'complete' });

  await day(5, 10).click();
  await expect.poll(json(value)).toEqual({ start: { year: 2026, month: 5, day: 10 }, end: null });
  await day(5, 8).click();
  await expect.poll(json(value)).toEqual({ start: { year: 2026, month: 5, day: 8 }, end: null });
  await page.mouse.move(0, 0);

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(calendar.locatorRoot.locator('.df-datepicker-cell-range-preview')).toHaveCount(3);
  await page.keyboard.press('Enter');
  await expect.poll(json(value)).toEqual({
    start: { year: 2026, month: 5, day: 8 },
    end: { year: 2026, month: 5, day: 10 }
  });
});
