# Datepicker API review examples

> The [decision record](../README.md) takes precedence over any conflicting detail here. `single-date-input.ts`
> contains local exploratory edits and is preserved as-is for review.

Maintained consumer examples for [angular.ts](../angular.ts), [types.ts](../types.ts), [config.ts](../config.ts) and the
[relationship diagrams](../relationships.md). Each named TypeScript file contains its component and inline template.
`journey-picker.ts` contains the application-provided control used by `mixed-selection.ts`.

These are review material, not runnable demos. Runtime imports from `@design-factory/angular/datepicker` are proposed
component/directive names; the package still contains the copied implementation until slice 2. Model types are imported from
the adjacent proposal files. Do not add stubs, `NO_ERRORS_SCHEMA` or package exports to make these examples compile.
They are intentionally outside the API draft's explicit `tsconfig.json` file list and the production component build.

| Use case                                            | Purpose                                                                                 |
| --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [Inline single date](./inline-single-date.ts)       | Standalone two-way value and Signal Forms alternatives.                                 |
| [Inline date range](./inline-date-range.ts)         | Partial/complete range values with built-in range presentation.                         |
| [Dynamic constraints](./dynamic-constraints.ts)     | Reactive bounds, overall disabled state and a stable availability callback.             |
| [Zoom navigation](./zoom-navigation.ts)             | Two-way display date and day/month/year view, independent of selection.                 |
| [Responsive calendar](./responsive-calendar.ts)     | Available width, density and day-view week numbers.                                     |
| [Custom cell templates](./custom-cell-templates.ts) | Separate day, month and year content outlets.                                           |
| [Localized labels](./localized-labels.ts)           | Scoped translated UI labels and an instance override.                                   |
| [Controlled calendar](./controlled-calendar.ts)     | Explicit application-owned selection using the bare calendar.                           |
| [Hover and focus](./hover-and-focus.ts)             | Observe interactions without committing selection.                                      |
| [Single date input](./single-date-input.ts)         | A date-input component with an integrated button, Signal Forms and a floating calendar. |
| [Date range input](./date-range-input.ts)           | Two endpoints belonging to one form control.                                            |
| [Two-month range](./two-month-range.ts)             | Generated range panel with two months and hidden outside days.                          |
| [Custom range template](./custom-range-template.ts) | Range flags supplied by the wrapper; consumer-owned appearance.                         |
| [Shared flight panel](./shared-flight-panel.ts)     | Several independent range controls sharing one calendar panel.                          |
| [Panel content](./panel-content.ts)                 | Optional header/footer and shown/hidden lifecycle events.                               |
| [Apply and Cancel](./apply-cancel.ts)               | A wrapper-owned draft with explicit commit.                                             |
| [Mixed selection](./mixed-selection.ts)             | An application-provided Signal Forms control for dates and multiple ranges.             |

## Review boundaries

- All forms examples use Signal Forms. No template-driven forms or classic reactive forms are included.
- Built-in wrappers own selection. Bare calendar examples deliberately wire `dateSelect` themselves.
- Template markers (`dfDatepickerDay`, `dfDatepickerRangeDay`, `dfDatepickerMonth`, `dfDatepickerYear`) type the `let`
  variables. Bind `dayTemplate` on an inline calendar or on the text control to override a shared calendar template.
- Input/panel/calendar coordination, responsive modal behavior and focus restoration are proposed behavior to implement.
- Per-control reopening overrides remain undecided and are not invented here.
- Apply/Cancel and mixed selection demonstrate application-owned behavior. Their comments identify the validation and
  editing-lifecycle integration still needed for production use.
- Example CSS classes are consumer styling hooks, not library classes; these files do not implement visual styling.
- Month/year views navigate toward day selection. Month/year selection controls are deferred.

## Maintenance

Update affected components and their inline templates alongside API and scope changes. Keep names meaningful, the short purpose comment
at the top of each example, and each example's state/handlers local so it can be reviewed independently. Add or remove
entries here when use cases change. Keep unsettled syntax explicitly marked rather than presenting it as an agreed API.
