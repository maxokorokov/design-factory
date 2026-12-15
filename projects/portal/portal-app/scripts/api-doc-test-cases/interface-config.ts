import { injectDfComponentConfig, provideDfComponentConfig } from './widget-config-marker';

/** Labels for the calendar. */
export interface CalendarConfig {
  /** Calendar name. */
  label: string;
}

/** Provide calendar labels. */
export const provideCalendarConfig = provideDfComponentConfig<CalendarConfig>('calendar');
/** Read calendar labels. */
export const injectCalendarConfig = injectDfComponentConfig<CalendarConfig>('calendar');
