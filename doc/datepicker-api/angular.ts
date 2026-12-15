/**
 * Proposed Angular public surfaces. Interfaces describe signal inputs/models/outputs and methods;
 * they do not register Angular components, directives or providers.
 * Not exported by a production package. ./README.md is the decision record; defaults and behavioral rules are there.
 * Keep relationships.md and examples/ in sync when changing these contracts.
 */
import type { InputSignal, ModelSignal, OutputRef, Signal, TemplateRef } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import type { DfFormFieldControlReference } from '../../projects/angular/components/src/form-field/form-field-control';
import type { DfPopoverPlacementArray } from '../../projects/angular/components/src/popover/popover';
import type {
  DfDate,
  DfDateRange,
  DfDateRangeEndpoint,
  DfDateTextAdapter,
  DfDateTextFormat,
  DfDatepickerDayContext,
  DfDatepickerMonthContext,
  DfDatepickerRangeDayContext,
  DfDatepickerSize,
  DfDatepickerView,
  DfDatepickerWeekday,
  DfDatepickerYearContext,
  DfYearMonth
} from './types';

/** <df-datepicker>: renderer/navigation only, no value model and no forms implementation. */
export interface DfDatepickerApi {
  readonly minDate: InputSignal<DfDate | undefined>;
  readonly maxDate: InputSignal<DfDate | undefined>;
  /**
   * current is the rendered grid's month, which can differ from date.month for outside days.
   * Pure callback evaluated by the core: signals read inside it are not tracked.
   * Pass a new function to re-evaluate availability, e.g. derived with computed().
   * current is supplied for every rendered day cell; omitted for value-only validation by a wrapper.
   * For month/year reachability, test candidate days with their own year/month as current.
   */
  readonly isDateDisabled: InputSignal<((date: DfDate, current?: DfYearMonth) => boolean) | undefined>;
  /**
   * Default []. An unordered set by date-field equality, supplied by the owner.
   * No endpoint/adjacency inference, automatic toggling, or mutation on activation.
   */
  readonly selectedDates: InputSignal<readonly DfDate[]>;
  /** Disables date activation and built-in navigation; arrows remain visible. Default false. */
  readonly disabled: InputSignal<boolean>;

  /**
   * Current navigation anchor. When unbound, follows the first selected date (or today), constrained to bounds,
   * until the user's first selection; then stays where the user selected.
   * Two-way model: parent writes reposition the calendar; calendar navigation updates the parent.
   * Identifies the displayed month, year or year page according to view. Does not select a date or steal DOM focus.
   */
  readonly displayDate: ModelSignal<DfDate>;
  /** Default days. Two-way navigation state, not selection granularity. All three views are in initial scope. */
  readonly view: ModelSignal<DfDatepickerView>;
  // Built-in heading buttons and previous/next arrows. Choosing a year/month drills down without emitting dateSelect.
  // Month/year selection is deferred.
  /** Default md. Density/preferred width; available CSS width controls the grid. */
  readonly size: InputSignal<DfDatepickerSize>;
  /** Default 1 (Monday). Days view only; does not change ISO week numbering. */
  readonly firstDayOfWeek: InputSignal<DfDatepickerWeekday>;
  /** Days view only. */
  readonly showWeekNumbers: InputSignal<boolean>;
  /**
   * Default 1, at most 3. Several side-by-side months under one navigation, starting at displayDate's month.
   * Above 1: plain month headings, previous/next move by one month and zoom is unavailable.
   */
  readonly displayMonths: InputSignal<number>;
  /** Default true. False leaves leading/trailing day positions empty. */
  readonly showOutsideDays: InputSignal<boolean>;
  // Date/weekday/month labels use the application locale through the existing i18n implementation.
  /** Per-instance overrides of scoped DfDatepickerConfig labels, following pagination/rating. */
  readonly ariaPreviousLabel: InputSignal<string | undefined>;
  readonly ariaNextLabel: InputSignal<string | undefined>;
  readonly ariaChooseMonthLabel: InputSignal<string | undefined>;
  readonly ariaChooseYearLabel: InputSignal<string | undefined>;
  readonly ariaWeekNumberLabel: InputSignal<string | undefined>;
  /** Public aliases: aria-label / aria-labelledby. Labelledby takes precedence. */
  readonly ariaLabel: InputSignal<string | undefined>;
  readonly ariaLabelledBy: InputSignal<string | undefined>;
  /** Shared default; the owning control's dayTemplate takes precedence. */
  readonly dayTemplate: InputSignal<TemplateRef<DfDatepickerDayContext> | undefined>;
  /** Navigation cell content only; the calendar owns interaction, focus and accessibility. */
  readonly monthTemplate: InputSignal<TemplateRef<DfDatepickerMonthContext> | undefined>;
  readonly yearTemplate: InputSignal<TemplateRef<DfDatepickerYearContext> | undefined>;

