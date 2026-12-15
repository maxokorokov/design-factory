# DF datepicker: decisions, API and implementation plan

Consolidated on **19 November 2026** for review on **`feat/df-datepikcer`**.

This is the review entry point and current decision record for the replacement datepicker. It describes intended
behavior, not a shipped implementation. No production component is implemented by these documentation changes.

**Status:** the component boundaries, interaction model and API direction below reflect the decisions reached in the
design discussion. Decisions D18–D22 were added after reviewing the
[Component Pages Figma design](#references) and the existing e2e coverage. The migration sequence is the latest
implementation recommendation for review. Items explicitly listed under [Open decisions](#open-decisions) are not
settled contracts.

## Reading guide

| Material                                                                                   | Purpose and status                                                                          |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| This README                                                                                | Current decisions, consolidated API, implementation strategy and acceptance criteria        |
| [DOM and layout sketch](./dom-layout.md)                                                   | Proposed structure, inspected Figma geometry, responsive styling and class migration        |
| [TypeScript drafts](./angular.ts), [value types](./types.ts), [configuration](./config.ts) | Proposed public surfaces, synchronized with this record                                     |
| [Relationship diagrams](./relationships.md)                                                | Ownership, contract and composition maps, synchronized with this record                     |
| [Examples](./examples/README.md)                                                           | Review-only components in one flat directory with inline templates; not runnable demos      |
| [Existing package README](../../projects/angular/components/src/datepicker/README.md)      | Status of the rebuilt entry point; the copied baseline and earlier notes are in git history |

When these artifacts disagree, use this README for the current decision. Synchronized drafts are not evidence that the
proposed runtime already exists. Preserve consumer edits while updating examples. Do not introduce stubs or production
exports to make review-only examples compile.

## Problem and intended result

The current experimental Angular entrypoint contains a copied ng-bootstrap datepicker. Its passing copied tests establish
a compatibility baseline; they do not validate the new design. The old inline picker owns a single-date form model, and
the old input directive couples a popup to one native input. We need reusable calendar navigation, flexible selection
owners, simple default controls, shared floating panels, responsive layout and three zoom levels.

The common cases should require only one component:

```html
<df-date-input [formField]="bookingForm.departure" /> <df-date-range-input [formField]="bookingForm.stay" />
```

Both provide their own panel and calendar when no `picker` is supplied. Advanced consumers can declare the panel and
calendar explicitly, share a panel among controls, customize templates, or implement their own form control. All forms
integration in the new implementation uses Angular **Signal Forms**.

## Decision record

| ID  | Decision                                                                   | Reason / consequence                                                                                               |
| --- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| D01 | Separate calendar, panel and value-owning controls                         | Calendar interaction and overlay behavior can be reused by different selection models                              |
| D02 | The bare calendar has no form model or selection mode                      | It receives live selected dates and reports day-selection intent; owners decide how values change                  |
| D03 | Built-in single and range owners, plus custom controls                     | Normal consumers get automatic selection behavior; complex models remain possible without a required DF base class |
| D04 | Signal inputs, outputs and two-way navigation models; Signal Forms only    | Follow the next-generation Angular component conventions                                                           |
| D05 | Immutable ISO/Gregorian date fields                                        | Date-only values remain independent of Angular, DOM, time zones and date-library instances                         |
| D06 | Three zoom levels in the initial delivery                                  | Days, months and years share one built-in navigation system; month/year cells navigate toward day selection        |
| D07 | Separate day/month/year template contexts                                  | Each template has meaningful types; range owners enrich day context intrinsically                                  |
| D08 | Separate selection, pointer hover and DOM focus events                     | Hover/focus can drive a preview without changing selection                                                         |
| D09 | Dynamic bounds and pure disabled-date callback with rendered-month context | A new callback updates availability while open. Outside days use the visible grid's month.                         |
| D10 | Reuse DF overlays behind a datepicker panel                                | Desktop uses popover; narrow screens use a full-width modal sheet. No new positioning engine or dependency         |
| D11 | Overlay closing is independent of selecting/applying/cancelling            | Use `open`, `close`, `opened`, `shown`, `hidden`; no datepicker-specific close reasons                             |
| D12 | Default input/range components own native inputs and calendar affordances  | The simplest cases are one component; advanced composition remains available                                       |
| D13 | Use `DfDateTextAdapter` terminology and built-in format presets            | Text representation is independent of the date model and calendar system                                           |
| D14 | Use application localization and scoped label configuration                | No calendar `locale` input or custom-calendar provider hierarchy                                                   |
| D15 | Responsive CSS Grid with a constant body height                            | Six week rows are always rendered; same markup for three sizes; nothing below the grid moves on navigation         |
| D16 | Calendar behavior lives in a `@design-factory/core` widget                 | Signal-based (tansu) state and commands shared with future React; the Angular component is a thin renderer         |
| D17 | No editing-session abstraction                                             | Owners keep values, drafts, active endpoints and reopening state in ordinary signals                               |
| D18 | Several side-by-side months in the initial delivery                        | Figma range popups show two months (three in compositions); `displayMonths` on the calendar, at most 3             |
| D19 | Configurable outside days, fixed week rows                                 | Six weeks per grid. Only the outer edges can show adjacent dates.                                                  |
| D20 | Panel header and footer are content slots                                  | Explicit and generated panels accept a header/footer with calendar access; no built-in buttons or commit policy    |
| D21 | Replace the copied implementation in the existing entry point immediately  | `@design-factory/angular/datepicker` drops `Ngb*`/compat exports; the legacy DF package stays untouched            |
| D22 | W3C APG keyboard conventions; `size` naming on every component             | Shift+PageUp/PageDown moves by year (legacy Alt+PageUp/PageDown is not kept); no `dfSize` on datepicker components |
| D23 | Year pages of 12 aligned to multiples of 12 within years 1–9999            | Pages such as 2016–2027 advance without overlap. Positions outside the domain stay empty.                          |

## Scope

### Initial delivery

- Gregorian calendar, day/month/year zoom navigation, and one or more side-by-side months in the days view.
- Fixed six-week grid and configurable outside days, always within a constant body height.
- Single-date and range selection inline; single-date and range text controls.
- Default self-contained controls and explicit/custom/shared panel composition.
- User-overridable day, month and year templates; built-in range presentation and typed range flags.
- Reactive bounds and disabled rules, keyboard navigation, pointer interactions, accessible naming and focus management.
- Three densities (`sm`, `md`, `lg`), available-width grid sizing, desktop popover and mobile modal presentation.
- Application-localized labels and date names; ISO, day-first and month-first text formats, plus custom adapters (IATA
  deferred).
- Unit, Signal Forms integration, browser interaction, accessibility and visual coverage delivered with each slice.

### Removed from the new public surface

- Alternative calendars and their calendar-specific localization implementations.
- Native `Date`/UTC model adapters and arbitrary model conversion inside the calendar.
- Template-driven forms, classic reactive-form integration and `ControlValueAccessor` support.
- Navigation select boxes, navigation modes and hiding/replacing the built-in navigation.
- Collapsing the body height when weeks or outside days are hidden.
- The copied ng-bootstrap implementation and every `Ngb*`/compatibility export of `@design-factory/angular/datepicker`.
- A public mutable calendar state object, the old monolithic service contract and whole-calendar content replacement.
- Raw input-only popup directive as the primary single-date control.
- Copied popup creation, selector-based anchoring, autoclose and focus-trap infrastructure.
- Session objects, selection outcome close reasons, a public `readonly` calendar input, and a separate unavailable-date-list input.

### Deferred

Built-in Clear/Cancel/Done footer buttons and their draft/commit policy (applications place these buttons in the footer
slot and own the policy), the Figma "Special event" day marker
as a built-in state, vertically scrolling/virtualized month lists, month-only and year-only selection controls,
built-in multiple-date, multiple-range and mixed-value controls. Custom controls may already combine individual dates
and ranges using the calendar/panel building blocks. A future month/year value could still use `DfDate` normalized to the
first day, but selection-unit validation is a separate design; changing `view` does not enable month/year selection.

## Ownership and interaction

| Piece                                             | Owns                                                                                                                         |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `df-datepicker`                                   | Visible date/view, grid geometry, navigation, keyboard/focus, cell eligibility, selected-date semantics and template outlets |
| `df-datepicker-panel`                             | Overlay presentation, anchor/trigger handling, lifecycle, optional header/footer and focus restoration                       |
| Inline selection directive or input/range control | Form value, selection rules, range flags/preview, text editing where applicable, close/commit policy and reopening policy    |
| Application-provided control                      | Its own complex model and validation, implementing `FormValueControl<T>` when used in a form                                 |

For the bare calendar, `[selectedDates]` is a **live controlled input**, not an initial value. Clicking or pressing
Enter/Space on an eligible day emits `dateSelect(date)`. The calendar does not mutate the array. The owner updates its
value, derives selected dates, and Angular updates the rendering. A built-in owner performs this wiring automatically.

For ranges, the wrapper computes endpoints, interior and preview flags. The application should not have to reproduce the
range calculations from today's demos. Selection semantics and visual range shading are related but separate: the
calendar owns ARIA/focus and renders range state on the cell; the wrapper supplies the range flags through an internal
token, so custom day templates keep range visuals. Exact mapping of range interiors into `selectedDates`
and accessibility announcements must be fixed before the range slice ships.

Navigation changes `displayDate`/`view`, never the form value. The panel does not select dates. A control may commit a
selection and then close the panel; an Apply/Cancel control keeps its draft outside the calendar, commits explicitly on
Apply, and discards explicitly on Cancel. `close()` and `hidden` must never implicitly apply a draft.

## Value and template contracts

```ts
interface DfDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

interface DfYearMonth {
  readonly year: number;
  readonly month: number;
}

interface DfDateRange {
  readonly start: DfDate | null;
  readonly end: DfDate | null;
}

type DfDateRangeEndpoint = 'start' | 'end';
type DfDatepickerView = 'days' | 'months' | 'years';
type DfDatepickerSize = 'sm' | 'md' | 'lg';
type DfDatepickerWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
```

Month/day fields are one-based; weekdays use Monday=1. Range endpoints are inclusive and can represent a partially entered
range; empty is `{ start: null, end: null }`. Dates compare by fields, never object identity. The supported year domain is
1–9999 (D23).

The date shape is structurally compatible with the ISO Gregorian fields of `Temporal.PlainDate`, and date math supports
Gregorian dates only (years 1–9999). Read incoming date fields explicitly rather than
depending on enumerable properties, prototype identity or object spreading. Temporal is not a runtime dependency.

| Template context              | Fields                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `DfDatepickerDayContext`      | `$implicit`/`date: DfDate`, `month: DfYearMonth`, `outsideMonth`, `disabled`, `focused`, `today`, `selected` |
| `DfDatepickerMonthContext`    | `$implicit`/`month: DfYearMonth`, localized `label`, `currentMonth`, `disabled`, `focused`                   |
| `DfDatepickerYearContext`     | `$implicit`/`year: number`, localized `label`, `currentYear`, `disabled`, `focused`                          |
| `DfDatepickerRangeDayContext` | Day context plus `rangeStart`, `rangeEnd`, `inRange`, `inPreview`                                            |

Month/year contexts are independent of the day context and have no selected/range flags in this delivery. `inRange`
includes endpoints for a complete, ordered range; preview never commits a value. Templates render inside the library-owned
interaction element. The range wrapper must actually construct the enriched context; a TypeScript cast is insufficient.
Marker directives with Angular template-context guards type the `let` bindings: `ng-template[dfDatepickerDay]`,
`[dfDatepickerRangeDay]`, `[dfDatepickerMonth]` and `[dfDatepickerYear]`. They only type the template; it is still passed
through the `dayTemplate`/`monthTemplate`/`yearTemplate` inputs, so a template can be supplied by an input owner for a
shared panel. When both the owning control and an explicit calendar set a `dayTemplate`, the control's template wins:
the calendar's template is the shared default and each control can specialize it.

## Calendar API

The tables describe Angular signal surfaces: input = `InputSignal<T>`, model = `ModelSignal<T>`, output = `OutputRef<T>`.
These are not requirements to export a duplicate `*Api` interface for every runtime class.

| Name                                                                                                       | Kind / type                                                              | Contract                                                                      |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `minDate`, `maxDate`                                                                                       | Inputs, `DfDate \| undefined`                                            | Inclusive dynamic bounds                                                      |
| `isDateDisabled`                                                                                           | Input, `((date: DfDate, current?: DfYearMonth) => boolean) \| undefined` | Pure predicate with rendered-month context; pass a new function to refresh    |
| `selectedDates`                                                                                            | Input, `readonly DfDate[]`                                               | Default `[]`; unordered set by date-field equality; no automatic toggling     |
| `disabled`                                                                                                 | Input, `boolean`                                                         | Default false; disables activation and built-in navigation at every view      |
| `displayDate`                                                                                              | Model, `DfDate`                                                          | Navigation anchor; two-way; see default below                                 |
| `view`                                                                                                     | Model, `DfDatepickerView`                                                | Default `days`; two-way navigation state                                      |
| `size`                                                                                                     | Input, `DfDatepickerSize`                                                | Default `md`; preferred width/density, not a fixed cell-size API              |
| `firstDayOfWeek`                                                                                           | Input, `DfDatepickerWeekday`                                             | Default Monday; applies to days view                                          |
| `showWeekNumbers`                                                                                          | Input, `boolean`                                                         | ISO week numbers in days view only                                            |
| `displayMonths`                                                                                            | Input, `number`                                                          | Default 1, at most 3; side-by-side months starting at `displayDate`'s month   |
| `showOutsideDays`                                                                                          | Input, `boolean`                                                         | Default true. Only the first and last grids show outside days.                |
| `dayTemplate`                                                                                              | Input, `TemplateRef<DfDatepickerDayContext> \| undefined`                | Default day presentation if omitted; the owning control's template wins       |
| `monthTemplate`                                                                                            | Input, `TemplateRef<DfDatepickerMonthContext> \| undefined`              | Month navigation cell content                                                 |
| `yearTemplate`                                                                                             | Input, `TemplateRef<DfDatepickerYearContext> \| undefined`               | Year navigation cell content                                                  |
| `ariaLabel`, `ariaLabelledBy`                                                                              | Inputs, `string \| undefined`                                            | Public aliases `aria-label` / `aria-labelledby`; labelled-by takes precedence |
| `ariaPreviousLabel`, `ariaNextLabel`, `ariaChooseMonthLabel`, `ariaChooseYearLabel`, `ariaWeekNumberLabel` | Inputs, `string \| undefined`                                            | Overrides of scoped translated labels                                         |
| `dateSelect`                                                                                               | Output, `DfDate`                                                         | Eligible day activation, including an already selected day; reports intent    |
| `dateHover`                                                                                                | Output, `DfDate \| null`                                                 | Eligible day under a hovering pointer; no synthetic keyboard/touch hover      |
| `dateFocus`                                                                                                | Output, `DfDate \| null`                                                 | Actual day-cell focus, including individually disabled days                   |

Hover/focus clear when they end, their target disappears, or the calendar leaves the day view. Hover also clears when
the cell becomes unavailable. Month/year activation only navigates; it does not emit day selection/hover/focus events.

### Navigation commands and signals

```ts
readonly canNavigatePrevious: Signal<boolean>;
readonly canNavigateNext: Signal<boolean>;
readonly canZoomIn: Signal<boolean>;
readonly canZoomOut: Signal<boolean>;

previous(): void;
next(): void;
zoom(view: DfDatepickerView): void;
zoomIn(): void;
zoomOut(): void;
focus(options?: FocusOptions): void;
```

| Current view | Previous / next           | Choosing a cell                            |
| ------------ | ------------------------- | ------------------------------------------ |
| `days`       | Previous / next month     | Emits `dateSelect` for an eligible day     |
| `months`     | Previous / next year      | Sets the displayed month and opens `days`  |
| `years`      | Previous / next year page | Sets the displayed year and opens `months` |

`zoom('months')` or `zoom('years')` goes directly to a named level around the current anchor. Relative zoom-in means
`years → months → days`; zoom-out means the reverse. Commands share one state transition implementation. At an endpoint,
relative zoom is a no-op. `canZoomIn`/`canZoomOut` describe relative actions, not permission to jump to an arbitrary level.

Commands respect overall disabled state and navigation bounds; availability signals reflect that. Programmatic model
writes remain application-controlled state changes. Zoom alone preserves the anchor; choosing a year/month changes it,
clamping invalid day overflow and bounds. No command selects a day. Toolbar-driven navigation retains meaningful toolbar
focus; keyboard-driven transitions manage grid focus. Exact specific-date focus hooks are still open. `focus()` is the
explicit request to focus the current view's target.

When `displayDate` is not bound, the displayed period follows the first selected date (or today), constrained to
bounds. Programmatic value changes therefore move the calendar until the user's first selection; from then on the
period stays where the user selected, so picking a range end does not jump back to the start month.

Keep the previous/next arrows visible even when disabled. Navigation buttons use the `primary` variant: in the `days`
view, separate month and year outline buttons target `zoom('months')` and `zoom('years')`; in `months` and `years`
views, a single year/range button is shown (with `aria-pressed="true"` in `years` view to return to `days`). Custom
header/footer content may call the same public methods; this does not add a navigation replacement mode.

### Several months

Below the `sm` breakpoint (576px), range calendars show one month, both inline and in a panel. At wider viewport
widths they use the configured `displayMonths` again.

With `displayMonths > 1`, the days view renders that many complete months side by side under one navigation: previous
precedes the first month, next follows the last, and each month has a plain localized "Month Year" heading. There are
no zoom heading buttons, so the built-in UI stays in the days view. `previous()`/`next()` move by one month.
`canZoomIn`/`canZoomOut` are false and `zoom(...)` is a no-op while several months are displayed. Each month is its own
grid, labelled by its title in the shared navigation row. Only one cell across all grids is tabbable.

`displayDate` still identifies the first displayed month. Keyboard focus moving past the last visible day of the last
month (or before the first day of the first month) shifts the display by one month. A month needing six weeks uses its
sixth row while neighbouring months leave it empty, so all grids keep the same height.

At most three months are displayed. With `showOutsideDays` enabled, adjacent dates appear only before the first
month and after the last. Positions between months stay empty so each date appears once. With the option off,
both outer edges also stay empty.

Clicking an eligible outside day or activating it with Enter or Space shifts the view one month and applies the
usual selection rules. Focus follows the date into its own grid if the calendar stays open. For example, picking
February 3 from December–January shows January–February. A disabled outside day leaves the view and value unchanged.

### Keyboard

Follows the [W3C APG date picker dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).
Focus is roving: one cell across all displayed grids is tabbable, and Tab moves between navigation buttons and the grid.

| Keys                    | `days`                                 | `months`                    | `years`                         |
| ----------------------- | -------------------------------------- | --------------------------- | ------------------------------- |
| Arrows                  | ±1 day / ±1 week                       | ±1 month / ±1 row           | ±1 year / ±1 row                |
| Home / End              | First / last day of the focused week   | First / last month of row   | First / last year of row        |
| Shift+Home / End        | `minDate` / `maxDate`, if set          | `minDate` / `maxDate`       | `minDate` / `maxDate`           |
| PageUp / PageDown       | Same day in previous / next month      | Same month, previous / next | Same year, previous / next page |
| Shift+PageUp / PageDown | Same day in previous / next year       | —                           | —                               |
| Enter / Space           | Emits `dateSelect` for an eligible day | Opens `days` for that month | Opens `months` for that year    |

Moving focus clamps day overflow (31 → last day) and bounds; moving outside the visible period navigates. RTL mirrors
horizontal arrows. The legacy Shift+Home/End jump to the bounds is kept; the legacy Alt+PageUp/PageDown year shortcut
is not retained.

### Dynamic eligibility

`isDateDisabled` is a pure callback evaluated by the framework-agnostic core, so signals read inside it are not tracked.
To change availability, pass a new function, typically derived with `computed(() => { const x = source(); return (date) => … })`.
Bounds and the callback are re-evaluated whenever their inputs change.

For a rendered day, `current` is its grid's year/month. Check eligibility before navigating so February 1 at the end
of January uses January as its context. Value-only validation omits `current`.
For month/year reachability, test in-bounds dates using each date's own month, stopping at the
first eligible date. Never infer period eligibility from its first day alone.

A month/year cell is disabled when it contains no eligible date. Navigation arrows are bounded by min/max and the
supported domain, but pages containing only predicate-disabled dates remain traversable. Arbitrary predicates may require
scanning a whole visible period in the worst case; no eager scan of the entire supported date domain is justified.

## Controls, form binding and defaults

| Surface                       | Template export    | Value            | Empty value                  |
| ----------------------------- | ------------------ | ---------------- | ---------------------------- |
| `df-datepicker[dfSingleDate]` | `dfSingleDate`     | `DfDate \| null` | `null`                       |
| `df-datepicker[dfDateRange]`  | `dfDateRange`      | `DfDateRange`    | `{ start: null, end: null }` |
| `df-date-input`               | `dfDateInput`      | `DfDate \| null` | `null`                       |
| `df-date-range-input`         | `dfDateRangeInput` | `DfDateRange`    | `{ start: null, end: null }` |

Each value-owning control implements `FormValueControl<T>` and exposes `value: ModelSignal<T>`. Standalone `[(value)]`
binding is supported as well as `[formField]`. A required shared DF interface or runtime base class is unnecessary.
The generic `DfDateControlApi<T>` in the old draft is documentation factoring, not an extension requirement.

For inline selection, bind `minDate`, `maxDate` and `isDateDisabled` on `df-datepicker`. The selection directives
own the value. Text controls expose these constraints directly for the calendar they open.

Common control behavior includes disabled state, touch notification, validation integration and
`focus()`. `clear()` is an explicit value operation; `reset()` clears transient editing state without replacing the form's
supplied reset value. Controls expose no separate issue state: inline selection already prevents ineligible days, and
eligibility of programmatic values, incomplete ranges and range order belong to the form's validators.

`df-date-input` owns its native text input and calendar button, reusing existing input/group/button primitives. Forward
native `id`, `name`, placeholder, autocomplete and accessible-name/description attributes appropriately. Apply the input
ID once, on the native input, and connect form-field labels, hints, errors and focus to it. Its value remains a date,
not the internal input's raw string. `ariaOpenCalendarLabel` comes from scoped configuration unless overridden.

`df-date-range-input` owns a single `DfDateRange`. By default it renders both endpoints in one field with one
calendar button. This button opens for the endpoint being edited, otherwise the first empty endpoint, otherwise
`start`. The accessible names of the two text inputs default to the configured start and end labels.

For separate fields, project `<df-date-input dfRangeStart />` and `<df-date-input dfRangeEnd />` inside the range.
Each child supplies a text field and a calendar button and can have its own label, hint and placeholder. The
application controls their placement. Bind the model, form control, constraints, text adapter and picker once
on the range. Calling `open()` on a child edits its endpoint using the same panel and focus target as
`range.open('start')` or `range.open('end')`.

For independent dates, bind each `df-date-input` separately. Multiple inputs can share a panel via `[picker]`
while retaining individual values and validation. Only range controls coordinate endpoints and preview a range.

| Control member                            | Contract                                                                                            |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `picker`                                  | Optional external panel; omitted means create a default panel/calendar, not text-only mode          |
| `textAdapter`                             | Built-in format name or consumer adapter; applies per endpoint for a range                          |
| `size`                                    | Same `DfDatepickerSize` as the calendar; controls field and generated calendar density              |
| `dayTemplate`                             | Base day context for single input; enriched range context for range input; wins over the calendar's |
| `monthTemplate`, `yearTemplate`           | Forwarded to the generated calendar                                                                 |
| `headerTemplate`, `footerTemplate`        | Optional generated-panel content; no implicit footer buttons or commit policy                       |
| `firstDayOfWeek`, `showWeekNumbers`       | Forwarded to the generated calendar                                                                 |
| `displayMonths`                           | Forwarded to the generated calendar                                                                 |
| `showOutsideDays`                         | Forwarded to the generated calendar                                                                 |
| `placement`                               | Controls popover positioning on the generated panel                                                 |
| `readonly`                                | Keeps native input(s) readonly, disables calendar toggle(s), blocks opening and closes open panels  |
| Single input `open(options?)`             | Default anchor is internal group; trigger/return-focus is calendar button                           |
| Range `startLabel`, `endLabel`            | Accessible names of the combined field’s two text inputs                                            |
| Range `open(endpoint, options?)`          | Opens for the chosen `start`/`end` endpoint                                                         |
| Range `activeEndpoint`                    | Read-only signal of current endpoint or null                                                        |
| Range `focusEndpoint(endpoint, options?)` | Focuses the corresponding native input                                                              |

Text editing goes through Signal Forms `transformedValue`. Typed text updates the value as soon as it parses; empty text
is `null`. Non-empty unparseable text keeps the previous value and reports a `{ kind: 'parse' }` parse error, which the
form field shows once the control is touched. Leaving the control reformats valid text with the adapter. A control is
touched when focus leaves it, not when it moves between its inputs and calendar buttons. A date picked in the calendar
rewrites the text of both range endpoints, discarding unparseable text and its error.

Picking with `start` active replaces the start, preserving an empty end or an end on or after the new start.
Picking with `end` active and no start sets the end only, and the following pick sets the start. An end before the
start begins a new range. Typed endpoints are not reordered; range order belongs to validators.

Without `picker`, the text control configures its generated panel and calendar. With `[picker]`, put a bare
`df-datepicker` inside the panel template. Configure placement, header and footer on the panel. Set calendar layout,
size and month/year templates on the calendar itself. The text control's `size` still applies to the field.

The opening control supplies the value. For each of `minDate`, `maxDate`, `isDateDisabled` and `dayTemplate`, the
control's setting takes precedence when defined. Otherwise the calendar's setting applies. Switching controls
re-evaluates these choices for the new owner.

Custom controls may own any model, such as `{ dates: DfDate[], ranges: DfDateRange[] }`. They implement Signal Forms
directly and compose the same building blocks. No built-in universal selection model, active-range ID or session service
is required by the calendar.

## Panel, templates and lifecycle

```ts
interface DfDatepickerOpenOptions {
  readonly displayDate?: DfDate;
  readonly anchor: HTMLElement;
  readonly trigger?: HTMLElement;     // defaults to anchor
  readonly returnFocus?: HTMLElement; // defaults to trigger
}

// Panel surface
readonly opened: Signal<boolean>;
readonly shown: OutputRef<void>;
readonly hidden: OutputRef<void>;
open(options: DfDatepickerOpenOptions): Promise<void>;
close(): Promise<void>;
```

```ts
// Same context for generated-panel header and footer templates
interface DfDatepickerPanelTemplateContext {
  readonly datepicker: DfDatepickerApi;
  readonly close: () => Promise<void>;
}
```

The context name above documents the proposed shape; it does not create a required runtime wrapper. `datepicker` is the
live calendar instance, so custom content can call `previous()`, `next()`, `zoom(...)` and relative zoom methods, and read
their availability signals. An explicitly declared panel can reference its calendar directly.

The header and footer are independently optional in popovers and modals. Both presentations render the content
provided by the application, which can vary either slot by screen size. `df-datepicker-header` names the panel
unless `ariaLabelledBy` is set. The application supplies any footer actions and owns the draft and commit
policy (see the Apply/Cancel example).

`closeOnSelect` defaults to `true`. After a pick, the panel closes if the selection directive or opening text control
has a single date or a range end. A calendar with neither owner leaves closing to the application. The bound value is
the committed value. Apply/Cancel flows set `closeOnSelect="false"` and close from their footer.

The panel generated by `df-date-range-input` sets `closeOnSelect="false"`. It stays open after a pick and closes with
its calendar button, Escape or an outside click. Its text inputs belong to the anchor, so editing them keeps it open.

Panel inputs include popover placement, `container: 'body' | null`, animation and accessible naming.
Generated and explicit panels automatically use a full-width bottom-sheet modal with a stretched calendar on
`xs` screens and a popover from `sm` (576px). Crossing the breakpoint switches the container while the panel
is open. The panel reuses the positioning and focus management of `DfPopover` and `DfModal`.

Both containers contain focus, as in the [APG date picker dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).
The modal relies on `DfModal`'s native `<dialog>`. `DfPopover` needs two opt-in enhancements, delivered before the panel:

- **Positioning reference distinct from the trigger.** Today `DfPopoverAnchor` is both the trigger and the positioning
  reference. The datepicker opens from the calendar button but is positioned against the whole field (`anchor` vs
  `trigger` in `DfDatepickerOpenOptions`). Outside-click detection must treat both elements as inside.
- **Focus trap.** Today Tab leaves the popover into the page after the trigger. The option keeps Tab/Shift+Tab inside
  the popover window; Escape and outside click still close it.

Both ship as public `DfPopover` inputs: `positionTarget` and `trapFocus` (Tab cycling).

Opening a date input focuses its selected date or today. For a range, an empty endpoint falls back to the other
endpoint before today. An explicit `displayDate` overrides that target for one opening. The target is clamped to
the calendar bounds. Opening or switching owners leaves values unchanged. Escape and a selection that closes
the panel return focus to the trigger. An outside click keeps focus on its target.

`open()`/`close()` resolve after their transitions; `shown`/`hidden` report completed transitions. `opened` reports logical
open state. Do not expose independently writable `[(opened)]` without the required anchor/owner context. Close reasons,
selection results, and modal-specific result/dismissal promises do not become datepicker-panel API.

The proposed lifecycle mounts lazy content on opening and destroys it after closing. Persistent form values, drafts,
display date/view and reopening policy live outside that content in the owning control/application. On each opening,
the owner supplies its value, constraints, template and desired navigation state before focus moves. A shared panel
always serves one active owner; opening for a different input changes owner and anchor without copying the previous
owner's draft. Each opening accepts its own `displayDate`.

Do not retain a template context's calendar reference after its content is destroyed. Responsive overlay changes may
remount it; persist state externally and avoid mounting two active calendars. Cleanup of the departing owner's draft
must be associated with that owner, not a late `hidden` event that could affect its replacement. Escape/programmatic close
and outside-pointer dismissal need appropriate focus handling; clicking outside must not steal focus back.

## Text formats and localization

The chosen name is **`DfDateTextAdapter`**, with the simpler parser/formatter-style contract:

```ts
interface DfDateTextAdapter {
  parse(text: string): DfDate | null;
  format(value: DfDate | null): string;
}
```

| Preset                  | Formats as   | Parses                                                              |
| ----------------------- | ------------ | ------------------------------------------------------------------- |
| `iso`                   | `YYYY-MM-DD` | Default; strict, `2026-5-20` is invalid                             |
| `day-first`             | `DD/MM/YYYY` | `/`, `.` or `-` separators, unpadded day and month: `20.5.2026`     |
| `month-first`           | `MM/DD/YYYY` | `/`, `.` or `-` separators, unpadded day and month: `5-20-2026`     |
| Consumer adapter object | Application  | Application-defined; `format` receives `DfDate \| null`, same model |

All presets ignore surrounding whitespace, require four-digit years and reject impossible dates. Format selection is
explicit, not guessed from ambiguous text. Do not silently use native `Date.parse`. A nullable parse result does not
force the control to collapse empty and invalid text: the owner still has the original text and reports a parse error
for non-empty unparseable input. Controls do not distinguish incomplete from invalid text; a generic nullable adapter
cannot reliably tell them apart.

An `iata` preset is deferred. The earlier usage analysis identified multiple IATA policies, including two-/four-digit
and yearless input. Do not invent a universal century pivot or future/past inference rule. Fix the built-in contract
with examples before implementing it; applications can supply specialized adapters meanwhile.

Calendar names and date labels use the application's locale through the existing i18n approach, with Gregorian
formatting. Scoped `DfDatepickerConfig` supplies translatable UI labels (`ariaLabel`, previous/next, choose month/year,
week number, open calendar) using DF provider/injection conventions and `$localize` defaults. Formatting functions do
not belong in a public `labels` object. There is no `locale` input.

## DOM, layout and styling

Use the maintained [DOM sketch](./dom-layout.md). The structural direction is navigation → grid → real row → cell.
Columns are CSS tracks; row subgrids align headings and dates. Keep the interaction/focus shell library-owned, with
consumer templates inside. The host is the outer grid with one column per month, under one shared navigation row.

- The days body always renders the weekday row plus six week rows. `showOutsideDays=false` leaves outside positions
  empty without collapsing the body. Bounds still govern eligibility.
- All views preserve the same body size at a given density and available width. Navigation must not move the footer.
- With several months, complete month calendars sit side by side in an outer grid; each keeps its own seven day columns.
- Use one DOM structure for three densities and mobile. Width drives layout: each size sets a preferred width and cells
  derive from it; do not size the calendar from a fixed cell, transform-scale text or shrink hit targets below a usable
  minimum.
- The Component Pages Figma file specifies 30/36/48px date elements (the preferred widths), 16/20/24px navigation icons
  and 12/16/24px gaps between separate fields. Applications set these gaps.
- Month and year views both fill the calendar body with three columns and four equal rows.
- Figma's `Last line?` is always on: six weeks keep the height constant. Its "Special event" day marker is consumer content through `dayTemplate`.
- No horizontal cell gaps through range bands; put visual spacing inside cells. Use logical directions/radii and retain
  visible focus with custom templates.
- Put shared styles under `projects/components/styles/datepicker`; use existing DF semantic color, typography, spacing,
  border and focus tokens. Add reviewed geometry variables/tokens where no matching token exists.
- Reuse button/icon styles and popover/modal surfaces. Remove the Bootstrap override cascade, generic state utilities
  and fixed cell sizing. State visuals (selected, today, disabled, range, focus) live on `.df-datepicker-cell`;
  `.df-datepicker-date` is only the default content.
- New structural classes use `.df-datepicker-*`; no dual `ngb-*` compatibility aliases on the new renderer.

## Implementation and migration recommendation

Replace the copied ng-bootstrap implementation in `@design-factory/angular/datepicker` at the start of implementation,
selectively porting algorithms and regression cases into the new component first. This supersedes the earlier plans to
preserve the existing service structure or keep both stacks side by side. Its mutable state, selection ownership,
select-box options and calendar variants are coupled; converting that machinery would retain obsolete responsibilities.

| Area                                                                          | Action                                                                                                 |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Gregorian comparison, arithmetic, month boundaries, weekday/week calculations | Adapt useful algorithms and their edge-case tests; verify the new domain and date-only behavior        |
| Month generation                                                              | Reuse calculation knowledge; build the smaller immutable month model with week-row/outside-day options |
| State widget                                                                  | Shared framework-agnostic `@design-factory/core` widget (tansu signals) with thin framework renderers  |
| Calendar, zoom, templates and styles                                          | New implementation against this contract                                                               |
| Keyboard navigation                                                           | Retain useful conventions/regression scenarios; implement for the new grids and focus policy           |
| Localization                                                                  | Adapt existing application-locale formatting; remove alternative-calendar branches                     |
| Inputs, ranges and forms                                                      | New controls using Signal Forms and existing DF input primitives                                       |
| Panel                                                                         | Compose/enhance DF overlays rather than copying popup infrastructure                                   |

Keep calendar state and Gregorian date arithmetic in the `@design-factory/core` datepicker widget (D16) while keeping
Angular components thin renderers. No cache layer, selection registry or common base class is needed. Use computed
memoization, read active-view models, and avoid rebuilding geometry for selection/hover changes. Preserve upstream
attribution for reused code. Shared overlay improvements may legitimately touch their existing core implementation.

### Naming and cutover

- Use `Df*` names, `df-*` selectors and DF classes for all new surfaces from the beginning.
- No `NgbDatepicker as DfDatepicker` aliases: ownership and behavior have changed.
- Runtime names are `DfDatepicker`, `DfDatepickerPanel`, `DfDateInput`, `DfDateRangeInput`, `DfRangeStart`, `DfRangeEnd`,
  and inline `DfSingleDateSelection`, `DfDateRangeSelection`. The latter avoid the
  `DfDateRange` value-type collision. Selector names are listed above. Template markers are `DfDatepickerDayTemplate`,
  `DfDatepickerRangeDayTemplate`, `DfDatepickerMonthTemplate` and `DfDatepickerYearTemplate`.
- Existing compatibility `DfDatepickerKeyboardService`/`DfDatepickerRangeService` names must not be silently reused for
  unrelated contracts. Most new implementation helpers need not be public exports.
- Removing the copied code removes every `Ngb*` export, the alternative calendars, adapters, the parser/formatter and the
  compat range/keyboard services from the entry point. In the repository, only the next-generation e2e routes and specs
  under `projects/angular/e2e-app/src/app/routes/datepicker` and `projects/components/e2e/src/specs/datepicker`, plus
  the datepicker ESLint exemption, depend on them. Only the deprecated Datepicker pages and demos use the legacy package.
- Leave the separate legacy DF package intact, including its `@legacy` e2e routes and page object.
- Add datepicker migration guidance when the replacement exists. The existing input migration intentionally skips
  datepicker-owned groups; update those cases when deterministic replacements become available. Custom calendars,
  templates, injected services and bespoke models require manual guidance, not global prefix replacement.

### Delivery slices and exit criteria

Each slice includes its tests and documentation.

1. [x] **Reconcile the specification and review fixtures.** Synchronize TypeScript surfaces, diagrams and flat examples
       with this record. Resolve names and the open decisions needed by the first slice. Classify copied tests as retain,
       changed behavior, removed feature or new coverage. Exit: reviewers can trace each supported behavior to an API and test.
2. [x] **Calendar foundation.** Port the retained Gregorian regressions, then remove the copied implementation and its
       unit tests from the entry point. Implement immutable date helpers, signal navigation state, day/month/year and
       multi-month models, and reactive eligibility. Exit: bounds, overflow, leap years, year-page edges, week rows,
       outside days and navigation-without-selection are tested; the entry point builds without `Ngb*` code.
3. [x] **Complete inline calendar.** Implement all three views, several months, navigation commands, shared responsive
       styles, templates, keyboard/focus and single/range bindings. Update the page object and the inline e2e
       routes/specs. Exit: Signal Forms, typed template usage, disabled rules, RTL, visual layout and accessible
       interaction pass. This is the first independently useful milestone.
4. [x] **Panel and overlays.** Implement desktop popover/mobile modal composition, header/footer slots, lazy lifecycle,
       dynamic anchors and return-focus handling through shared overlay APIs. Exit: lifecycle/focus tests cover open, close, dismissal and
       remount; no duplicated positioning engine or focus trap. Owner switching moves to slice 5 with the owning controls.
5. [x] **Single and range inputs.** Implement default panels, optional explicit/shared panels, format adapters,
       native-attribute forwarding, header/footer templates and text editing. Exit: realistic form flows, validation,
       reset, shared flight endpoints, two-month range popups, explicit Apply/Cancel examples and popup e2e scenarios
       pass, including browser focus and mobile behavior.
6. [x] **Developer documentation.** Add the [Developer guide](../../projects/portal/portal-app/pages/components/datepicker/developer.md),
       [API reference](../../projects/portal/portal-app/pages/components/datepicker/api.md) and
       [interactive demos](../../projects/portal/demos/src/datepicker).
7. [ ] **Migration.** Publish migration notes and supported deterministic schematic cases. Verify package builds,
       scoped checks and the separate legacy package.

### Manual review in the portal

Open the Developer tab at `/components/datepicker/developer`. These scenarios complement the automated coverage.

| Section                          | Exercise                                                                                             | Check                                                                                    |
| -------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Date and range inputs            | Clear a composed range and choose the return first. Edit the departure twice.                        | The intended endpoint changes. Check whether a later departure clears an earlier return. |
| Forms and validation             | Reset with an invalid date and a partial range. Submit a reversed stay.                              | Raw text, model and errors agree after reset. The form rejects the reversed stay.        |
| Available dates                  | Turn on **Disable outside days**. Open **Departure** and compare July 1 before and after navigating. | July 1 is disabled in June and available in July.                                        |
| Calendar layout                  | Pick February 3 from December–January with outside days visible.                                     | January–February appears with February 3 selected and focused only in February.          |
| Inline calendars                 | Change the month count and switch views.                                                             | Zoom is available with one month. Navigation preserves the selection.                    |
| Calendar panels                  | Edit a draft and dismiss via Escape, Cancel or outside click. Repeat with Apply.                     | Only Apply commits. Check focus after each dismissal.                                    |
| Responsive behavior              | Resize across 576px with a partial range.                                                            | The range survives and one month appears below the breakpoint.                           |
| Advanced composition             | Switch flights, remove the active flight and reopen another.                                         | The calendar follows the new trigger, constraints and dates.                             |
| Application-controlled selection | Navigate with the keyboard while the pointer remains over a day.                                     | Compare the focus and hover readouts with the rendered cells.                            |

## Test migration and missing coverage

Copied passing tests are input to the plan, not an obligation to preserve removed features. Retain their scenarios where
behavior survives; change expectations deliberately where the contract changes. Port retained scenarios before deleting
the copied tests in slice 2. Do not simply delete failing tests to make the new component green.

| Copied unit specs (`projects/angular/components/src/datepicker`)                                                                                                  | Classification                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `datepicker-tools`, `ngb-calendar`, `ngb-date`                                                                                                                    | Retain Gregorian arithmetic, week numbers and month-model edge cases |
| `datepicker-keyboard-service`, `compat/datepicker-keyboard-nav.service`                                                                                           | Changed: new key map (D22), grids and focus policy                   |
| `datepicker-service`, `datepicker`, `datepicker-month`, `datepicker-day-view`, `datepicker-navigation`                                                            | Changed: rewrite against the new calendar contract                   |
| `datepicker-i18n`                                                                                                                                                 | Changed: Gregorian localized labels only                             |
| `datepicker-input`, `datepicker-input-config`, `datepicker-integration`, `compat/datepicker-range.*`                                                              | Changed: replaced by input/range control and panel tests             |
| `ngb-date-parser-formatter`                                                                                                                                       | Changed: `DfDateTextAdapter` presets                                 |
| `datepicker-config`                                                                                                                                               | Changed: scoped `DfDatepickerConfig` labels                          |
| `datepicker-navigation-select`, `adapters/*`, alternative calendars (`buddhist`, `ethiopian`, `hebrew`, `hijri`, `jalali`), `utils/util` (copied popup utilities) | Removed features                                                     |

The e2e suite in `projects/components/e2e/src/specs/datepicker` uses role-based locators from
`projects/components/page-objects/src/datepicker.po.ts`. Tag the current specs `@legacy` and keep them and
`DfDatepickerLegacyPO` unchanged. Write new specs for the new components rather than branching shared specs on the
`legacy` fixture: reuse the fixed dates, route names, accessible names and scenario ideas, but expect most assertions and
all snapshots to be new. Point `DfDatepickerPO` at `df-datepicker`, and add locators for month/year heading buttons,
month/year cells and several month grids. The table classifies which legacy scenarios the new specs carry over.

| E2E spec                           | Next-generation classification                                                               |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| `datepicker`                       | Retain; rebaseline the selected-date snapshot                                                |
| `datepicker.disabled`              | Retain                                                                                       |
| `datepicker.disabled.interactions` | Retain pointer/keyboard bounds scenarios                                                     |
| `datepicker.interactions`          | Changed: Tab order includes month/year buttons; Shift+PageUp/PageDown replaces Alt for years |
| `datepicker.popup`                 | Changed: `df-date-input` with a generated panel; rebaseline                                  |
| `datepicker.popup.interactions`    | Changed: open/close/focus return through the panel                                           |
| `datepicker.positioning`           | Changed: panel placement/flip/body container through `DfPopover`                             |
| `datepicker.range` (`@legacy`)     | Keep legacy run; port to `df-date-range-input` with ISO text and a two-month popup           |
| `datepicker.variants`              | Rewritten: sizes, week numbers, `showOutsideDays`, several months, zoom views                |
| `datepicker.input` (`@legacy`)     | Legacy only; new `df-date-input` field states and accessibility snapshots are new coverage   |

New e2e coverage: zoom transitions and year paging, bounds in every view, constant body height, RTL, `firstDayOfWeek`,
keyboard across several months, range hover preview, Signal Forms and the mobile modal.

| Area                 | Required coverage                                                                                                                                                                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date arithmetic      | Leap years including century exceptions, month/year overflow, year boundaries, first weekday, ISO weeks, equality by fields and time-zone independence                                                                  |
| Reactive constraints | Dynamic min/max, predicate replacement re-evaluating cells, occurrence context, period eligibility, selected values becoming unavailable without silent value replacement                                               |
| Navigation           | All zoom transitions, direct/relative commands, bounds, disabled commands, traversable unavailable pages and no selection emission                                                                                      |
| Selection            | Controlled array input, repeated day activation, single/range policies, partial/invalid ranges, preview and value separation                                                                                            |
| Focus and keyboard   | Roving focus, every view, boundary keys, disabled cells, view replacement, RTL and no hover synthesis                                                                                                                   |
| Templates            | Base and enriched contexts, actual runtime flags, custom presentation retaining semantics, strict Angular template checking                                                                                             |
| Signal Forms         | Value writes both ways, touch/disabled/required/invalid integration, reset, clear, programmatic changes during editing and form-field association                                                                       |
| Parsing              | Valid/empty/invalid text, ambiguous slash formats, leap days, preset-specific rules, custom adapters and incomplete editing policy                                                                                      |
| Panel                | Header/footer slots and templates with calendar access, transition timing, close on selection and its opt-out, owner/endpoint switching, external state restoration, focus return, outside click and responsive remount |
| Input composition    | Generated vs supplied panel, internal button, native ID/name/ARIA, label focus, combined and composed ranges and template precedence                                                                                    |
| Visual/accessibility | Every density/view, narrow widths, week rows/outside days, constant body, several months, week numbers, range row boundaries, long translations, focus visibility and ARIA snapshots                                    |

Use unit tests for calculations and state contracts, Angular tests for bindings/forms/templates, and browser tests for
real focus, overlay interaction, accessibility and visual layout. Follow repository zoneless testing conventions and
avoid private-implementation assertions where public behavior suffices. Do not rely on screenshots alone for semantics
or duplicate visual assertions without a reason.

Relevant implementation checks are scoped Angular tests, shared-style lint, formatting/lint, package builds, browser
component tests and migration tests when schematics change. Run core tests (`npm run test:core`) for the datepicker
widget in `@design-factory/core`. Follow the repository snapshot workflow rather than regenerating CI baselines
directly on macOS.

## Open decisions

These should be resolved with concrete examples during the relevant slice, without reopening the agreed component boundaries:

1. **Focus policy:** opening and closing follow the APG dialog (see [Panel](#panel-templates-and-lifecycle)). The exact
   target when zooming or changing bounds, and whether an additional specific-date focus API is needed, remain open.
   Keep explicit focus requests distinct from ordinary navigation model writes.
2. **Selection details:** reversed endpoints, restarting completed ranges, disabled interior dates, range preview and
   ARIA/selected-date mapping. Complex business policies remain external.
3. **Typed template attachment:** marker directives and precedence are settled (see
   [contexts](#value-and-template-contracts)): the owning control's `dayTemplate` wins over the calendar's.
4. **Panel composition:** the breakpoint (`sm`), modal appearance and the `DfPopover` APIs are settled (see
   [Panel](#panel-templates-and-lifecycle)). Owners can override the initial focus using `displayDate`.
5. **Text editing:** presets and parse errors are settled (see [Text formats](#text-formats-and-localization)). The
   deferred IATA conventions remain open.
6. **Default-control ergonomics:** the combined range field's endpoint separator and any future explicit text-only mode.
   Omitting `picker` now means a generated panel.
7. **Design reconciliation:** six weeks are always shown (Figma's `Last line?` on). Week-number track sizing,
   minimum usable width, exact range endpoint geometry and mapping the Figma sizing collection to repository tokens.

## References

- [Component Pages Figma design](https://www.figma.com/design/VLi7W3AyXNz0hZin8T7Pfy/Component-Pages?node-id=8104-34012)
  — current design (Datepicker page). Inspect through the internal browser, not Figma MCP.
- [Earlier Figma branch](https://www.figma.com/design/5rTtoMohtSaVkPGkLdswkj/branch/2ufGhD9nHsRV17nz9llUS6/-WIP--v22.1?node-id=64150-67707&m=dev)
  — source of the 10 November composition measurements in the DOM sketch.
- Prior chats: **Analyze datepicker usage** and **Analyze Date Picker Modernization**. Their findings inform format presets
  and reuse of the existing DF positioning infrastructure; this document does not claim the proposed features are implemented.
- [Component development rules](../COMPONENTS.md).
- Copied ng-bootstrap sources (removed in slice 2; see git history): `datepicker-service.ts`, `datepicker-tools.ts`,
  `ngb-calendar.ts` and the former `index.ts` in `projects/angular/components/src/datepicker`.
