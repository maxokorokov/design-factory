# Datepicker

## API

The experimental `@design-factory/angular/datepicker` entrypoint is available for preview in DF v23.
See the [Developer guide](../../../../portal/portal-app/pages/components/datepicker/developer.md),
[API reference](../../../../portal/portal-app/pages/components/datepicker/api.md) and
[live demo sources](../../../../portal/demos/src/datepicker). The deprecated Datepicker remains available separately.

The [consolidated decisions, API and implementation plan](../../../../../doc/datepicker-api/README.md) is the reference for the
new component and its delivery slices.

## Notes

The calendar logic (Gregorian date arithmetic, grids, eligibility, navigation, keyboard, focus, hover and selection rules)
lives in the framework-agnostic `datepicker` widget of `@design-factory/core`
(`projects/components/core/src/components/datepicker`), so it can be shared with other frameworks. This entrypoint wraps
it with Angular components, panels, and Signal Forms controls:

- `datepicker.types.ts`: public date value types (`DfDate`, `DfYearMonth`, `DfDateRange`, `DfDateConstraints`,
  `DfDateTextAdapter`, …), aliases of the core types, and the cell template contexts. Exported from
  `@design-factory/angular/datepicker`.
- `datepicker.ts`: inline `df-datepicker` calendar rendering the core state with day/month/year views, several months,
  and cell templates. Range calendars show one month below 576px, both inline and in a panel.
  Styles live in `projects/components/styles/datepicker`.
- `datepicker.selection.ts`: `dfSingleDate` and `dfDateRange` directives exposing the value to Signal Forms (classic
  `formControl`/`ngModel` work through Angular interop, without a CVA). The core applies the selection rules.
- `datepicker-panel.ts`: `df-datepicker-panel`, `df-datepicker-header`, and `df-datepicker-footer` composing DF popover
  on desktop (`>= 576px`) and DF modal on narrow viewports (`< 576px`).
- `date-input.ts`: `df-date-input` single-date text control with built-in/external panel support, `DfDateTextAdapter`
  parsing/formatting, and `readonly`/`disabled` support.
- `date-range-input.ts`: `df-date-range-input` owns one range value. It generates a combined field or uses two projected
  `df-date-input` children marked with `dfRangeStart` and `dfRangeEnd`. The parent supplies the calendar and text adapter.
- Opening a field focuses its date, the other endpoint if needed, or today. Pass `displayDate` to `open()` for a one-time
  override. Sharing a panel between independent date inputs preserves separate values and constraints.
- `datepicker.templates.ts`: marker directives typing the `let` bindings of day, range-day, month and year templates.
- `datepicker.config.ts`: the `provideDfDatepickerConfig` label defaults.

## Future work

Migration guidance and schematics for legacy datepickers remain to be implemented.