  /**
   * User explicitly chooses an eligible day with click/tap/Enter/Space, including a selected day.
   * Days view only. Month/year navigation never emits selection.
   * Emits intent only: the wrapper decides how to update its value and selectedDates.
   */
  readonly dateSelect: OutputRef<DfDate>;
  /**
   * Eligible day under a hovering pointer; null when the pointer leaves eligible days or the hovered
   * cell becomes unavailable/is removed. Keyboard focus and touch selection do not synthesize hover.
   * Reports interaction only; range preview and selection updates belong to the wrapper.
   * Days view only; clears on leaving days view. Never changes selectedDates or a form value.
   */
  readonly dateHover: OutputRef<DfDate | null>;
  /** Actual day-cell DOM focus, including disabled days; null outside day cells, including other views. */
  readonly dateFocus: OutputRef<DfDate | null>;
  /** Bounds, domain, disabled state and displayed months reflected for the built-in arrows and custom content. */
  readonly canNavigatePrevious: Signal<boolean>;
  readonly canNavigateNext: Signal<boolean>;
  /** Relative zoom availability; false while several months are displayed. */
  readonly canZoomIn: Signal<boolean>;
  readonly canZoomOut: Signal<boolean>;
  /** Previous/next month, year or year page according to view. Never selects a day. */
  previous(): void;
  next(): void;
  /** Go directly to a named view around the current anchor. No-op while several months are displayed. */
  zoom(view: DfDatepickerView): void;
  /** years → months → days; no-op at the endpoint. */
  zoomIn(): void;
  /** days → months → years; no-op at the endpoint. */
  zoomOut(): void;
  /** Focus the current view's focus target. Use displayDate when opening a panel to request a specific day. */
  focus(options?: FocusOptions): void;
}

/** Positioning and initial focus for one opening. The owner keeps the value and active endpoint. */
export interface DfDatepickerOpenOptions {
  readonly displayDate?: DfDate;
  readonly anchor: HTMLElement;
  /** Defaults to anchor. Receives aria-expanded/controls, and identifies the opening interaction. */
  readonly trigger?: HTMLElement;
  /** Defaults to trigger. Used for Escape/cancel; outside pointer dismissal must not steal focus. */
  readonly returnFocus?: HTMLElement;
}

/** <df-datepicker-panel>: lazy content, optional header/footer and DfPopover/DfModal composition; no selection or forms. */
export interface DfDatepickerPanelApi {
  readonly placement: InputSignal<DfPopoverPlacementArray>;
  readonly container: InputSignal<'body' | null>;
  readonly animated: InputSignal<boolean>;
  /** Defaults to true. Closes after a pick if the selection directive or opening control has a date or range end. */
  readonly closeOnSelect: InputSignal<boolean>;
  readonly ariaLabel: InputSignal<string | undefined>;
  readonly ariaLabelledBy: InputSignal<string | undefined>;
  /** Read-only: opening needs an anchor; no independent [(opened)] that lacks that context. */
  readonly opened: Signal<boolean>;
  /** After the opening transition, following DfPopover naming and timing. */
  readonly shown: OutputRef<void>;
  /** After the closing transition, regardless of how closing was requested. No selection outcome. */
  readonly hidden: OutputRef<void>;
  /** Resolves after the opening transition. */
  open(options: DfDatepickerOpenOptions): Promise<void>;
  /** Resolves after the closing transition; never applies, cancels or clears a value itself. */
  close(): Promise<void>;
}

