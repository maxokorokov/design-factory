# Datepicker API relationships

> Companion diagrams. The [decision record](./README.md) takes precedence over any conflicting detail here.

Maintained companion to [angular.ts](./angular.ts), [types.ts](./types.ts) and [config.ts](./config.ts). These diagrams
describe the proposal, not shipped components. Update the affected diagrams whenever those contracts or ownership
decisions change.

The maps are split to keep each readable. `Api` interfaces document proposed Angular components/directives; they are not
additional runtime objects. Angular signal and template types wrap properties, not another layer of DF services.

## 1. Ownership and interaction

Arrows describe data flow or composition, not inheritance. “Wrapper” below means an existing inline selection directive,
date input or range group, not a new type. Custom controls can connect the same calendar inputs/outputs themselves.

```mermaid
flowchart TB
  form["Application / Signal Forms"]
  wrapper["Selection wrapper: owns value and selection rules"]
  calendar["DfDatepickerApi: calendar, navigation and focus"]
  panel["DfDatepickerPanelApi: popup lifecycle"]
  popover["Existing DfPopover / DfModal"]
  template["Default or consumer day template"]

  form <-->|"typed value"| wrapper
  wrapper -->|"selectedDates, constraints, dayTemplate"| calendar
  calendar -->|"dateSelect, dateHover, dateFocus"| wrapper
  wrapper <-->|"displayDate and view when bound"| calendar
  wrapper -->|"open with anchor / close"| panel
  panel -->|"shown / hidden"| wrapper
  panel -->|"composes"| popover
  panel -.->|"hosts calendar in lazy content"| calendar
  calendar -->|"base day context"| template
  wrapper -->|"range wrapper adds range flags"| template
```

Inline controls use the calendar without the panel. Floating controls keep their values outside the lazy content.
The calendar never commits a form value; the panel never applies or cancels a selection. `df-date-input` and
`df-date-range-input` generate a panel and calendar when no `picker` is supplied. The built-in shared-panel connection is
planned behavior whose internal implementation is still to be designed.

### Zoom navigation — in initial scope

`DfDatepickerView` is navigation state, not a selection unit. `displayDate` identifies the displayed period; `view`
identifies which grid renders it. Both are two-way models. All three template outlets have defaults and customize
content inside library-owned interactive cells.

```mermaid
flowchart TB
  calendar["DfDatepickerApi"]
  view["DfDatepickerView: days / months / years"]
  date["DfDate: displayDate navigation anchor"]
  days["Days grid: dayTemplate"]
  months["Months grid: monthTemplate"]
  years["Years grid: yearTemplate"]
  dayContext["DfDatepickerDayContext"]
  monthContext["DfDatepickerMonthContext"]
  yearContext["DfDatepickerYearContext"]
  selection["dateSelect: DfDate intent to wrapper"]

  calendar <-->|"view model"| view
  calendar <-->|"displayDate model"| date
  calendar -->|"active view"| days
  calendar -->|"active view"| months
  calendar -->|"active view"| years
  days -->|"month heading"| months
  days -->|"year heading"| years
  months -->|"year heading"| years
  years -->|"choose year: navigation only"| months
  months -->|"choose month: navigation only"| days
  days -->|"choose eligible day"| selection
  days -->|"template context"| dayContext
  months -->|"template context"| monthContext
  years -->|"template context"| yearContext
```

Month/year cells are navigation targets and do not emit date selection, hover or focus events. Existing day hover/focus
indications clear when leaving days view. All views reserve the same body height. Month/year selection controls,
normalized first-of-month/year form values and month/year range bands remain deferred.

With `displayMonths > 1`, the calendar renders that many day grids side by side under one previous/next navigation. Their
headings are plain labels, so the month/year views are not reachable from the built-in UI and `zoom(...)` is a no-op.

## 2. Form control contracts

Hollow triangle arrows mean **extends** in the TypeScript draft. Other arrows mean a property references a type.
`DfDateControlApi<T>` and `DfDateTextControlInputs` are documentation factoring: each runtime control implements Angular's
`FormValueControl<T>` directly, and no shared runtime base class or exported interface is required.

