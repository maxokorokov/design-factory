import { expect } from '@playwright/test';
import { test } from '../../test';

test('datepicker keyboard navigation and selection @legacy', async ({ page, setView, DatepickerLegacyPO }) => {
  await setView({ media: 'xs' });
  await page.clock.setFixedTime('2024-01-01T12:00:00Z');
  await page.goto('/datepicker/interactions');

  const calendar = DatepickerLegacyPO.get();
  const before = page.getByRole('button', { name: 'Before datepicker' });
  const after = page.getByRole('button', { name: 'After datepicker' });
  const previous = calendar.previousMonthButton;
  const next = calendar.nextMonthButton;
  const selected = calendar.day({ year: 2024, month: 4, day: 15 });
  const tomorrow = calendar.day({ year: 2024, month: 4, day: 16 });

  for (const target of [before, previous, next, selected]) {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
  }

  await page.keyboard.press('ArrowRight');
  await expect(tomorrow).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(calendar.day({ year: 2024, month: 4, day: 23 })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(tomorrow).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(selected).toBeFocused();

  await page.keyboard.press('PageDown');
  await expect(calendar.day({ year: 2024, month: 5, day: 15 })).toBeFocused();
  await page.keyboard.press('PageUp');
  await expect(selected).toBeFocused();
  await page.keyboard.press('Alt+PageDown');
  await expect(calendar.day({ year: 2025, month: 4, day: 15 })).toBeFocused();
  await page.keyboard.press('Alt+PageUp');
  await expect(selected).toBeFocused();

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(tomorrow).toBeFocused();
  await expect(tomorrow).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('status')).toHaveText('{ "year": 2024, "month": 4, "day": 16 }');

  await page.keyboard.press('Tab');
  await expect(after).toBeFocused();
  for (const target of [tomorrow, next, previous, before]) {
    await page.keyboard.press('Shift+Tab');
    await expect(target).toBeFocused();
  }
});
