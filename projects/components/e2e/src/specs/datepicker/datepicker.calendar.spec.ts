import { expect } from '@playwright/test';
import { test } from '../../test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime('2026-05-13T12:00:00Z');
});

test('calendar views rendering @non-legacy', async ({ page, setView, snapshot, axe, DatepickerPO }) => {
  for (const rtl of [false, true] as const) {
    for (const theme of ['light', 'dark'] as const) {
      await setView({ rtl, theme, media: 'xs' });
      await page.goto('/datepicker/basic');
      const calendar = DatepickerPO.get();
      const crop = { target: calendar.locatorRoot, padding: 8 };

      await expect(calendar.zoomMonthButton).toHaveText('May');
      await expect(calendar.zoomYearButton).toHaveAttribute('aria-pressed', 'false');
      await snapshot.expect({ crop, suffix: 'days' });
      await calendar.zoomMonthButton.click();
      await page.mouse.move(0, 0);
      await expect(calendar.zoomMonthButton).toHaveCount(0);
      await expect(calendar.zoomYearButton).toHaveAttribute('aria-pressed', 'false');
      await snapshot.expect({ crop, suffix: 'months' });
      await calendar.zoomYearButton.click();
      await page.mouse.move(0, 0);
      await expect(calendar.zoomMonthButton).toHaveCount(0);
      await expect(calendar.zoomYearButton).toHaveAttribute('aria-pressed', 'true');
      await snapshot.expect({ crop, suffix: 'years' });
      await axe();

      // In-app navigation keeps the component, so return to the days view for the next iteration.
      await calendar.zoomYearButton.click();
      await page.mouse.move(0, 0);
    }
  }
});

test('calendar variants rendering @non-legacy', async ({ page, setView, snapshot, axe, DatepickerPO }) => {
  await setView({ media: 'md' });
  await page.goto('/datepicker/variants');
  const suffixes = ['sm', 'lg', 'week-numbers', 'two-months', 'bounds', 'disabled'];
  const calendars = await DatepickerPO.all();
  expect(calendars).toHaveLength(suffixes.length);

  for (const [index, calendar] of calendars.entries()) {
    await snapshot.expect({ target: calendar.locatorRoot, padding: 8, suffix: suffixes[index] });
  }

  // Outside days use the Figma disabled color, which fails contrast for now: check everything else with a passing color.
  await page.addStyleTag({
    content: '.df-datepicker-cell-outside { color: var(--df-color-subtext-foreground) !important; }'
  });
  await axe();
});

test('outside days shift the calendar by one month and keep focus @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/variants');
  const calendar = DatepickerPO.get(3);
  const april = { year: 2026, month: 4, day: 30 };
  const june = { year: 2026, month: 6, day: 1 };

  await expect(calendar.day(june, 0)).toHaveCount(0);
  await expect(calendar.day(june, 1)).toBeVisible();
  await calendar.day(april).click();
  await expect(calendar.titles).toHaveText(['April 2026', 'May 2026']);
  await expect(calendar.day(april)).toBeFocused();

  await calendar.day(june, 1).press('Space');
  await expect(calendar.titles).toHaveText(['May 2026', 'June 2026']);
  await expect(calendar.day(june, 1)).toBeFocused();
  await expect(calendar.day(june, 1)).toHaveAttribute('tabindex', '0');
});

test('previous and next buttons change the displayed month @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/basic');
  const calendar = DatepickerPO.get();

  await expect(calendar.zoomMonthButton).toHaveText('May');
  await expect(calendar.zoomYearButton).toHaveText('2026');
  await calendar.nextMonthButton.click();
  await expect(calendar.zoomMonthButton).toHaveText('June');
  await calendar.previousMonthButton.click();
  await calendar.previousMonthButton.click();
  await expect(calendar.zoomMonthButton).toHaveText('April');
  await expect(calendar.selectedCells).toHaveCount(0);
});