```mermaid
classDiagram
  direction TB
  class FormValueControl~T~ {
    <<Angular>>
  }
  class DfDateControlApi~T~ {
    <<documentation factoring>>
    value : ModelSignal of T
    disabled / touch
    focus()
    reset()
    clear()
  }
  class DfSingleDateSelectionApi {
    value : DfDate or null
    selector : df-datepicker with dfSingleDate
  }
  class DfDateRangeSelectionApi {
    value : DfDateRange
    selector : df-datepicker with dfDateRange
  }
  class DfDateTextControlInputs {
    <<documentation factoring>>
    picker / textAdapter / size
    minDate / maxDate / isDateDisabled
    calendar inputs forwarded to generated calendar
    headerTemplate / footerTemplate
    placement
  }
  class DfDateInputApi {
    value : DfDate or null
    selector : df-date-input
    internal text input and calendar button
    id / name / placeholder / autocomplete
    ariaOpenCalendarLabel
    dayTemplate : base context
    open()
  }
  class DfDateRangeInputApi {
    value : DfDateRange
    selector : df-date-range-input
    dayTemplate : range context
    combined field or projected date inputs
    activeEndpoint
    open()
    focusEndpoint()
  }
  class DfDatepickerPanelApi
  class DfFormFieldControlReference {
    <<existing DF interface>>
    formFieldControl
  }
  class DfDateRangeEndpoint

  FormValueControl <|-- DfDateControlApi
  DfDateControlApi <|-- DfSingleDateSelectionApi
  DfDateControlApi <|-- DfDateRangeSelectionApi
  DfDateControlApi <|-- DfDateInputApi
  DfFormFieldControlReference <|-- DfDateInputApi
  DfDateTextControlInputs <|-- DfDateInputApi
  DfDateControlApi <|-- DfDateRangeInputApi
  DfDateTextControlInputs <|-- DfDateRangeInputApi
  DfDateTextControlInputs --> DfDatepickerPanelApi : optional picker, generated when omitted
  DfDateRangeInputApi --> DfDateInputApi : optional dfRangeStart and dfRangeEnd children
  DfDateRangeInputApi --> DfDateRangeEndpoint : activeEndpoint
```

The inline directives attach to `DfDatepickerApi`; they do not inherit its interface.

### Integrated single-date input

The date-input component owns the public date value. The native text input and button are implementation parts, not
additional application form controls. Projected `df-date-input` endpoints edit one value owned by `df-date-range-input`.

```mermaid
flowchart TB
  form["Signal Forms: DfDate or null"]
  dateInput["DfDateInputApi: df-date-input"]
  group["Existing input-group layout"]
  nativeInput["Internal native text input: text and native attributes"]
  button["Internal calendar icon button"]
  field["DfFormFieldControlReference: label, hints, errors and focus integration"]
  panel["DfDatepickerPanelApi: supplied picker or generated panel"]

  form <-->|"value"| dateInput
  dateInput -->|"composes"| group
  group -->|"contains"| nativeInput
  group -->|"contains"| button
  dateInput -->|"implements"| field
  field -.->|"native association and state"| nativeInput
  button -->|"opens through owning date input"| panel
  group -.->|"default positioning anchor"| panel
```

No separate public calendar-button addon is added. The outer component forwards input attributes and focus; its internal
button uses `ariaOpenCalendarLabel` from configuration or its instance override. The generic group's focus handling and
input-host integration must be adapted deliberately; the diagram describes planned composition, not existing support.

## 3. Date values, constraints and template contexts

Each relationship is a field/type dependency except the explicit context inheritance. `DfDate` and `DfYearMonth` are
separate structural interfaces; neither extends the other in the draft. Range membership is computed by the range wrapper.

```mermaid
classDiagram
  direction TB
  class DfDate {
    year : number
    month : number
    day : number
  }
  class DfYearMonth {
    year : number
    month : number
  }
  class DfDateRange {
    start : DfDate or null
    end : DfDate or null
  }
  class DfDateRangeEndpoint {
    <<union>>
    start / end
  }
  class DfDateConstraints {
    <<standalone value contract>>
    minDate / maxDate
    isDateDisabled(date, current)
  }
  class DfDatepickerDayContext {
    implicit date / date
    month / outsideMonth
    disabled / focused / today / selected
  }
  class DfDatepickerRangeDayContext {
    <<proposed extension>>
    rangeStart / rangeEnd
    inRange / inPreview
  }
  class DfDatepickerMonthContext {
    implicit month / month
    label / currentMonth
    disabled / focused
  }
  class DfDatepickerYearContext {
    implicit year / year
    label / currentYear
    disabled / focused
  }

  DfDateRange --> DfDate : start and end
  DfDateConstraints --> DfDate : bounds and callback date
  DfDateConstraints --> DfYearMonth : optional callback context
  DfDatepickerDayContext --> DfDate : implicit date and date
  DfDatepickerDayContext --> DfYearMonth : rendered month
  DfDatepickerDayContext <|-- DfDatepickerRangeDayContext
  DfDatepickerMonthContext --> DfYearMonth : implicit month and month
```

