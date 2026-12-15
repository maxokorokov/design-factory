import { assertInInjectionContext, assertNotInReactiveContext } from '@angular/core';
import { injectDfComponentConfig, provideDfComponentConfig } from '@design-factory/angular/internals';

/**
 * Translatable labels of the datepicker components in the providing injector, unless overridden on a component.
 * Dates, weekdays, months and years are formatted with the application locale.
 *
 * @since 23.0
 */
export interface DfDatepickerConfig {
  /** Accessible name of the calendar. Defaults to `'Calendar'`. */
  ariaLabel: string;
  /** Accessible name of the previous button. Defaults to `'Previous'`. */
  ariaPreviousLabel: string;
  /** Accessible name of the next button. Defaults to `'Next'`. */
  ariaNextLabel: string;
  /** Accessible description of the month heading button. Defaults to `'Choose month'`. */
  ariaChooseMonthLabel: string;
  /** Accessible description of the year heading button. Defaults to `'Choose year'`. */
  ariaChooseYearLabel: string;
  /** Accessible name of the week number column. Defaults to `'Week number'`. */
  ariaWeekNumberLabel: string;
  /** Accessible name of the calendar button of date inputs. Defaults to `'Open calendar'`. */
  ariaOpenCalendarLabel: string;
  /** Label of the range start. Defaults to `'From'`. */
  startLabel: string;
  /** Label of the range end. Defaults to `'To'`. */
  endLabel: string;
}

/**
 * @internal
 */
export const DATEPICKER_CONFIG_KEY = 'datepicker' as const;

/**
 * Provides labels for the datepicker components.
 *
 * @example
 * ```ts
 * @Component({
 *   providers: [provideDfDatepickerConfig({ ariaPreviousLabel: 'Previous month' })]
 * })
 * export class ExampleComponent {}
 * ```
 *
 * @param config - Partial configuration or a function that receives the parent configuration and returns a partial configuration.
 *
 * @since 23.0
 */
export const provideDfDatepickerConfig = provideDfComponentConfig<DfDatepickerConfig>(DATEPICKER_CONFIG_KEY);

const injectDatepickerConfig = injectDfComponentConfig<DfDatepickerConfig>(DATEPICKER_CONFIG_KEY);

/**
 * Injects writable datepicker configuration overrides for the current providing injector.
 *
 * @remarks Call from an injection context outside any reactive computation; retain and read the returned signal reactively.
 *
 * @example
 * ```ts
 * @Component({
 *   providers: [provideDfDatepickerConfig()]
 * })
 * export class ExampleComponent {
 *   readonly datepickerConfig = injectDfDatepickerConfig();
 * }
 * ```
 *
 * @returns A writable signal containing the local overrides, without inherited or provider defaults.
 *
 * @since 23.0
 */
export const injectDfDatepickerConfig = () => {
  assertNotInReactiveContext(
    injectDfDatepickerConfig,
    'Call it outside the reactive context and reuse the returned signal.'
  );
  assertInInjectionContext(injectDfDatepickerConfig);
  return injectDatepickerConfig();
};
