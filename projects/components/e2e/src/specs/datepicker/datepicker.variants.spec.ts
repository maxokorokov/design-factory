import { expect } from '@playwright/test';
import { test } from '../../test';

test('datepicker layout variants @legacy', async ({ page, setView, snapshot, DatepickerLegacyPO }) => {
  await setView({ media: 'md' });
  await page.clock.setFixedTime('2024-01-01T12:00:00Z');
  await page.goto('/datepicker/variants');

  for (const [index, suffix] of ['week-numbers', 'selects', 'two-months'].entries()) {
    const calendar = DatepickerLegacyPO.get(index);
    await expect(calendar.day({ year: 2024, month: 4, day: 15 })).toHaveAttribute('aria-selected', 'true');
    await snapshot.expect({
      crop: { target: calendar.locatorRoot, padding: 8 },
      suffix
    });
  }
});
