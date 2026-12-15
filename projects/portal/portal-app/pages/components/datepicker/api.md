---
order: 3
---

# Date and input types

Import these types from `@design-factory/angular/datepicker`. See [Basic usage](/components/datepicker/developer#basic-usage)
for the control comparison and examples.

| Type                  | Definition                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `DfDate`              | Readonly numeric `year` (1–9999), `month` (1–12) and `day` (1–31, valid for that month)                                         |
| `DfYearMonth`         | Readonly `year` and `month` using the same numbering                                                                            |
| `DfDateRange`         | Readonly `start` and `end`, each a `DfDate` or `null`. Both endpoints are inclusive                                             |
| `DfDateRangeEndpoint` | `'start'` or `'end'`                                                                                                            |
| `DfDatepickerSize`    | `'sm'`, `'md'` or `'lg'`                                                                                                        |
| `DfDatepickerView`    | `'days'`, `'months'` or `'years'`                                                                                               |
| `DfDatepickerWeekday` | ISO weekday number from 1 (Monday) through 7 (Sunday)                                                                           |
| `DfDateTextFormat`    | `'iso'`, `'day-first'` or `'month-first'`                                                                                       |
| `DfDateTextAdapter`   | `parse(text: string): DfDate \| null` and `format(value: DfDate \| null): string`                                               |
| `DfDateConstraints`   | Optional `minDate` and `maxDate` dates and an optional `isDateDisabled(date: DfDate, current?: DfYearMonth): boolean` predicate |

<df-demo-api component="datepicker" />
