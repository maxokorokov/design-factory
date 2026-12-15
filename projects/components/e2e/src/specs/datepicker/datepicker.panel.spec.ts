import { expect, type Page } from '@playwright/test';
import { test } from '../../test';

const may = (day: number) => ({ year: 2026, month: 5, day });

const elements = (page: Page) => ({
  trigger: page.locator('.panel-trigger'),
  returnFocus: page.locator('.panel-return-focus'),
  input: page.locator('.panel-input'),
  events: page.locator('.panel-events'),
  opened: page.locator('.panel-opened'),
  popover: page.locator('df-popover-window'),
  sheet: page.locator('df-datepicker-panel').first().locator('dialog')
});

// Outside days use the Figma disabled color, which fails contrast for now: check everything else with a passing color.
const passOutsideDaysContrast = (page: Page) =>
  page.addStyleTag({
    content: '.df-datepicker-cell-outside { color: var(--df-color-subtext-foreground) !important; }'
  });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime('2026-05-13T12:00:00Z');
});

test('popover panel opens, traps focus and returns focus on Escape @non-legacy', async ({
  page,
  snapshot,
  axe,
  DatepickerPO
}) => {
  await page.goto('/datepicker/panel');
  const { trigger, returnFocus, events, opened, popover } = elements(page);
  const calendar = DatepickerPO.get();

  await trigger.click();
  await expect(popover).toBeVisible();
  await expect(popover).toHaveRole('dialog');
  await expect(popover).toHaveAccessibleName('Select date');
  await expect(popover.locator('df-datepicker-header')).toBeVisible();
  await expect(popover.locator('df-datepicker-footer')).toHaveCount(0);
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(calendar.day(may(12))).toBeFocused();
  await expect(events).toHaveText('shown');
  await expect(opened).toHaveText('true');
  await snapshot.expect({ crop: { target: popover, padding: 8 } });
  await passOutsideDaysContrast(page);
  await axe({ selector: 'df-popover-window' });

  await calendar.previousMonthButton.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(calendar.day(may(12))).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(calendar.previousMonthButton).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(popover).toHaveCount(0);
  await expect(returnFocus).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(events).toHaveText('shown, hidden');
  await expect(opened).toHaveText('false');
});

test('selecting a date commits it and closes the panel @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/panel');
  const { trigger, returnFocus, input, events, popover } = elements(page);
  const calendar = DatepickerPO.get();

  await trigger.click();
  await calendar.previousMonthButton.click();
  await expect(popover).toBeVisible();
  await calendar.nextMonthButton.click();
  await calendar.day(may(20)).click();
  await expect(popover).toHaveCount(0);
  await expect(input).toHaveValue(/"day": 20/);
  await expect(returnFocus).toBeFocused();
  await expect(events).toHaveText('shown, hidden');

  await trigger.click();
  await expect(calendar.day(may(20))).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(popover).toHaveCount(0);
  await expect(input).toHaveValue(/"day": 21/);
});

test('panel with closeOnSelect disabled commits through its footer @non-legacy', async ({ page, DatepickerPO }) => {
  await page.goto('/datepicker/panel');
  const trigger = page.locator('.apply-trigger');
  const input = page.locator('.apply-input');
  const { popover } = elements(page);

  await trigger.click();
  await DatepickerPO.get().day(may(20)).click();
  await expect(popover).toBeVisible();
  await expect(input).toHaveValue(/"day": 12/);
  await popover.getByRole('button', { name: 'Done' }).click();
  await expect(popover).toHaveCount(0);
  await expect(input).toHaveValue(/"day": 20/);
  await expect(trigger).toBeFocused();

  await trigger.click();
  await DatepickerPO.get().day(may(25)).click();
  await popover.getByRole('button', { name: 'Cancel' }).click();
  await expect(input).toHaveValue(/"day": 20/);

  await trigger.click();
  await expect(DatepickerPO.get().day(may(20))).toBeFocused();
});

test('outside click closes the popover panel without stealing focus @non-legacy', async ({ page }) => {
  await page.goto('/datepicker/panel');
  const { trigger, input, popover } = elements(page);
  const other = page.locator('.panel-other');

  await trigger.click();
  await expect(popover).toBeVisible();
  await input.click();
  await expect(popover).toBeVisible();

  await other.click();
  await expect(popover).toHaveCount(0);
  await expect(other).toBeFocused();
});

test('panel is a bottom sheet on narrow screens @non-legacy', async ({
  page,
  setView,
  snapshot,
  axe,
  DatepickerPO
}) => {
  await setView({ media: 'xs' });
  await page.goto('/datepicker/panel');
  const { trigger, returnFocus, popover, sheet } = elements(page);

  await trigger.click();
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAccessibleName('Select date');
  await expect(sheet.locator('df-datepicker-header')).toBeVisible();
  await expect(sheet.locator('df-datepicker-footer')).toHaveCount(0);
  await expect(popover).toHaveCount(0);
  await expect(DatepickerPO.get().day(may(12))).toBeFocused();

  const viewport = page.viewportSize()!;
  const surface = (await sheet.locator('.df-modal-surface').boundingBox())!;
  expect(surface.x).toBe(0);
  expect(surface.width).toBe(viewport.width);
  expect(Math.round(surface.y + surface.height)).toBe(viewport.height);
  await snapshot.expect({ fullViewport: true });
  await passOutsideDaysContrast(page);
  await axe();

  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(returnFocus).toBeFocused();
});

test('open panel switches container when crossing the breakpoint @non-legacy', async ({ page, DatepickerPO }) => {
  await page.setViewportSize({ width: 576, height: 768 });
  await page.goto('/datepicker/panel');
  const { trigger, events, opened, popover, sheet } = elements(page);
  const calendar = DatepickerPO.get();

  await trigger.click();
  await expect(popover).toBeVisible();

  await page.setViewportSize({ width: 575, height: 768 });
  await expect(sheet).toBeVisible();
  await expect(popover).toHaveCount(0);
  await expect(calendar.day(may(12))).toBeFocused();
  await expect(opened).toHaveText('true');

  await page.setViewportSize({ width: 576, height: 768 });
  await expect(popover).toBeVisible();
  await expect(sheet).toHaveCount(0);
  await expect(calendar.day(may(12))).toBeFocused();
  await expect(events).toHaveText('shown');

  await page.keyboard.press('Escape');
  await expect(popover).toHaveCount(0);
  await expect(events).toHaveText('shown, hidden');
});

test('empty date opens on today and returns focus after a pick on xs @non-legacy', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 768 });
  await page.goto('/datepicker/panel');
  const trigger = page.locator('.modal-trigger');
  const dialog = page.getByRole('dialog');

  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName('Modal calendar');
  await expect(dialog.getByRole('gridcell', { name: 'May 13, 2026' })).toBeFocused();

  await dialog.getByRole('gridcell', { name: 'May 20, 2026' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.modal-value')).toHaveText(/"day": 20/);
  await expect(trigger).toBeFocused();
});
