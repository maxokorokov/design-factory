import { Directive } from '@angular/core';

import type {
  DfDatepickerDayContext,
  DfDatepickerMonthContext,
  DfDatepickerRangeDayContext,
  DfDatepickerYearContext
} from './datepicker.types';

/**
 * Types the `let-` bindings of a day template passed to `dayTemplate`.
 *
 * @since 23.0
 */
@Directive({ selector: 'ng-template[dfDatepickerDay]' })
export class DfDatepickerDayTemplate {
  static ngTemplateContextGuard(_dir: DfDatepickerDayTemplate, _ctx: unknown): _ctx is DfDatepickerDayContext {
    return true;
  }
}

/**
 * Types the `let-` bindings of a day template used with range selection, including range flags.
 *
 * @since 23.0
 */
@Directive({ selector: 'ng-template[dfDatepickerRangeDay]' })
export class DfDatepickerRangeDayTemplate {
  static ngTemplateContextGuard(
    _dir: DfDatepickerRangeDayTemplate,
    _ctx: unknown
  ): _ctx is DfDatepickerRangeDayContext {
    return true;
  }
}

/**
 * Types the `let-` bindings of a month template passed to `monthTemplate`.
 *
 * @since 23.0
 */
@Directive({ selector: 'ng-template[dfDatepickerMonth]' })
export class DfDatepickerMonthTemplate {
  static ngTemplateContextGuard(_dir: DfDatepickerMonthTemplate, _ctx: unknown): _ctx is DfDatepickerMonthContext {
    return true;
  }
}

/**
 * Types the `let-` bindings of a year template passed to `yearTemplate`.
 *
 * @since 23.0
 */
@Directive({ selector: 'ng-template[dfDatepickerYear]' })
export class DfDatepickerYearTemplate {
  static ngTemplateContextGuard(_dir: DfDatepickerYearTemplate, _ctx: unknown): _ctx is DfDatepickerYearContext {
    return true;
  }
}
