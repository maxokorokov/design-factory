import { expect } from '@playwright/test';
import { test } from '../../test';

test('disabled days and month navigation @legacy', async ({
  page,
  setView,
  snapshot,
  blurActiveElement,
  DatepickerLegacyPO
}) => {
  await setView({ media: 'xs' });
  await page.clock.setFixedTime('2024-01-01T12:00:00Z');
  await page.goto('/datepicker/disabled');

  const calendar = DatepickerLegacyPO.get();
  const selected = calendar.day({ year: 2024, month: 4, day: 15 });
  const disabled = calendar.day({ year: 2024, month: 4, day: 16 });
  await expect(selected).toHaveAttribute('aria-selected', 'true');
  await expect(calendar.previousMonthButton).toBeDisabled();
  await expect(calendar.nextMonthButton).toBeDisabled();
  await expect(disabled).toBeDisabled();
  await snapshot.expect({
    crop: { target: calendar.locatorRoot, padding: 8 }
  });

  // Keep the selected day's styling outside the small disabled-day crops.
  const focusStart = calendar.day({ year: 2024, month: 4, day: 20 });
  await focusStart.click();
  await expect(focusStart).toHaveAttribute('aria-selected', 'true');
  await blurActiveElement();

  for (const [suffix, target] of [
    ['previous', calendar.previousMonthButton],
    ['next', calendar.nextMonthButton],
    ['day', disabled]
  ] as const) {
    // Move the real pointer over disabled controls without Playwright's hit-testing checks.
    await target.hover({ force: true });
    await snapshot.expect({
      crop: { target, padding: 8 },
      suffix: `${suffix}-hover`
    });
    await page.mouse.down();
    try {
      await snapshot.expect({
        crop: { target, padding: 8 },
        suffix: `${suffix}-active`
      });
    } finally {
      await page.mouse.up();
    }
  }

  // Disabled arrows are skipped, but a marked day can receive keyboard focus without being selectable.
  await page.getByRole('button', { name: 'Before datepicker' }).focus();
  await page.keyboard.press('Tab');
  await expect(focusStart).toBeFocused();
  for (let step = 0; step < 4; step++) {
    await page.keyboard.press('ArrowLeft');
  }
  await expect(disabled).toBeFocused();
  await page.mouse.move(0, 0);
  await snapshot.expect({
    crop: { target: disabled, padding: 8 },
    suffix: 'day-focus'
  });
  await disabled.hover({ force: true });
  await snapshot.expect({
    crop: { target: disabled, padding: 8 },
    suffix: 'day-focus-hover'
  });
});
