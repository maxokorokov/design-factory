import { expect } from '@playwright/test';
import { test } from '../../test';

test('popup opens with a selected date @legacy', async ({ page, setView, snapshot, DatepickerLegacyPO }) => {
  await setView({ media: 'xs' });
  await page.clock.setFixedTime('2024-01-01T12:00:00Z');
  await page.goto('/datepicker/popup');

  const calendar = DatepickerLegacyPO.get();
  await page.getByRole('button', { name: 'Toggle datepicker' }).click();
  await expect(calendar.day({ year: 2024, month: 4, day: 15 })).toBeFocused();
  await page.mouse.move(0, 0);
  await snapshot.expect({ target: page.locator('#datepicker-example') });
});
