import { expect } from '@playwright/test';
import { test } from '../../test';

test('datepicker with a selected date @legacy', async ({
  page,
  setView,
  snapshot,
  blurActiveElement,
  DatepickerLegacyPO
}) => {
  await setView({ media: 'xs' });
  await page.clock.setFixedTime('2024-01-01T12:00:00Z');
  await page.goto('/datepicker');

  const calendar = DatepickerLegacyPO.get();
  await expect(calendar.day({ year: 2024, month: 4, day: 15 })).toHaveAttribute('aria-selected', 'true');
  await snapshot.expect({
    crop: { target: calendar.locatorRoot, padding: 8 }
  });

  await blurActiveElement();
  for (const [suffix, target] of [
    ['previous', calendar.previousMonthButton],
    ['next', calendar.nextMonthButton]
  ] as const) {
    await snapshot.expectForStates(target, ['hover', 'active', 'focus', 'focus:hover'], {
      crop: { target, padding: 8 },
      suffix
    });
  }

  const day = calendar.day({ year: 2024, month: 4, day: 1 });
  await snapshot.expectForStates(day, ['hover', 'active', 'focus', 'focus:hover'], {
    crop: { target: day, padding: 8 },
    suffix: 'day',
    focusTarget: async (target) => {
      // Enter the calendar's tab stop, then use its keyboard handler to focus the first day.
      await calendar.nextMonthButton.focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Home');
      await expect(target).toBeFocused();
    }
  });
});