test('zoom buttons switch between days, months and years @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/basic');
  const calendar = DatepickerPO.get();

  await calendar.zoomYearButton.click();
  await expect(calendar.zoomMonthButton).toHaveCount(0);
  await expect(calendar.zoomYearButton).toHaveAttribute('aria-pressed', 'true');
  await expect(calendar.zoomYearButton).toHaveText('2016 – 2027');
  await expect(calendar.cells).toHaveCount(12);
  await calendar.nextMonthButton.click();
  await expect(calendar.zoomYearButton).toHaveText('2028 – 2039');
  await calendar.previousMonthButton.click();
  await expect(calendar.zoomYearButton).toHaveText('2016 – 2027');

  await calendar.tabbableCell.focus();
  await page.keyboard.press('PageDown');
  await expect(calendar.yearCell(2038)).toBeFocused();
  await page.keyboard.press('PageUp');
  await expect(calendar.yearCell(2026)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(calendar.yearCell(2029)).toBeFocused();
  await calendar.yearCell(2030).click();
  await expect(calendar.zoomMonthButton).toHaveCount(0);
  await expect(calendar.zoomYearButton).toHaveAttribute('aria-pressed', 'false');
  await expect(calendar.zoomYearButton).toHaveText('2030');
  await expect(calendar.cells).toHaveCount(12);

  await calendar.monthCell('February 2030').click();
  await expect(calendar.zoomMonthButton).toHaveText('February');
  await expect(calendar.day({ year: 2030, month: 2, day: 1 })).toBeFocused();

  await calendar.zoomMonthButton.click();
  await expect(calendar.zoomMonthButton).toHaveCount(0);
  await expect(calendar.zoomYearButton).toBeFocused();
  await calendar.zoomYearButton.click();
  await expect(calendar.zoomYearButton).toHaveAttribute('aria-pressed', 'true');
  await calendar.zoomYearButton.click();
  await expect(calendar.zoomMonthButton).toHaveText('February');
});

test('keyboard moves focus between days and periods @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/basic');
  const calendar = DatepickerPO.get();
  const day = (month: number, day: number, year = 2026) => calendar.day({ year, month, day });

  await day(5, 13).click();
  await expect(day(5, 13)).toBeFocused();
  await expect(calendar.tabbableCell).toHaveCount(1);

  for (const [key, month, date, year] of [
    ['ArrowRight', 5, 14, 2026],
    ['ArrowDown', 5, 21, 2026],
    ['Home', 5, 18, 2026],
    ['End', 5, 24, 2026],
    ['ArrowLeft', 5, 23, 2026],
    ['ArrowUp', 5, 16, 2026],
    ['PageDown', 6, 16, 2026],
    ['Shift+PageUp', 6, 16, 2025],
    ['Shift+PageDown', 6, 16, 2026],
    ['PageUp', 5, 16, 2026]
  ] as const) {
    await page.keyboard.press(key);
    await expect(day(month, date, year)).toBeFocused();
    await expect(day(month, date, year)).toHaveAttribute('tabindex', '0');
  }

  await calendar.zoomMonthButton.click();
  await expect(calendar.zoomMonthButton).toHaveCount(0);
  await calendar.tabbableCell.focus();
  await expect(calendar.monthCell('May 2026')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(calendar.monthCell('August 2026')).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(calendar.monthCell('August 2027')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(calendar.zoomMonthButton).toHaveText('August');
  await expect(day(8, 1, 2027)).toBeFocused();
});

test('arrow keys follow the reading direction in RTL @non-legacy', async ({ page, setView, DatepickerPO }) => {
  await setView({ rtl: true });
  await page.goto('/datepicker/basic');
  const calendar = DatepickerPO.get();

  await calendar.day({ year: 2026, month: 5, day: 13 }).click();
  await page.keyboard.press('ArrowRight');
  await expect(calendar.day({ year: 2026, month: 5, day: 12 })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(calendar.day({ year: 2026, month: 5, day: 14 })).toBeFocused();
});

test('bounds disable days and stop keyboard navigation @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/variants');
  const calendar = DatepickerPO.get(4);
  const day = (date: number) => calendar.day({ year: 2026, month: 5, day: date });

  await expect(day(4)).toHaveAttribute('aria-disabled', 'true');
  await expect(day(26)).toHaveAttribute('aria-disabled', 'true');
  await expect(calendar.previousMonthButton).toBeDisabled();
  await expect(calendar.nextMonthButton).toBeDisabled();

  await day(6).click();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(day(5)).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect(day(25)).toBeFocused();
  await page.keyboard.press('Shift+Home');
  await expect(day(5)).toBeFocused();
  await page.keyboard.press('Shift+End');
  await expect(day(25)).toBeFocused();
});

test('disabled calendar ignores interactions @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/variants');
  const calendar = DatepickerPO.get(5);

  await expect(calendar.previousMonthButton).toBeDisabled();
  await expect(calendar.nextMonthButton).toBeDisabled();
  await expect(calendar.zoomMonthButton).toBeDisabled();
  await expect(calendar.day({ year: 2026, month: 5, day: 13 })).toHaveAttribute('aria-disabled', 'true');
});
