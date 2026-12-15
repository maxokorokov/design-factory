import { expect } from '@playwright/test';
import { test } from '../../test';

test('popup keyboard navigation, selection and focus restoration @legacy', async ({
  page,
  setView,
  DatepickerLegacyPO
}) => {
  await setView({ media: 'xs' });
  await page.clock.setFixedTime('2024-01-01T12:00:00Z');
  await page.goto('/datepicker/popup/interactions');

  const before = page.getByRole('button', { name: 'Before datepicker' });
  const after = page.getByRole('button', { name: 'After datepicker' });
  const input = page.getByRole('textbox', { name: 'Date to pick' });
  const toggle = page.getByRole('button', { name: 'Toggle datepicker' });
  const calendar = DatepickerLegacyPO.get();
  const previous = calendar.previousMonthButton;
  const next = calendar.nextMonthButton;
  const selected = calendar.day({ year: 2024, month: 4, day: 15 });
  const tomorrow = calendar.day({ year: 2024, month: 4, day: 16 });

  await expect(input).toHaveValue('2024-04-15');
  for (const target of [before, input, toggle]) {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(selected).toBeFocused();

  for (const target of [previous, next, selected]) {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
  }
  for (const target of [next, previous, selected]) {
    await page.keyboard.press('Shift+Tab');
    await expect(target).toBeFocused();
  }

  await page.keyboard.press('ArrowRight');
  await expect(tomorrow).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(calendar.locatorRoot).toBeHidden();
  await expect(toggle).toBeFocused();
  await expect(input).toHaveValue('2024-04-15');

  await page.keyboard.press('Enter');
  await expect(selected).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(calendar.locatorRoot).toBeHidden();
  await expect(input).toHaveValue('2024-04-16');
  await expect(input).toBeFocused();

  for (const target of [toggle, after]) {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
  }
  for (const target of [toggle, input, before]) {
    await page.keyboard.press('Shift+Tab');
    await expect(target).toBeFocused();
  }
});
