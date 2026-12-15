# Datepicker DOM and responsive layout sketch

Discussion draft, not implemented markup or a finalized public CSS contract. Companion to
[the API proposal](./angular.ts) and [relationship diagrams](./relationships.md).

Start with the [consolidated decision record and implementation plan](./README.md) for current scope and API decisions.

## Evidence and design differences

The current design is the Datepicker page of the [Component Pages Figma file](https://www.figma.com/design/VLi7W3AyXNz0hZin8T7Pfy/Component-Pages?node-id=8104-34012).
The composition measurements below come from the earlier
[Figma branch](https://www.figma.com/design/5rTtoMohtSaVkPGkLdswkj/branch/2ufGhD9nHsRV17nz9llUS6/-WIP--v22.1?node-id=64150-67707&m=dev),
inspected in the internal browser on 10 November 2026. Both are changing designs, not frozen specifications.

- The annotations specify date elements of 30 × 30 (small), 36 × 36 (medium), and 48 × 48 (large),
  with navigation icons of 16, 20, and 24 respectively.
- The earlier design showed four rows of months and six rows of years, both with three columns.
- The month/year compositions have matching outer dimensions: 242 × 250, 284 × 292, and 368 × 376 across the three sizes.
  These include surrounding composition geometry; they are not bare grid dimensions.
- The medium day composition is also 284 × 292. The inspected `.Month grid` medium variant is 252 × 216 and has an
  optional `Last line?` property. The visible example has weekday headings and five date rows.
- The earlier month view left space below the four rows of choices.
- The Component Pages file shows several side-by-side months without outside days, each under a plain "Month Year"
  heading, with previous/next only at the outer edges. Range field gaps are 12, 16 and 24 for the three sizes.
- It also shows a Clear/Cancel/Done panel footer and a "Special event" day marker. The footer slot hosts
  application-built buttons; the marker can be rendered through `dayTemplate`.

The body always reserves the weekday row plus six week rows, at every zoom level and for every month. Six weeks are
always rendered (Figma's `Last line?` on), so the height never changes; `showOutsideDays` controls whether leading/trailing positions show adjacent-month days or stay empty. Neither collapses
the body. Exact total dimensions need reconciliation with the design before visual baselines are approved. Do not copy
the shorter Figma height and squeeze six weeks into five.

Geometry is derived from width, never the reverse. Each size sets a preferred calendar width (seven Figma date elements);
columns are `1fr` and rows square, so the cell size follows the available width. In the narrow-screen modal the calendar
fills the dialog width; `size` still controls typography and minimum hit targets. The legacy implementation sized the
calendar from a fixed cell, which made the mobile layout hard to adapt; do not repeat that.

## Existing structure

The copied Angular template (`datepicker.ts`, removed in slice 2; see git
history) already has real week rows.
Its layout is flex-based, not an HTML table or the Bootstrap twelve-column layout system:

```text
ngb-datepicker                         border/padding; also used as popup surface
├── .ngb-dp-header
│   └── ngb-datepicker-navigation      arrows + select boxes or month labels
├── .ngb-dp-content.ngb-dp-months       flex row of complete calendars
│   └── .ngb-dp-month
│       ├── .ngb-dp-month-name         conditional heading
│       └── ngb-datepicker-month      role=grid
│           ├── .ngb-dp-week.ngb-dp-weekdays
│           │   └── .ngb-dp-weekday    role=columnheader
│           └── .ngb-dp-week           role=row, repeated
│               ├── .ngb-dp-week-number (optional)
│               └── .ngb-dp-day        role=gridcell, focus/activation/ARIA
│                   └── day template
└── footer template
```

The copied styles assign 2rem cells. The [DF override stylesheet](../../projects/styles/scss/components/datepicker/_datepicker.scss)
changes day presentation to 2.25rem and compensates for Bootstrap/ng-bootstrap rules, including hidden chevrons,
`btn-link` overrides, and `!important`. Default copied day rendering also uses `bg-primary`, `text-white`, and `text-muted`.
We can reuse the row/cell hierarchy and relevant behavior tests without retaining those style dependencies.

## Proposed rendered structure

The panel surface owns border, shadow, optional heading/footer and overlay placement. The calendar owns navigation and
the grid. Inline usage renders the calendar alone. The panel's optional heading is distinct from calendar navigation.

```text
popover or modal surface                     reuse its border/shadow/padding; no second surface
└── .df-datepicker-panel
    ├── .df-datepicker-header                optional panel content
    ├── df-datepicker.df-datepicker[.df-datepicker-sm|-lg][.df-datepicker-week-numbers]
    │   │   style="--df-datepicker-months: N"  host = outer CSS grid, one column per month
    │   ├── .df-datepicker-navigation        always present; one row spanning all months (subgrid)
    │   │   ├── .df-datepicker-previous      existing DF icon button; first column, start
    │   │   ├── .df-datepicker-title ×N      one per month, aria-live=polite, labels its grid
    │   │   │                                outline DfButton zoom buttons (one month) or plain "Month Year" (several)
    │   │   └── .df-datepicker-next          existing DF icon button; last column, end
    │   └── .df-datepicker-body ×N           one per month; stable size across all views
    │       └── .df-datepicker-grid          role=grid; active view only; aria-labelledby=title
    │           ├── .df-datepicker-row.df-datepicker-weekdays (days only)
    │           │   ├── .df-datepicker-week-number            optional columnheader
    │           │   └── .df-datepicker-weekday                role=columnheader
    │           └── .df-datepicker-row                       role=row
    │               ├── .df-datepicker-week-number           optional rowheader
    │               └── .df-datepicker-cell                  role=gridcell; focus, ARIA, state hooks
    │                   └── day / month / year template      default day: .df-datepicker-date
    └── .df-datepicker-footer                optional panel content
```

`md` is the default density and has no class, as with `df-btn-sm|lg`. One month and several months share this
structure; there are no month wrapper elements. Each body is both a month column and its size reservation.

With `displayMonths > 1`, see [Multiple months](#multiple-months).

Use a view modifier on the grid: `df-datepicker-grid-days`, `df-datepicker-grid-months`, or
`df-datepicker-grid-years`. Rows and cells share layout classes; there is no DOM element for each column.
`df-datepicker-cell` remains the library-owned focus and interaction element, as in the current renderer. Templates
customize its contents, not its keyboard/ARIA behavior or state visuals. Default day presentation uses
`.df-datepicker-date`, without state classes.

Illustrative day row (labels and states are dynamic/localized in the real implementation):

```html
<div class="df-datepicker-row" role="row">
  <div
    class="df-datepicker-cell"
    role="gridcell"
    tabindex="0"
    aria-label="Tuesday, November 10, 2026"
    aria-selected="true"
    aria-disabled="false"
  >
    <!-- Default day template, or the consumer's non-interactive presentation -->
    <span class="df-datepicker-date">10</span>
  </div>
  <!-- Six more cells; tabindex=-1 -->
</div>
```

Each grid is labelled by its title; day grids expose multi-selection semantics when applicable. Exactly one cell across
all displayed grids is in the tab sequence; arrow keys move the focus target, across grids when several months are
shown. DOM order gives the Tab order previous → zoom buttons → next → focused cell. Individually unavailable cells retain `aria-disabled` and may receive focus,
but the component blocks activation. Templates must not introduce extra focusable controls. Month/year cells navigate
and do not acquire day-selection semantics merely because they contain a selected date. See the
[WAI-ARIA grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) and
[disabled-control focus guidance](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/).

## CSS layout direction

Use CSS Grid with real row elements sharing column tracks through
[subgrid](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Subgrid).
This keeps weekday headings, optional week numbers, and date rows aligned without flattening semantic rows with
`display: contents`. An alternative is repeating one shared column-track declaration on each row if supported-browser
requirements rule out subgrid; neither approach needs column wrappers.

Geometry-only sketch below. Custom properties here are proposed component-local geometry, not existing exported design
tokens. Each size sets only a preferred width of one seven-column month (seven Figma date elements); cells derive from
the actual width.

```css
.df-datepicker {
  --df-datepicker-month-width: 15.75rem; /* md preferred width: 7 × 36px */
  --df-datepicker-min-cell: 1.75rem; /* usable floor, to confirm with design */
  --df-datepicker-day-columns: 7;
  --_months: var(--df-datepicker-months, 1);
  display: grid;
  grid-template-columns: repeat(var(--_months), minmax(0, 1fr));
  column-gap: var(--df-datepicker-month-gap);
  inline-size: 100%;
  max-inline-size: calc(
    var(--_months) * var(--df-datepicker-month-width) * var(--df-datepicker-day-columns) / 7 + (var(--_months) - 1) *
      var(--df-datepicker-month-gap)
  );
  min-inline-size: calc(var(--_months) * var(--df-datepicker-day-columns) * var(--df-datepicker-min-cell));
}

.df-datepicker-sm {
  --df-datepicker-month-width: 13.125rem;
}
.df-datepicker-lg {
  --df-datepicker-month-width: 21rem;
}
.df-datepicker-week-numbers {
  --df-datepicker-day-columns: 8; /* one more equal track; the preferred width grows by 8/7 */
}

/* Narrow-screen modal: fill the dialog; cells grow, typography stays per size. */
.df-modal .df-datepicker {
  max-inline-size: none;
}

.df-datepicker-navigation {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: subgrid; /* each title sits above its month */
  align-items: center;
}
.df-datepicker-previous {
  grid-area: 1 / 1;
  justify-self: start;
}
.df-datepicker-next {
  grid-area: 1 / -2;
  justify-self: end;
}
.df-datepicker-title {
  grid-row: 1;
  justify-self: center;
  min-inline-size: 0;
}

.df-datepicker-body {
  grid-row: 2;
  aspect-ratio: var(--df-datepicker-day-columns) / 7; /* square cells: weekday row + six weeks */
}

.df-datepicker-grid {
  display: grid;
  block-size: 100%;
  grid-template-columns: repeat(var(--df-datepicker-day-columns), minmax(0, 1fr));
  grid-auto-rows: calc(100% / 7);
  align-content: start;
}

.df-datepicker-grid-months,
.df-datepicker-grid-years {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
}

.df-datepicker-row {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}

.df-datepicker-cell {
  position: relative;
  min-inline-size: 0;
  min-block-size: 0;
}
```

The implementation must also define a usable minimum size, token typography, navigation dimensions and overflow behavior
for long localized labels and custom templates. Do not shrink text/hit targets arbitrarily to fit any width. Use the same
DOM at all densities; scale layout space, not the entire component with a CSS transform.

With week numbers, add one heading and one rowheader per week as a leading track of the same width as a day column. The
preferred width grows by 8/7 so the seven day columns keep their size. Preserve the computed body size when zooming,
even though month/year views have no week numbers.

The month and year views both use four equal rows of three cells that fill the entire body. ArrowUp and ArrowDown
move three cells. Year pages start on multiples of 12, so 2016–2027 is followed by 2028–2039. Positions outside
the supported years 1–9999 stay empty to preserve the grid.

## Selection and ranges

Range presentation belongs on the library-owned cell, not inside the day template. The range selection directive passes
endpoint, interior and preview flags to the calendar through an internal (`ɵ`) token, and the calendar adds
`df-datepicker-cell-range-start`, `-range-end`, `-range-between` and `-range-preview` to the cell. A custom `dayTemplate`
therefore keeps the band, endpoints, selection, today and focus visuals, and only customizes content (number, markers).
`DfDatepickerRangeDayContext` still exposes the same flags to templates that want them. Default range styling belongs in
shared DF styles, not application demo CSS. Exact endpoint geometry still needs inspection of the range variants.

Do not put horizontal gaps between day cells: that would break continuous range bands. Apply visual spacing inside the
cell. Use logical border radii/directions for range endpoints; selection, today, disabled and focus must remain distinct.
The focus indicator must remain visible with a custom template and not be clipped by cell overflow.

## Classes and reuse

| Current hook                                                            | Proposed direction                                                                               |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `ngb-datepicker`, `.ngb-dp-header`                                      | `.df-datepicker`, `.df-datepicker-navigation`; panel header is separate                          |
| `.ngb-dp-content`, `.ngb-dp-months`, `.ngb-dp-month`                    | Host grid + one `.df-datepicker-body` per month + active `.df-datepicker-grid`; no month wrapper |
| `.ngb-dp-week`                                                          | `.df-datepicker-row`, reusable across all three views                                            |
| `.ngb-dp-day`                                                           | `.df-datepicker-cell`, reusable interaction shell                                                |
| `.ngb-dp-weekday`, `.ngb-dp-week-number`                                | `.df-datepicker-weekday`, `.df-datepicker-week-number`                                           |
| `.ngb-dp-navigation-select`, CSS chevron spans                          | Remove; reuse DF buttons/icons for zoom and previous/next                                        |
| `.df-datepicker-date`                                                   | Retain for default day presentation where useful; remove fixed dimensions                        |
| `.df-datepicker-date-selected`, `-disabled`, `-from`, `-to`, `-between` | Replace with cell hooks: `aria-selected`, `aria-disabled`, `df-datepicker-cell-range-*`          |
| `.df-datepicker-date-focused`                                           | Move actual focus styling to the library-owned cell; custom content cannot erase it              |
| Generic `.active`, `.outside`, `.disabled`, Bootstrap color utilities   | Replace with semantic ARIA selectors or scoped DF state classes                                  |

Preserving a class name is not a guarantee of old geometry or selector compatibility. Avoid dual `ngb-*`/`df-*` aliases
on the new renderer. Keep legacy styles with the compatibility implementation; explicitly migrate custom templates,
downstream CSS and page objects. There is no datepicker-specific migration schematic guide yet.

Put the new shared stylesheet in `projects/components/styles/datepicker`, consumed by Angular. Reuse semantic tokens
already present in the current DF styles: `--df-color-inert-neutral-main-background`,
`--df-color-neutral-alt-default-foreground`, `--df-color-disabled-main-foreground`,
`--df-color-primary-alt-active-background`, `--df-color-primary-alt-hovered-background`,
`--df-color-primary-subtle-background`, `--df-color-focus-main-border`, `--df-borderRadius-main-medium`,
and the matching typography/spacing tokens. Confirm each mapping against its Figma state before implementation.
The inspected Figma file exposes a `Datepicker sizing` collection, but no matching datepicker-specific names were found
in the checked-in token sources. Do not invent existing token exports; introduce component geometry variables or add
reviewed tokens where necessary. Reuse popover/modal surface styling rather than giving the calendar a second shadow.

## Multiple months

A grid of month choices is different from a layout of complete month calendars. With `displayMonths > 1`, the host
grid gets one column per month (`--df-datepicker-months`); each day grid still has its own day columns. The single
navigation row spans every month as a subgrid: previous at the start of the first column, next at the end of the last,
and one plain localized title centred above each month, labelling its grid.

```text
df-datepicker.df-datepicker  style="--df-datepicker-months: 2"
├── .df-datepicker-navigation          previous | title 1 | title 2 | next
├── .df-datepicker-body                month 1
│   └── .df-datepicker-grid.df-datepicker-grid-days   role=grid, aria-labelledby=title 1
└── .df-datepicker-body                month 2
    └── .df-datepicker-grid.df-datepicker-grid-days   role=grid, aria-labelledby=title 2
```

All months share the same body height, so a six-week month and a five-week neighbour stay aligned. Only one cell
across all grids is tabbable. Narrow-screen month count is open; a later layout can wrap months without changing the
inner row/cell markup.

The structural change is moderate: retain navigation → grid → row → cell. The style change is substantial: replace the
fixed geometry and Bootstrap override cascade, add period grids and separate overlay chrome. Reuse Gregorian calculations,
eligibility rules and relevant tests; rewriting the stylesheet does not require rewriting all date arithmetic.

Before shipping, validate all sizes/widths, week-row and outside-day options, several months, zoom height, week numbers,
ranges across row and month boundaries, RTL,
localized text, keyboard focus and custom templates in browser visual/accessibility tests. This document is a structural
proposal; it is not a tested responsive implementation.
