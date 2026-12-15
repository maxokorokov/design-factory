import { expect } from '@playwright/test';
import { test } from '../../test';

test.describe('range selection @legacy', () => {
  test.beforeEach(async ({ page, setView }) => {
    await setView({ media: 'lg' });
    await page.clock.setFixedTime('2024-01-01T12:00:00Z');
    await page.goto('/datepicker/range');
  });

  test('selects a range with the keyboard and returns focus to the trigger', async ({ page, DatepickerLegacyPO }) => {
    const toggle = page.getByRole('button', { name: 'Toggle datepicker', exact: true });
    const calendar = DatepickerLegacyPO.get();
    const start = calendar.day({ year: 2024, month: 4, day: 15 });
    const end = calendar.day({ year: 2024, month: 4, day: 16 });

    // Open the calendar with the keyboard and focus the start date.
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(start).toBeFocused();
    // Select the start date; the calendar stays open for the end date.
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('From date:', { exact: true })).toHaveValue('15/4/2024');
    await expect(calendar.locatorRoot).toBeVisible();
    // Select the next day to complete the range and return focus to the toggle.
    await page.keyboard.press('ArrowRight');
    await expect(end).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('To date:', { exact: true })).toHaveValue('16/4/2024');
    await expect(calendar.locatorRoot).toBeHidden();
    await expect(toggle).toBeFocused();

    // Reopen the calendar with focus on the last selected day.
    await page.keyboard.press('Enter');
    await expect(end).toBeFocused();

    // Dismiss with Escape and restore focus to the toggle.
    await page.keyboard.press('Escape');
    await expect(calendar.locatorRoot).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test('keeps the calendar open when automatic closing is disabled', async ({ page, DatepickerLegacyPO }) => {
    // Disable automatic closing, then open the calendar.
    await page.getByLabel('Close after selecting the end date').uncheck();
    await page.getByRole('button', { name: 'Toggle datepicker', exact: true }).click();
    const calendar = DatepickerLegacyPO.get();
    // Select both ends of the range without dismissing the calendar.
    await calendar.day({ year: 2024, month: 4, day: 15 }).click();
    await calendar.day({ year: 2024, month: 4, day: 18 }).click();
    await expect(page.getByLabel('To date:', { exact: true })).toHaveValue('18/4/2024');
    await expect(calendar.locatorRoot).toBeVisible();

    // An outside click still dismisses the calendar and restores focus.
    await page.locator('.range-demo-controls pre').first().click();
    await expect(calendar.locatorRoot).toBeHidden();
    await expect(page.getByRole('button', { name: 'Toggle datepicker', exact: true })).toBeFocused();
  });

  test('uses typed dates when reopening the calendar', async ({ page, DatepickerLegacyPO }) => {
    // Enter a range in another month before opening the calendar.
    await page.getByLabel('From date:', { exact: true }).fill('10/6/2024');
    await page.getByLabel('To date:', { exact: true }).fill('12/6/2024');
    // Open at the typed start date.
    await page.getByRole('button', { name: 'Toggle datepicker', exact: true }).click();
    await expect(DatepickerLegacyPO.get().day({ year: 2024, month: 6, day: 10 })).toBeFocused();
  });

  test('opened popup with a selected range', async ({ page, DatepickerLegacyPO, snapshot }) => {
    // Keep the popup open while selecting both ends of the range.
    await page.getByLabel('Close after selecting the end date').uncheck();
    await page.getByRole('button', { name: 'Toggle datepicker', exact: true }).click();
    const calendar = DatepickerLegacyPO.get();
    await calendar.day({ year: 2024, month: 4, day: 15 }).click();
    await calendar.day({ year: 2024, month: 4, day: 18 }).click();

    // Capture the completed range without a hover state.
    await page.mouse.move(0, 0);
    await snapshot.expect({ crop: { target: page.locator('.datepicker-range-example') } });
  });
});
