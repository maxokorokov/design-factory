---
order: 2
---

# Basic usage

Use a date input for a departure or an appointment. Use a range input when two dates belong to one value, such as a
hotel stay. Both controls support typing and generate their own calendar and panel.

<df-demo-datepicker-basic />

Import `DfDateInput` and `DfDateRangeInput` from `@design-factory/angular/datepicker`. Use `DfFormField` and
`DfLabel` from `@design-factory/angular/form-field` to associate each control with a visible label.

```angular-html
<df-form-field>
  <df-label>Departure</df-label>
  <df-date-input [(value)]="departure" placeholder="YYYY-MM-DD" ariaOpenCalendarLabel="Open departure calendar" />
</df-form-field>

<df-form-field>
  <df-label>Stay</df-label>
  <df-date-range-input
    [(value)]="stay"
    startLabel="Check-in"
    endLabel="Check-out"
    ariaOpenCalendarLabel="Open stay calendar"
  />
</df-form-field>
```

## Choosing a control

|                                                                      | Single date                  | Date range                   |
| -------------------------------------------------------------------- | ---------------------------- | ---------------------------- |
| Text input with calendar                                             | `df-date-input`              | `df-date-range-input`        |
| [Inline calendar](/components/datepicker/developer#inline-calendars) | `df-datepicker dfSingleDate` | `df-datepicker dfDateRange`  |
| Value                                                                | `DfDate \| null`             | `DfDateRange`                |
| Empty value                                                          | `null`                       | `{ start: null, end: null }` |
| Template reference for the input                                     | `#input="dfDateInput"`       | `#input="dfDateRangeInput"`  |
| Template reference for inline selection                              | `#selection="dfSingleDate"`  | `#selection="dfDateRange"`   |

All four controls support two-way binding and forms. For custom selection rules, use a
[bare calendar](/components/datepicker/developer#advanced-composition). For a custom trigger or shared
calendar, use a [panel](/components/datepicker/developer#calendar-panels).

## Date values

A `DfDate` represents a Gregorian calendar day. Months and days start at 1. Years run from 1 to 9999.
Dates have no time or time zone. Compare the three fields when checking whether two values denote the same day.

```angular-ts
import { signal } from '@angular/core';
import type { DfDate, DfDateRange } from '@design-factory/angular/datepicker';

// Inside the component
readonly departure = signal<DfDate | null>(null);
readonly stay = signal<DfDateRange>({
  start: { year: 2027, month: 5, day: 12 },
  end: { year: 2027, month: 5, day: 18 }
});
```

A range includes both endpoints. Either endpoint can be empty, so a partially entered range is a valid model shape.
To update a date, write a new value to the bound signal. Use `clear()` to write the empty value. Use `reset()` to
discard an unfinished edit or preview while keeping the current value.

<df-demo-datepicker-selection-wrapped layout="compact" />

**Try it.** Replace the date with invalid text. Compare **Reset text** with **Clear**, then select today.

# Date and range inputs

## Combined range input

Use `df-date-range-input` for one range with a single calendar button. The button opens the calendar for the
endpoint being edited. Otherwise, it chooses the first empty endpoint or the start of a complete range.
`startLabel` and `endLabel` name the two text inputs for assistive technology.

<df-demo-datepicker-range-input-wrapped layout="compact" />

**Try it.** Edit the departure of a complete trip. A new departure on or before the return keeps the return.
A later departure starts a new range.

## Composing a range with two date inputs

For two fields with their own labels and calendar buttons, import `DfRangeStart` and `DfRangeEnd` and mark
one `df-date-input` with each directive. Place them inside `df-date-range-input`. You control the layout.

```angular-html
<df-date-range-input [(value)]="trip" aria-label="Trip dates" class="row g-4">
  <df-form-field class="col-12 col-sm-6">
    <df-label>Departure</df-label>
    <df-date-input dfRangeStart />
  </df-form-field>
  <df-form-field class="col-12 col-sm-6">
    <df-label>Return</df-label>
    <df-date-input dfRangeEnd />
  </df-form-field>
</df-date-range-input>
```

Bind the value or form control once on the parent. It owns the `DfDateRange`, text adapter, constraints and
calendar. Each child edits one endpoint and supplies its own label, hints, placeholder and calendar button.
For independently validated dates, use [separate date inputs](/components/datepicker/developer#advanced-composition).

<df-demo-datepicker-composed-range-wrapped layout="compact" />

**Try it.** Compare the months shown by each calendar button. Clear the range and choose a return first.
Then pick a departure and check that both dates belong to one range.

## Opening on a specific date

Use `open()` on a date input or `open('start')` and `open('end')` on a range. Calling `open()` on the
`dfRangeEnd` child has the same effect as calling `open('end')` on the parent. Each button anchors the
calendar to its own field. Use `focusEndpoint('end')` to focus the text input without opening the panel.

By default, the calendar focuses the date being edited, then the other endpoint if that date is empty,
then today. Pass `displayDate` to override the focus for one opening. The calendar respects `minDate` and
`maxDate` and leaves the selection unchanged.

```angular-ts
const august = { year: 2027, month: 8, day: 1 };
returnDate.open({ displayDate: august });
// Equivalently, from the parent range
trip.open('end', { displayDate: august });
```

**Try it.** Select **Open return in August** above. Press Escape and reopen using the return field's
calendar button. Compare the focused and selected dates.

`activeEndpoint()` reports which endpoint is being edited. The generated range panel stays open after a pick.
Close it with its button, Escape or an outside click. A single-date panel closes after a pick.

## Parsing and formatting

Use `textAdapter` to choose a format. The same adapter handles both endpoints of a range.

| Adapter         | Display    | Accepted input              |
| --------------- | ---------- | --------------------------- |
| `iso` (default) | 2027-05-12 | Strict YYYY-MM-DD           |
| `day-first`     | 12/05/2027 | Day, month, four-digit year |
| `month-first`   | 05/12/2027 | Month, day, four-digit year |

The last two formats also accept unpadded days and months and matching dot or dash separators.
Valid text is formatted on blur. To support another format, pass a `DfDateTextAdapter` with `parse` and `format`
methods. Return `null` for invalid text and format an empty value as an empty string.

<df-demo-datepicker-formats-wrapped layout="compact" />

**Try it.** Type `3/5/2027` into each slash format and compare the other fields. All four share one date.

## Sizes and states

Set `size` on the form field or control. It also sizes the generated calendar. A read-only input stays focusable.
Both `readonly` and `disabled` prevent opening the calendar. Use a form validator to enforce a required value.

<df-demo-datepicker-states-wrapped layout="compact" />

# Forms and validation

Use one binding style per instance. The example uses Signal Forms. Reactive Forms and template-driven forms
use the same date and range value types through Angular forms interop.

```angular-html
<df-date-input [formField]="booking.departure" aria-label="Departure" />
<df-date-input [formControl]="departureControl" aria-label="Departure" />
<df-date-input [(ngModel)]="departure" name="departure" aria-label="Departure" />
```

A text input reports a `parse` error for an invalid date. The last valid value of that endpoint is retained.
An empty input clears its date. The form decides whether a partial range, a same-day stay or a reversed range is
acceptable. Here the hotel requires at least one night.

<df-demo-datepicker-validation-wrapped layout="compact" />

**Try it.** Submit empty fields, enter `2027-02-29`, then type a check-out before check-in. Correct the dates,
submit again and reset the form. Typing dates in reverse order preserves the entered order for validation.

## Available dates

`minDate` and `maxDate` are inclusive. Use `isDateDisabled(date, current)` to exclude additional dates.
The optional `current` is the month of the grid containing the cell. For an outside day, it differs from the date's own month.
To change availability, pass a new function, for example from a `computed` signal that reads your filters.

<df-demo-datepicker-constraints-wrapped layout="compact" />

**Try it.** Turn on **Disable outside days** and open **Departure**. July 1 is disabled at the end of June.
Navigate forward one month and select July 1 in its own grid. Try **End on May 15** with a later return already
selected, or type a weekend date with **Weekdays only** enabled.

<df-md-alert type="warning" title="Validate typed and programmatic dates">

Calendar constraints prevent picking unavailable days. Changing them preserves existing values.
Apply the same business rules in your form validators if they must also reject typed or programmatically supplied dates.

</df-md-alert>

# Inline calendars

Import `DfDatepicker` with `DfSingleDateSelection` or `DfDateRangeSelection`. Bind the value to the selection
directive and the constraints to the calendar on the same element. Give each calendar an accessible name.

```angular-html
<df-datepicker dfSingleDate [(value)]="departure" aria-label="Departure" />
<df-datepicker dfDateRange [(value)]="stay" aria-label="Stay" />
```

<df-demo-datepicker-inline-wrapped layout="compact" />

The first pick starts a range. Hover or move focus to a later date to preview it. Pick an end to commit the range.
Selecting an earlier day, or picking again after completing a range, starts a new range.

## Calendar layout

Set `displayMonths` from 1 to 3. Multiple months appear side by side and disable zoom. Range calendars show a single
month below 576px. `firstDayOfWeek` uses ISO numbering from Monday (1) to Sunday (7). Week numbers follow ISO weeks.

`showOutsideDays` shows dates before the first month and after the last month. Dates appear only once.
Set it to `false` to leave both edges blank. Each month keeps its six week rows.

<df-demo-datepicker-calendar-options-wrapped layout="compact" />

**Try it.** With December and January visible, pick February 3 at the end of January. The calendar shifts to
January and February, with February 3 selected and focused. Picking an outside day at the start moves back one month.

## Navigation and zoom

`displayDate` anchors the visible period. Set it for a specific starting month, or leave it unset to start from
the selection or today within the bounds. Bind `view` to switch between `days`, `months` and `years`.
Month and year views use the same four rows of three cells. In the year view, the Previous and Next buttons
and the Page Up and Page Down keys move by 12 years. Navigation preserves the selected value.

<df-demo-datepicker-navigation-wrapped layout="compact" />

**Try it.** Show December, zoom out to the year grid and choose another year and month. Watch when the selected date changes.

# Custom calendar content

Use an `ng-template` to change the content of a cell. The calendar handles focus, selection, keyboard events and
accessible date labels. Keep buttons and other focusable controls outside the cell. If a price or status matters to
the decision, also make it available outside the grid.

## Day, month and year templates

Use `dfDatepickerDay`, `dfDatepickerMonth` and `dfDatepickerYear` to type the template variables.
Pass the templates to `dayTemplate`, `monthTemplate` and `yearTemplate`. The implicit values are a date, a year and
month pair, and a year number respectively.

<df-demo-datepicker-templates-wrapped layout="compact" />

**Try it.** The colors show fare bands. Hover over a day to see its fare and how it compares with the
lowest fare that month. Use the arrow keys to preview fares below the calendar. Open the month or year
heading to explore starting prices or flight availability. All fares are examples.

## Range templates

Use `dfDatepickerRangeDay` for range selection. Its context includes all day fields plus `rangeStart`,
`rangeEnd`, `inRange` and `inPreview`. These flags also work across month boundaries.

<df-demo-datepicker-range-template-wrapped layout="compact" />

**Try it.** Hover over a later date or move focus with the arrow keys to preview the number of nights and
the estimated cost. Choose a check-out date in the next month to confirm the total. The example uses a
flat rate of €120 per night.

# Calendar panels

For most fields, the built-in panel is enough. Supply `[picker]` when you need an explicit panel. Place a single
`ng-template` directly inside `df-datepicker-panel`. Its content is created when the panel opens and destroyed
after closing. Keep values that must survive closing in the parent component.

| Setting                                                              | Generated panel                         | External panel connected with `[picker]`                                              |
| -------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------- |
| Value and active endpoint                                            | Text control                            | Text control that opens the panel                                                     |
| Bounds, disabled dates and day template                              | Text control                            | Each setting on the control overrides the corresponding calendar setting when defined |
| Size                                                                 | Field and calendar share the field size | Set the field size and calendar size separately                                       |
| Week settings, visible months, outside days and month/year templates | Text control                            | Calendar                                                                              |
| Placement                                                            | Text control                            | Panel                                                                                 |
| Header and footer                                                    | `headerTemplate` and `footerTemplate`   | `df-datepicker-header` and `df-datepicker-footer`                                     |
| Close after picking                                                  | Single date closes, range stays open    | `closeOnSelect` defaults to true                                                      |

## Opening and positioning

A standalone panel can also open from a button without a text field. Give the calendar a selection directive
and bind its value. Pass an `anchor` to `open()` for positioning. The optional `trigger` receives the expanded
state and the optional `returnFocus` sets the focus target on close. They default to the anchor and trigger,
respectively. Choose `container="body"` when an ancestor clips the popover.

<df-demo-datepicker-panel-wrapped layout="compact" />

**Try it.** Turn off **Close on selection**, pick a date and press Escape. Watch `opened()` and the
`shown` and `hidden` events. The events fire after transitions complete. Compare where focus lands after Escape
and after clicking another control.

## Header and footer

The header and footer are optional and independent. Both popovers and modals display the content you provide.
To vary the layout by screen size, conditionally supply each template or use `@if` around the corresponding
element in an explicit panel.

Generated panels pass `datepicker` and `close` to both templates. Use `let-datepicker="datepicker"` to access the calendar's
navigation methods and `let-close="close"` to close the panel.

<df-demo-datepicker-panel-content-wrapped layout="compact" />

## Apply and Cancel

Setting `closeOnSelect="false"` keeps the panel open. The bound value still changes on selection.
For an explicit confirmation step, copy the committed date into a draft when opening, bind the calendar to the
draft and copy it back only on Apply.

<df-demo-datepicker-apply-cancel-wrapped layout="compact" />

**Try it.** Pick a different date and cancel. Reopen, clear the draft and press Escape. Compare the committed
value with what happens when you choose Apply.

# Responsive behavior

On `xs` screens (below 576px), the panel opens as a bottom-sheet modal. From `sm` (576px) up, it opens
as a popover. Both generated and external panels switch automatically when the viewport changes.
Range calendars show one month on `xs`, including inline calendars.

<df-demo-datepicker-responsive-wrapped
layout="compact"
url="/demos/datepicker-responsive"
height="640"
viewportwidth="390"
/>

**Try it.** Open the calendar in the mobile preview. Then open the [standalone example](/demos/datepicker-responsive)
and resize the window across 576px with the calendar open. The selected start date stays the same as the
calendar switches between one and two months.

# Advanced composition

## Sharing a calendar between independent dates

Use one `df-date-input` per date when each field has its own value, constraints or validation. To reuse
a calendar, point each input at the same panel with `[picker]`. The panel edits one date at a time.
The application decides how the dates relate to each other.

<df-demo-datepicker-shared-dates-wrapped layout="compact" />

**Try it.** Open each calendar button in turn. The panel follows the field and focuses its value.
Change the stopover and check the earliest available return. The other values stay unchanged.

## Sharing a calendar between ranges

For several trips, bind a separate `DfDateRange` to each `df-date-range-input` and pass the same `[picker]`
to each range. The two date inputs within each trip share range highlighting and preview.
Put a bare `df-datepicker` in the panel for both examples. The opening control supplies the selection mode.

<df-demo-datepicker-shared-panel-wrapped layout="compact" />

**Try it.** Change the first return, open the second departure and check its lower bound. Add a flight, open its
return calendar, then remove that flight and reopen the first one.

## Application-controlled selection

A bare `df-datepicker` emits `dateSelect` when a user activates an eligible day. Pass the dates to highlight through
`selectedDates`. This lets an application select independent travel days or apply its own selection rules.
Use `dateHover` and `dateFocus` for previews. Focus can move onto an unavailable date without selecting it.

<df-demo-datepicker-controlled-calendar-wrapped layout="compact" />

**Try it.** Select several dates, navigate to another month and return. Use Space to toggle an existing selection.

# Keyboard interaction

Use Tab and Shift+Tab between controls. Within a calendar grid, the focused cell is the tab stop.
A panel moves focus to the calendar on opening. Escape dismisses it and normally returns focus to the trigger.

| Key                             | Days                            | Months and years                       |
| ------------------------------- | ------------------------------- | -------------------------------------- |
| Left / Right                    | Previous or next day            | Previous or next cell                  |
| Up / Down                       | Previous or next week           | Previous or next row                   |
| Home / End                      | First or last day of the week   | First or last cell of the row          |
| Shift+Home / Shift+End          | Minimum or maximum date, if set | Period containing the bound, if set    |
| Page Up / Page Down             | Previous or next month          | Previous or next year or page of years |
| Shift+Page Up / Shift+Page Down | Previous or next year           | Same as Page Up / Page Down            |
| Enter / Space                   | Pick an eligible date           | Open the selected month or year        |

Horizontal arrows reverse in right-to-left layouts. In a range, moving focus previews the end without committing it.

# Localized labels

The application locale controls calendar labels such as month and weekday names. Choose the typed format separately
with `textAdapter`. Use `provideDfDatepickerConfig` at application or component scope for shared labels.

```angular-ts
import { provideDfDatepickerConfig } from '@design-factory/angular/datepicker';

// Component or application providers
providers: [
  provideDfDatepickerConfig({
    startLabel: 'Check-in',
    endLabel: 'Check-out',
    ariaOpenCalendarLabel: 'Choose stay dates',
    ariaPreviousLabel: 'Previous period',
    ariaNextLabel: 'Next period'
  })
];
```

An explicit label on a control overrides its configured default. To change local overrides at runtime,
call `injectDfDatepickerConfig()` in a field initializer where the configuration is provided, then update the
returned writable signal.

Use a visible form label and give calendar buttons distinct names with `ariaOpenCalendarLabel`.
For a standalone panel, use a header, `ariaLabelledBy` or `ariaLabel`. For an inline calendar use
`aria-labelledby` or `aria-label`. See [Accessibility](/components/datepicker/accessibility) for naming guidance.