/** <df-datepicker-header>: optional heading for both presentations. Labels the panel unless ariaLabelledBy is set. */
export interface DfDatepickerHeaderApi {
  readonly id: InputSignal<string | undefined>;
}

// <df-datepicker-footer> is a content/styling slot with no inputs or behavior contract.
// Header/footer live inside the panel's lazy ng-template. The footer has no implicit buttons.

/** Context of generated-panel headerTemplate/footerTemplate. Documents the shape; no required runtime wrapper. */
export interface DfDatepickerPanelTemplateContext {
  /** Live calendar: navigation commands and availability signals. Do not retain after the content is destroyed. */
  readonly datepicker: DfDatepickerApi;
  /** Closes the panel; never applies, cancels or clears a value. */
  readonly close: () => Promise<void>;
}

/**
 * Common built-in control surface. Required/invalid/errors etc. follow FormValueControl and
 * existing DfFormFieldControl integration. Implementations must use real Angular signal metadata.
 * Documentation factoring only: no shared runtime base class or exported interface is required.
 */
export interface DfDateControlApi<T> extends FormValueControl<T> {
  readonly value: ModelSignal<T>;
  readonly disabled: InputSignal<boolean>;
  readonly touch: OutputRef<void>;
  focus(options?: FocusOptions): void;
  /** Clear raw text/preview/draft editing state; do not replace the form's supplied reset value. */
  reset(): void;
  /** Explicit user operation; writes the empty value for this control. */
  clear(): void;
}

/** DfSingleDateSelection: df-datepicker[dfSingleDate], exportAs dfSingleDate. Default value null. */
export type DfSingleDateSelectionApi = DfDateControlApi<DfDate | null>;

/**
 * DfDateRangeSelection: df-datepicker[dfDateRange], exportAs dfDateRange.
 * Default { start: null, end: null }.
 */
export type DfDateRangeSelectionApi = DfDateControlApi<DfDateRange>;

/**
 * Marker directives typing `let` bindings through `ngTemplateContextGuard`; the template is still passed to the
 * dayTemplate/monthTemplate/yearTemplate inputs. Selector → context:
 * ng-template[dfDatepickerDay] → DfDatepickerDayContext, [dfDatepickerRangeDay] → DfDatepickerRangeDayContext,
 * [dfDatepickerMonth] → DfDatepickerMonthContext, [dfDatepickerYear] → DfDatepickerYearContext.
 */
export interface DfDatepickerTemplateContexts {
  dfDatepickerDay: DfDatepickerDayContext;
  dfDatepickerRangeDay: DfDatepickerRangeDayContext;
  dfDatepickerMonth: DfDatepickerMonthContext;
  dfDatepickerYear: DfDatepickerYearContext;
}

/** Inputs shared by df-date-input and df-date-range-input. */
export interface DfDateTextControlInputs {
  readonly minDate: InputSignal<DfDate | undefined>;
  readonly maxDate: InputSignal<DfDate | undefined>;
  /** Same pure callback as the calendar; omit current when validating a value without a grid. */
  readonly isDateDisabled: InputSignal<((date: DfDate, current?: DfYearMonth) => boolean) | undefined>;
  /** Omit to generate a panel. On an external calendar the opening control overrides each constraint it sets. */
  readonly picker: InputSignal<DfDatepickerPanelApi | undefined>;
  /** Default 'iso'. Built-in preset name or consumer adapter; applies per endpoint for a range. */
  readonly textAdapter: InputSignal<DfDateTextFormat | DfDateTextAdapter>;
  /** Default md. Field and generated calendar density. */
  readonly size: InputSignal<DfDatepickerSize>;

