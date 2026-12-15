import { InjectionToken, type Signal, type TemplateRef, type WritableSignal } from '@angular/core';
import { injectWidgetConfig, toAngularSignal } from '@design-factory/angular/internals';
import type { DatepickerValue } from '@design-factory/core/components/datepicker';
import { DATEPICKER_CONFIG_KEY, type DfDatepickerConfig } from './datepicker.config';
import type { DfDate, DfDateConstraints, DfDatepickerDayContext, DfDateRangeEndpoint } from './datepicker.types';

/**
 * Value and constraints supplied to the calendar by a selection directive on its host, or by the control owning its panel.
 * @internal
 */
export interface ɵDfDatepickerSelection {
  readonly mode: 'single' | 'range';
  readonly value: Signal<DatepickerValue>;
  readonly setValue: (value: DatepickerValue) => void;
  readonly minDate?: Signal<DfDate | undefined>;
  readonly maxDate?: Signal<DfDate | undefined>;
  readonly isDateDisabled?: Signal<DfDateConstraints['isDateDisabled']>;
  readonly disabled: Signal<boolean>;
  readonly labelledBy: Signal<string | undefined>;
  /** Range endpoint replaced by the next activated day; `null` applies the default range rules. */
  readonly endpoint?: Signal<DfDateRangeEndpoint | null>;
  /** The owning control's template takes precedence over the calendar's. */
  readonly dayTemplate?: Signal<TemplateRef<DfDatepickerDayContext> | undefined>;
}

export const ɵDF_DATEPICKER_SELECTION = new InjectionToken<ɵDfDatepickerSelection>('ɵDfDatepickerSelection');

/**
 * Provided by `df-datepicker-panel` to the calendar mounted in its content.
 * @internal
 */
export interface ɵDfDatepickerPanelHost {
  readonly closeOnSelect: Signal<boolean>;
  readonly ɵopening: Signal<{ displayDate?: DfDate }>;
  /** Selection of the control that opened the panel, used by a calendar without its own selection directive. */
  readonly ɵowner: WritableSignal<ɵDfDatepickerSelection | null>;
  close(): Promise<void>;
}

/** Provided by `df-datepicker-panel`: its calendar takes focus on opening and may close it after a selection. */
export const ɵDF_DATEPICKER_PANEL = new InjectionToken<ɵDfDatepickerPanelHost>('ɵDfDatepickerPanel');

export const ɵisSameDate = (a: DfDate | null, b: DfDate | null): boolean =>
  a === b || (!!a && !!b && a.year === b.year && a.month === b.month && a.day === b.day);

const DF_DATEPICKER_I18N_DEFAULTS: DfDatepickerConfig = {
  ariaLabel: $localize`:@@df.datepicker.label:Calendar`,
  ariaPreviousLabel: $localize`:@@df.datepicker.previous:Previous`,
  ariaNextLabel: $localize`:@@df.datepicker.next:Next`,
  ariaChooseMonthLabel: $localize`:@@df.datepicker.chooseMonth:Choose month`,
  ariaChooseYearLabel: $localize`:@@df.datepicker.chooseYear:Choose year`,
  ariaWeekNumberLabel: $localize`:@@df.datepicker.weekNumber:Week number`,
  ariaOpenCalendarLabel: $localize`:@@df.datepicker.openCalendar:Open calendar`,
  startLabel: $localize`:@@df.datepicker.start:From`,
  endLabel: $localize`:@@df.datepicker.end:To`
};

/** Returns a reader of the configured datepicker labels, falling back to the localized defaults. */
export const ɵinjectDatepickerLabel = (): ((key: keyof DfDatepickerConfig) => string) => {
  const config = toAngularSignal(injectWidgetConfig<DfDatepickerConfig>(DATEPICKER_CONFIG_KEY));
  return (key) => config()?.[key] ?? DF_DATEPICKER_I18N_DEFAULTS[key];
};
