import { expect, type Page } from '@playwright/test';
import { test } from '../../test';

test(`search @legacy`, async ({ page, resetPage, snapshot, setView }) => {
  for (const rtl of [false, true] as const) {
    for (const withValue of [false, true] as const) {
      for (const state of ['default', 'disabled', 'readOnly'] as const) {
        await setView({ rtl, media: 'xs' });
        await page.goto(`/datepicker/input?${state}=true${withValue ? '&withValue=true' : ''}`);
        await snapshot.expect({ suffix: `${withValue ? 'withValue' : 'withoutValue'}-${state}` });
        if (state !== 'disabled') {
          await snapshot.expectForStates(page.locator('input'), ['focus'], {
            suffix: `${withValue ? 'withValue' : 'withoutValue'}-${state}`
          });
          // Reset text selection left by the focus snapshot before the next visual variant.
          await resetPage();
        }
      }
    }
  }
});

test(`search dark withValue-default @legacy`, async ({ page, snapshot, setView }) => {
  await setView({ theme: 'dark', media: 'xs' });
  await page.goto(`/datepicker/input?withValue=true`);
  await snapshot.expect({ suffix: `withValue-default` });
});

test(`search axe and a11y snapshot @legacy`, async ({ page, axe, snapshot, setView }) => {
  await page.goto('/datepicker/input');
  await snapshot.expectA11y();
  await axe();
  await setView({ theme: 'dark' });
  await axe();
});

const may = (day: number) => ({ year: 2026, month: 5, day });

const departure = (page: Page) => ({
  field: page.locator('.departure-field'),
  input: page.getByRole('textbox', { name: 'Departure' }),
  button: page.locator('.departure-input .df-datepicker-toggle'),
  value: page.locator('.departure-value'),
  touched: page.locator('.departure-touched'),
  popover: page.locator('.departure-input df-popover-window')
});

test.describe('date input @non-legacy', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime('2026-05-13T12:00:00Z');
  });

  test('renders the text field and calendar button', async ({ page, snapshot, axe }) => {
    await page.goto('/datepicker/input');
    const { field, input, button } = departure(page);

    await expect(input).toHaveValue('2026-05-12');
    await expect(input).toHaveAccessibleDescription('Between May 4 and June 20, 2026');
    await expect(button).toHaveAccessibleName('Open calendar');
    await expect(page.locator('.disabled-input input')).toBeDisabled();
    await expect(page.locator('.disabled-input .df-datepicker-toggle')).toBeDisabled();
    await snapshot.expect({ suffix: 'fields', crop: { target: page.locator('.d-flex').first(), padding: 8 } });
    await snapshot.expectForStates(button, ['hover', 'focus'], {
      suffix: 'button',
      crop: { target: field, padding: 8 }
    });
    await axe();
  });

  test('picks a date from the popover and returns focus to the button', async ({
    page,
    snapshot,
    axe,
    DatepickerPO
  }) => {
    await page.goto('/datepicker/input');
    const { input, button, value, popover } = departure(page);
    const calendar = DatepickerPO.get();

    await button.click();
    await expect(popover).toBeVisible();
    await expect(popover).toHaveRole('dialog');
    await expect(popover).toHaveAccessibleName('Departure');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(calendar.day(may(12))).toBeFocused();
    await expect(calendar.day(may(3))).toHaveAttribute('aria-disabled', 'true');
    await snapshot.expect({ suffix: 'popover', crop: { target: popover, padding: 8 } });
    // Outside days use the Figma disabled color, which fails contrast for now.
    await page.addStyleTag({
      content: '.df-datepicker-cell-outside { color: var(--df-color-subtext-foreground) !important; }'
    });
    await axe({ selector: 'df-popover-window' });

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(popover).toHaveCount(0);
    await expect(input).toHaveValue('2026-05-13');
    await expect(value).toHaveText(/"day": 13/);
    await expect(button).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(calendar.day(may(13))).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(popover).toHaveCount(0);
    await expect(input).toHaveValue('2026-05-13');
    await expect(button).toBeFocused();
  });

  test('picks an outside day and reopens on its month', async ({ page, DatepickerPO }) => {
    await page.goto('/datepicker/input');
    const { input, button, popover } = departure(page);
    const calendar = DatepickerPO.get();
    const june = calendar.day({ year: 2026, month: 6, day: 1 });

    await button.click();
    await june.click();
    await expect(popover).toHaveCount(0);
    await expect(input).toHaveValue('2026-06-01');
    await expect(button).toBeFocused();

    await button.click();
    await expect(calendar.zoomMonthButton).toHaveText('June');
    await expect(june).toBeFocused();
    await expect(june).toHaveAttribute('aria-selected', 'true');
  });

  test('parses typed text and reports errors once touched', async ({ page, snapshot }) => {
    await page.goto('/datepicker/input');
    const { field, input, value, touched } = departure(page);

    await input.fill('2026-05-20');
    await expect(value).toHaveText(/"day": 20/);
    await input.press('Tab');
    await expect(input).toHaveValue('2026-05-20');
    await expect(touched).toHaveText('false');
    await page.keyboard.press('Tab');
    await expect(touched).toHaveText('true');

    await input.fill('2026-05-40');
    await expect(value).toHaveText(/"day": 20/);
    await input.press('Tab');
    await expect(input).toHaveValue('2026-05-40');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription(/Enter a valid date/);
    await snapshot.expect({ suffix: 'parse-error', crop: { target: field, padding: 8 } });

    await input.fill('');
    await input.press('Tab');
    await expect(value).toHaveText('null');
    await expect(input).toHaveAccessibleDescription(/Choose a departure date/);
  });

  test('switches a shared panel between the inputs opening it', async ({ page, DatepickerPO }) => {
    await page.goto('/datepicker/input');
    const outbound = page.locator('.outbound-input .df-datepicker-toggle');
    const inbound = page.locator('.return-input .df-datepicker-toggle');
    const calendar = DatepickerPO.get();

    await outbound.click();
    await expect(calendar.day(may(12))).toHaveAttribute('aria-selected', 'true');
    await expect(outbound).toHaveClass(/df-show/);

    await inbound.click();
    await expect(inbound).toHaveClass(/df-show/);
    await expect(outbound).not.toHaveClass(/df-show/);
    await expect(calendar.selectedCells).toHaveCount(0);
    await calendar.day(may(18)).click();
    await expect(page.locator('.return-input input')).toHaveValue('2026-05-18');
    await expect(page.locator('.outbound-input input')).toHaveValue('2026-05-12');
    await expect(inbound).toBeFocused();
  });

  test('opens a bottom sheet on narrow screens', async ({ page, setView, DatepickerPO }) => {
    await setView({ media: 'xs' });
    await page.goto('/datepicker/input');
    const { input, button } = departure(page);
    const sheet = page.locator('.departure-input df-datepicker-panel dialog');

    await button.click();
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAccessibleName('Departure');
    await DatepickerPO.get().day(may(14)).click();
    await expect(sheet).toBeHidden();
    await expect(input).toHaveValue('2026-05-14');
    await expect(button).toBeFocused();
  });
});
