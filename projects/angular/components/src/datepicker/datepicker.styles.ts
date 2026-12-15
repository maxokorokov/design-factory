import { Component, ViewEncapsulation } from '@angular/core';
import { ɵuseDfInputGroupStyles, ɵuseDfInputStyles } from '@design-factory/angular/input';
import { useComponentStyles } from '@design-factory/angular/internals';

/**
 * Shared styles for the datepicker calendar and panel.
 *
 * @internal
 */
@Component({
  selector: 'df-datepicker-styles',
  encapsulation: ViewEncapsulation.None,
  styles: "@use '@design-factory/components-styles/datepicker';",
  template: ''
})
class DfDatepickerStyles {}

/**
 * Shared styles for the date input controls.
 *
 * @internal
 */
@Component({
  selector: 'df-date-input-styles',
  encapsulation: ViewEncapsulation.None,
  styles: "@use '@design-factory/components-styles/datepicker/date-input';",
  template: ''
})
class DfDateInputStyles {}

/**
 * Hook to apply the shared datepicker styles to a component.
 *
 * @internal
 */
export function useDfDatepickerStyles(): void {
  useComponentStyles(DfDatepickerStyles);
}

/**
 * Hook to apply the input, input group and date input styles to a date input control.
 *
 * @internal
 */
export function useDfDateInputStyles(): void {
  ɵuseDfInputStyles();
  ɵuseDfInputGroupStyles();
  useComponentStyles(DfDateInputStyles);
}