`DfDateConstraints` currently has no consumer in the proposal interfaces. Calendar and control inputs declare the same
constraint fields explicitly; they do not extend this interface. Keeping that standalone value contract is still open.

`DfDatepickerApi.dayTemplate` and `DfDateInputApi.dayTemplate` use `TemplateRef<DfDatepickerDayContext>`.
`DfDateRangeInputApi.dayTemplate` uses `TemplateRef<DfDatepickerRangeDayContext>`. A wrapper adapter supplies the enriched
runtime context; a typed template marker supplies Angular template checking. The marker name and inline attachment
syntax are not settled and are not declared interfaces yet.

`DfDatepickerApi.monthTemplate` uses `TemplateRef<DfDatepickerMonthContext>`: `$implicit` and `month` are `DfYearMonth`,
with `label`, `currentMonth`, `disabled` and `focused`. `yearTemplate` uses `TemplateRef<DfDatepickerYearContext>`:
`$implicit` and `year` are numbers, with `label`, `currentYear`, `disabled` and `focused`. These contexts do not extend the
day context and have no selected/range state. Text controls forward both templates to their generated calendar.

## 4. Panel, presentation and configuration

Arrows describe type references or planned composition. Header and footer are optional content. The footer has no
separate API interface. Generated panels receive them through `headerTemplate`/`footerTemplate`, whose context exposes the
live calendar and `close`. Generated and explicit panels use `DfModal` on `xs` and `DfPopover` from `sm` (576px).

```mermaid
flowchart TB
  calendar["DfDatepickerApi"]
  panel["DfDatepickerPanelApi"]
  options["DfDatepickerOpenOptions: anchor, trigger, returnFocus, displayDate"]
  header["DfDatepickerHeaderApi: id"]
  footer["df-datepicker-footer: content slot, no interface"]
  templateContext["DfDatepickerPanelTemplateContext: datepicker, close"]
  generated["DfDateTextControlInputs: headerTemplate / footerTemplate"]
  placement["DfPopoverPlacementArray: existing imported type"]
  size["DfDatepickerSize: sm / md / lg"]
  weekday["DfDatepickerWeekday: 1 through 7"]
  config["DfDatepickerConfig: calendar, navigation, week and open-calendar labels"]
  dateInput["DfDateInputApi: integrated calendar button"]
  provide["provideDfDatepickerConfig"]
  inject["injectDfDatepickerConfig"]

  panel -->|"open argument"| options
  panel -->|"placement input"| placement
  panel -.->|"optional projected heading"| header
  panel -.->|"optional projected content"| footer
  generated -->|"template context"| templateContext
  templateContext -->|"live calendar"| calendar
  calendar -->|"size input"| size
  calendar -->|"firstDayOfWeek input"| weekday
  provide -->|"scoped overrides"| config
  inject -->|"reads scoped configuration"| config
  config -.->|"planned label defaults"| calendar
  config -.->|"ariaOpenCalendarLabel default"| dateInput
```

The text controls also use `DfDatepickerSize` through `size`. Application localization supplies date, weekday and month
names. The panel exposes `opened`, `shown`, `hidden`, `open(options)` and `close()`.
There is no calendar `locale` input, close-reason type or selection-result output.

## 5. Text adapter

`textAdapter` accepts a built-in `DfDateTextFormat` preset (default `iso`) or a consumer `DfDateTextAdapter`. The two
controls are shown separately because they own different form value types; each range endpoint parses one date.

```mermaid
flowchart TB
  single["DfDateInputApi"]
  range["DfDateRangeInputApi"]
  endpoint["df-date-input with dfRangeStart or dfRangeEnd"]
  format["DfDateTextFormat: iso / day-first / month-first"]
  adapter["DfDateTextAdapter: parse and format"]
  date["DfDate"]

  single -->|"textAdapter"| format
  single -->|"textAdapter"| adapter
  range -->|"textAdapter"| format
  range -->|"textAdapter"| adapter
  range -->|"two endpoint parts"| endpoint
  format -.->|"resolves to built-in"| adapter
  adapter -->|"parse returns date or null"| date
  adapter -->|"format accepts date or null"| date
```

The control keeps the raw text; how a `null` parse of non-empty text is reported to forms is designed with the input.

## Maintenance

- Keep every exported DF interface/type and configuration helper represented in the appropriate map.
- Distinguish TypeScript inheritance, property references and planned runtime composition.
- Update review-status annotations when a decision changes; do not present a recommendation as an applied change.
- Update this file and the [consumer examples](./examples/README.md) with changes to the three API drafts; link new diagrams
  here rather than creating parallel copies.
