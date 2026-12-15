import { expect } from '@playwright/test';
import { test } from '../../test';

test('disabled dates and arrows ignore pointer activation @legacy', async ({ page, setView, DatepickerLegacyPO }) => {
  await setView({ media: 'xs' });
  await page.clock.setFixedTime('2024-01-01T12:00:00Z');
  await page.goto('/datepicker/disabled/interactions');

  const calendar = DatepickerLegacyPO.get();
  const selected = calendar.day({ year: 2024, month: 4, day: 15 });
  const output = page.getByRole('status');
  await expect(selected).toHaveAttribute('aria-selected', 'true');

  for (const target of [
    calendar.previousMonthButton,
    calendar.nextMonthButton,
    calendar.day({ year: 2024, month: 4, day: 9 }),
    calendar.day({ year: 2024, month: 4, day: 16 }),
    calendar.day({ year: 2024, month: 4, day: 21 })
  ]) {
    await expect(target).toBeDisabled();
    // Attempt a real pointer click even though Playwright knows the target is disabled.
    await target.click({ force: true });
    await expect(selected).toBeVisible();
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await expect(output).toHaveText('{ "year": 2024, "month": 4, "day": 15 }');
  }

  for (const day of [10, 20]) {
    const boundary = calendar.day({ year: 2024, month: 4, day });
    await expect(boundary).toBeEnabled();
    await boundary.click();
    await expect(boundary).toHaveAttribute('aria-selected', 'true');
    await expect(output).toHaveText(`{ "year": 2024, "month": 4, "day": ${day} }`);
  }
});

test('keyboard respects date bounds and rejects disabled selections @legacy', async ({
  page,
  setView,
  DatepickerLegacyPO
}) => {
  await setView({ media: 'xs' });
  await page.clock.setFixedTime('2024-01-01T12:00:00Z');
  await page.goto('/datepicker/disabled/interactions');

  const calendar = DatepickerLegacyPO.get();
  const before = page.getByRole('button', { name: 'Before datepicker' });
  const after = page.getByRole('button', { name: 'After datepicker' });
  const selected = calendar.day({ year: 2024, month: 4, day: 15 });
  const disabled = calendar.day({ year: 2024, month: 4, day: 16 });
  const output = page.getByRole('status');

  await page.keyboard.press('Tab');
  await expect(before).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(selected).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(disabled).toBeFocused();
  await expect(disabled).toBeDisabled();
  for (const key of ['Enter', 'Space']) {
    await page.keyboard.press(key);
    await expect(disabled).toBeFocused();
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await expect(output).toHaveText('{ "year": 2024, "month": 4, "day": 15 }');
  }

  await page.keyboard.press('ArrowRight');
  const enabled = calendar.day({ year: 2024, month: 4, day: 17 });
  await expect(enabled).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(enabled).toHaveAttribute('aria-selected', 'true');
  await expect(output).toHaveText('{ "year": 2024, "month": 4, "day": 17 }');

  const minimum = calendar.day({ year: 2024, month: 4, day: 10 });
  for (const key of ['Shift+Home', 'PageUp', 'ArrowLeft', 'ArrowUp', 'Alt+PageUp', 'Home']) {
    await page.keyboard.press(key);
    await expect(minimum).toBeFocused();
  }
  await page.keyboard.press('Space');
  await expect(minimum).toHaveAttribute('aria-selected', 'true');
  await expect(output).toHaveText('{ "year": 2024, "month": 4, "day": 10 }');

  const maximum = calendar.day({ year: 2024, month: 4, day: 20 });
  for (const key of ['Shift+End', 'PageDown', 'ArrowRight', 'ArrowDown', 'Alt+PageDown', 'End']) {
    await page.keyboard.press(key);
    await expect(maximum).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(maximum).toHaveAttribute('aria-selected', 'true');
  await expect(output).toHaveText('{ "year": 2024, "month": 4, "day": 20 }');

  await page.keyboard.press('Tab');
  await expect(after).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(maximum).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(before).toBeFocused();
});
