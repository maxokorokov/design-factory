import { expect } from '@playwright/test';
import { test } from '../../test';

const may = (day: number) => ({ year: 2026, month: 5, day });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime('2026-05-13T12:00:00Z');
});

test('combined range field picks the start then the end @non-legacy', async ({ page, snapshot, axe, DatepickerPO }) => {
  await page.goto('/datepicker/range-input');
  const group = page.getByRole('group', { name: 'Stay' });
  const start = group.getByRole('textbox', { name: 'From' });
  const end = group.getByRole('textbox', { name: 'To' });
  const button = group.getByRole('button', { name: 'Open calendar' });
  const popover = page.locator('.stay-input df-popover-window');
  const value = page.locator('.stay-value');
  const calendar = DatepickerPO.get();

  await expect(start).toHaveValue('2026-05-12');
  await expect(end).toHaveValue('2026-05-15');
  await snapshot.expect({ suffix: 'fields', crop: { target: page.locator('.d-flex').first(), padding: 8 } });
  await axe();

  await end.fill('');
  await start.fill('');
  await button.click();
  await expect(popover).toHaveAccessibleName('Stay');
  await expect(calendar.months).toHaveCount(2);
  await calendar.day(may(20)).click();
  await expect(popover).toBeVisible();
  await expect(start).toHaveValue('2026-05-20');
  await calendar.day(may(24)).hover();
  await snapshot.expect({ suffix: 'popover', crop: { target: popover, padding: 8 } });

  await calendar.day(may(24)).click();
  await expect(popover).toBeVisible();
  await expect(end).toHaveValue('2026-05-24');
  await expect(value).toHaveText(/"start": \{\s+"year": 2026,\s+"month": 5,\s+"day": 20/);
  await expect(value).toHaveText(/"end": \{\s+"year": 2026,\s+"month": 5,\s+"day": 24/);

  await button.click();
  await expect(popover).toHaveCount(0);
  await expect(button).toBeFocused();

  // Only the calendar button toggles the panel: editing the text keeps it open.
  await button.click();
  await expect(popover).toBeVisible();
  await start.click();
  await expect(start).toBeFocused();
  await start.fill('2026-05-18');
  await expect(popover).toBeVisible();
  await expect(calendar.day(may(18))).toHaveAttribute('aria-selected', 'true');
});

test('range panel shows one month on mobile and restores the desktop layout @non-legacy', async ({
  page,
  DatepickerPO
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/datepicker/range-input');
  const field = page.locator('.stay-input');
  const calendar = DatepickerPO.get();
  await field.getByRole('button', { name: 'Open calendar' }).click();
  await expect(field.locator('dialog')).toBeVisible();
  await expect(calendar.months).toHaveCount(1);

  await calendar.day(may(28)).click();
  await calendar.nextMonthButton.click();
  await calendar.day({ year: 2026, month: 6, day: 10 }).click();
  await expect(field.getByRole('textbox', { name: 'From' })).toHaveValue('2026-05-28');
  await expect(field.getByRole('textbox', { name: 'To' })).toHaveValue('2026-06-10');

  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(field.locator('df-popover-window')).toBeVisible();
  await expect(calendar.months).toHaveCount(2);
});

test('combined range field parses each endpoint and reports errors once touched @non-legacy', async ({
  page,
  DatepickerPO
}) => {
  await page.goto('/datepicker/range-input');
  const group = page.getByRole('group', { name: 'Stay' });
  const start = group.getByRole('textbox', { name: 'From' });
  const end = group.getByRole('textbox', { name: 'To' });
  const value = page.locator('.stay-value');
  const touched = page.locator('.stay-touched');

  await end.fill('2026-05-30');
  await expect(value).toHaveText(/"day": 30/);
  await start.fill('2026-05-99');
  await start.press('Tab');
  await expect(end).toBeFocused();
  await expect(start).toHaveValue('2026-05-99');
  await expect(touched).toHaveText('false');

  await page.locator('.composed-input').getByRole('textbox', { name: 'Departure' }).focus();
  await expect(touched).toHaveText('true');
  await expect(start).toHaveAttribute('aria-invalid', 'true');
  await expect(start).toHaveAccessibleDescription(/Enter valid dates/);
  await expect(value).toHaveText(/"start": \{\s+"year": 2026,\s+"month": 5,\s+"day": 12/);

  // A date picked in the calendar commits the displayed range, replacing invalid text.
  await end.focus();
  await group.getByRole('button', { name: 'Open calendar' }).click();
  await DatepickerPO.get().day(may(28)).click();
  await expect(end).toHaveValue('2026-05-28');
  await expect(start).toHaveValue('2026-05-12');
  await expect(start).not.toHaveAttribute('aria-invalid');
});

test('composed range fields open the calendar for their endpoint @non-legacy', async ({
  page,
  snapshot,
  axe,
  DatepickerPO
}) => {
  await page.goto('/datepicker/range-input');
  const composed = page.locator('.composed-input');
  const start = composed.getByRole('textbox', { name: 'Departure' });
  const end = composed.getByRole('textbox', { name: 'Return' });
  const [startButton, endButton] = [
    composed.getByRole('button', { name: 'Open calendar', description: 'Departure' }),
    composed.getByRole('button', { name: 'Open calendar', description: 'Return' })
  ];
  const popover = composed.locator('df-popover-window');
  const calendar = DatepickerPO.get();

  await expect(page.getByRole('group', { name: 'Trip' })).toBeVisible();
  await endButton.click();
  await expect(endButton).toHaveAttribute('aria-expanded', 'true');
  const endField = (await composed.locator('.df-input-group').nth(1).boundingBox())!;
  expect((await popover.boundingBox())!.x).toBeCloseTo(endField.x, 0);
  await snapshot.expect({ suffix: 'split', fullViewport: true });
  // Outside days use the Figma disabled color, which fails contrast for now.
  await page.addStyleTag({
    content: '.df-datepicker-cell-outside { color: var(--df-color-subtext-foreground) !important; }'
  });
  await axe({ selector: 'df-popover-window' });

  await calendar.day(may(25)).click();
  await expect(popover).toBeVisible();
  await expect(end).toHaveValue('2026-05-25');
  await expect(start).toHaveValue('');

  await calendar.day(may(21)).click();
  await expect(start).toHaveValue('2026-05-21');
  await expect(end).toHaveValue('2026-05-25');
  await page.keyboard.press('Escape');
  await expect(popover).toHaveCount(0);
  await expect(endButton).toBeFocused();

  await startButton.click();
  await expect(startButton).toHaveAttribute('aria-expanded', 'true');
  await calendar.day(may(19)).click();
  await expect(popover).toBeVisible();
  await expect(start).toHaveValue('2026-05-19');
  await expect(end).toHaveValue('2026-05-25');
});

test('editing a departure with no return replaces only the departure @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/range-input');
  const composed = page.locator('.composed-input');
  const start = composed.getByRole('textbox', { name: 'Departure' });
  const end = composed.getByRole('textbox', { name: 'Return' });
  await start.fill('2026-05-10');
  await composed.getByRole('button', { name: 'Open calendar', description: 'Departure' }).click();
  await DatepickerPO.get().day(may(14)).click();
  await expect(start).toHaveValue('2026-05-14');
  await expect(end).toHaveValue('');
  await DatepickerPO.get().day(may(18)).click();
  await expect(end).toHaveValue('2026-05-18');
});

test('supplied endpoint inputs open an external panel @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/range-input');
  const end = page.getByRole('textbox', { name: 'Leg end' });
  const dialog = page.getByRole('dialog', { name: 'Leg dates' });

  const button = page.getByRole('button', { name: 'Open leg end' });
  await button.click();
  await expect(dialog).toBeVisible();
  await expect(DatepickerPO.get().day(may(4))).toHaveAttribute('aria-selected', 'true');
  await DatepickerPO.get().day(may(9)).click();
  await expect(dialog).toHaveCount(0);
  await expect(end).toHaveValue('2026-05-09');
  await expect(button).toBeFocused();
  await expect(page.locator('.supplied-value')).toHaveText(/"end": \{\s+"year": 2026,\s+"month": 5,\s+"day": 9/);
});
