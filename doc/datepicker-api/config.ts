/**
 * Companion draft; ./README.md is the current decision record.
 *
 * Proposed Angular configuration contract, not a runtime implementation or package export.
 * Follow pagination/rating's scoped DF configuration helpers in datepicker.config.ts.
 * Only translatable UI labels belong here; dates/months/years are formatted using the locale.
 * Keep relationships.md and examples/ in sync when changing these contracts.
 */
import type {
  injectDfComponentConfig,
  provideDfComponentConfig
} from '../../projects/angular/components/src/internals/config';

export interface DfDatepickerConfig {
  readonly ariaLabel: string;
  readonly ariaPreviousLabel: string;
  readonly ariaNextLabel: string;
  readonly ariaChooseMonthLabel: string;
  readonly ariaChooseYearLabel: string;
  readonly ariaWeekNumberLabel: string;
  /** Accessible name for the integrated df-date-input calendar button. */
  readonly ariaOpenCalendarLabel: string;
  /** Default accessible names for the combined range inputs ("From" / "To"). */
  readonly startLabel: string;
  readonly endLabel: string;
}

/** Planned helper, created with provideDfComponentConfig<DfDatepickerConfig>('datepicker'). */
export declare const provideDfDatepickerConfig: ReturnType<typeof provideDfComponentConfig<DfDatepickerConfig>>;

/** Planned helper with the same injection/reactive-context guards used by the other DF components. */
export declare const injectDfDatepickerConfig: ReturnType<typeof injectDfComponentConfig<DfDatepickerConfig>>;