  // The remaining inputs configure only the generated calendar and panel.
  readonly firstDayOfWeek: InputSignal<DfDatepickerWeekday>;
  readonly showWeekNumbers: InputSignal<boolean>;
  readonly displayMonths: InputSignal<number>;
  readonly showOutsideDays: InputSignal<boolean>;
  readonly monthTemplate: InputSignal<TemplateRef<DfDatepickerMonthContext> | undefined>;
  readonly yearTemplate: InputSignal<TemplateRef<DfDatepickerYearContext> | undefined>;
  /** Generated-panel header/footer content; no implicit footer buttons or commit policy. */
  readonly headerTemplate: InputSignal<TemplateRef<DfDatepickerPanelTemplateContext> | undefined>;
  readonly footerTemplate: InputSignal<TemplateRef<DfDatepickerPanelTemplateContext> | undefined>;
  /** Popover placement for the generated panel from the sm breakpoint. */
  readonly placement: InputSignal<DfPopoverPlacementArray>;
}

/**
 * <df-date-input>, exportAs dfDateInput. One date-valued form control with an internal text input and calendar button.
 * Composes the existing input/group/button primitives. No separate public calendar-button addon is required.
 */
export interface DfDateInputApi
  extends DfDateControlApi<DfDate | null>, DfDateTextControlInputs, DfFormFieldControlReference {
  /** Generated by default. Applied to the native input, not duplicated on the component host. */
  readonly id: InputSignal<string>;
  /** Default empty, following FormValueControl. Forwarded to the native text input; omit the attribute when empty. */
  readonly name: InputSignal<string>;
  /** Forwarded to the internal native text input. */
  readonly placeholder: InputSignal<string | undefined>;
  readonly autocomplete: InputSignal<string | undefined>;
  /** Public aliases: aria-label / aria-labelledby / aria-describedby; forwarded to the native input. */
  readonly ariaLabel: InputSignal<string | undefined>;
  readonly ariaLabelledBy: InputSignal<string | undefined>;
  readonly ariaDescribedBy: InputSignal<string | undefined>;
  /** Calendar button label; defaults to the scoped DfDatepickerConfig label. */
  readonly ariaOpenCalendarLabel: InputSignal<string | undefined>;
  /** Consumer override, winning over an explicit calendar's; omitted means the default day presentation. */
  readonly dayTemplate: InputSignal<TemplateRef<DfDatepickerDayContext> | undefined>;
  /** Focus the internal native input, including when requested through Signal Forms. */
  focus(options?: FocusOptions): void;
  /** Defaults to the internal group anchor and calendar button trigger/return focus. */
  open(options?: Partial<DfDatepickerOpenOptions>): Promise<void>;
}

/**
 * <df-date-range-input>, exportAs dfDateRangeInput. One control around two input endpoints, whatever the layout.
 * Use the combined field or project two df-date-input children with dfRangeStart and dfRangeEnd.
 * Its generated panel stays open after a pick (closeOnSelect false); the calendar button toggles it.
 */
export interface DfDateRangeInputApi extends DfDateControlApi<DfDateRange>, DfDateTextControlInputs {
  /** Accessible names of the combined field's start and end inputs. */
  readonly startLabel: InputSignal<string | undefined>;
  readonly endLabel: InputSignal<string | undefined>;
  /** Placeholder of both generated endpoint inputs. */
  readonly placeholder: InputSignal<string | undefined>;
  /**
   * Proposed typed override: the range wrapper supplies base fields plus computed range flags.
   * Its internal adapter renders this template; do not pass it directly to the base calendar as a base-only template.
   */
  readonly dayTemplate: InputSignal<TemplateRef<DfDatepickerRangeDayContext> | undefined>;
  readonly activeEndpoint: Signal<DfDateRangeEndpoint | null>;
  /** The combined layout's button calls this with the endpoint being edited, else the first empty one, else 'start'. */
  open(endpoint: DfDateRangeEndpoint, options?: Partial<DfDatepickerOpenOptions>): Promise<void>;
  focusEndpoint(endpoint: DfDateRangeEndpoint, options?: FocusOptions): void;
}
