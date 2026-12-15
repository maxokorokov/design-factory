import { useComponentStyles } from '@design-factory/angular/internals';
import {
  booleanAttribute,
  Component,
  Directive,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  ViewEncapsulation
} from '@angular/core';
import { DfFormFieldControl, DfFormFieldControlReference } from '@design-factory/angular/form-field';
import { DfInputGroup } from './input-group';
import { FormValueControl, transformedValue } from '@angular/forms/signals';

/**
 * Shared styles for the input component.
 *
 * @internal
 */
@Component({
  selector: 'df-input-styles',
  encapsulation: ViewEncapsulation.None,
  styles: "@use '@design-factory/components-styles/input';",
  template: ''
})
class DfInputStyles {}

/**
 * Hook to apply the shared input styles to a component.
 *
 * @internal
 */
export function ɵuseDfInputStyles(): void {
  useComponentStyles(DfInputStyles);
}
/**
 * @import { DfFormField } from '@design-factory/angular/form-field';
 */

/**
 * The input component, used to create an input field.
 *
 * It can be used as a standalone component or as a form field control within a {@link DfFormField} component.
 *
 * @since 22.1
 */
@Directive({
  selector: '[dfInputHost]',
  host: {
    class: 'df-input',
    '[class.df-input-invalid]': 'touchedInvalid()',
    '[attr.id]': 'id()',
    '[attr.aria-describedby]': 'ariaDescribedByApplied()',
    '[attr.aria-required]': 'requiredApplied() || null',
    '[attr.aria-invalid]': 'touchedInvalid() ? "true" : null',
    '[class.df-input-sm]': 'sizeApplied() === "sm"',
    '[class.df-input-lg]': 'sizeApplied() === "lg"',
    '[attr.readonly]': 'readonly() || null',
    '[attr.disabled]': 'disabled() || null',
    '(blur)': 'touch.emit()'
  },
  providers: [{ provide: DfFormFieldControl, useExisting: ɵDfInputHost }]
})
export class ɵDfInputHost extends DfFormFieldControl {
  protected override readonly labelAssociatedThroughFor = true;

  private readonly inputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly inputGroup = inject(DfInputGroup, { optional: true });

  /**
   * Whether the input field is disabled.
   */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Whether the input field is readonly.
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  /**
   * Event emitted when the input field is blurred. Used to mark the form control as touched.
   */
  readonly touch = output<void>();

  /**
   * The control size.
   *
   * When omitted, the value is inherited from the parent form field.
   */
  readonly dfSize = input<'sm' | 'md' | 'lg'>();

  /**
   * The explicit size, the parent form field size, or `'md'` when neither is defined.
   */
  protected override readonly sizeApplied = computed(
    () => this.dfSize() ?? this.inputGroup?.['sizeApplied']() ?? this.formField?.['sizeApplied']() ?? 'md'
  );

  reset = () => {};

  focus(_options?: FocusOptions) {
    this.inputElement.focus(_options);
  }
  // eslint-disable-next-line @angular-eslint/prefer-signals
  empty = computed(() => true);
}

/**
 * The input component, used to create an input field.
 *
 * It can be used as a standalone component or as a form field control within a {@link DfFormField} component.
 *
 * @since 22.1
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'input[dfInput]',
  hostDirectives: [
    {
      directive: ɵDfInputHost,
      inputs: ['alwaysShowInvalid', 'required', 'aria-describedby', 'disabled', 'readonly', 'dfSize', 'id'],
      outputs: ['touch']
    }
  ],
  host: {
    '[value]': 'value()',
    '(input)': 'value.set($any($event).target.value)',
    '[attr.type]': 'type()'
  },
  template: ''
})
export class DfInput implements FormValueControl<string>, DfFormFieldControlReference {
  private readonly host = inject(ɵDfInputHost);
  /** @internal */
  readonly formFieldControl: DfFormFieldControl = this.host;

  /**
   * Value of the input field.
   */
  readonly value = model('');

  /**
   * type of the input.
   *
   * `dfInput` only supports textual input types. The default type is `'text'`, like the standard HTML input element.
   */
  readonly type = input<
    | 'date'
    | 'datetime-local'
    | 'email'
    | 'month'
    | 'number'
    | 'password'
    | 'search'
    | 'tel'
    | 'text'
    | 'time'
    | 'url'
    | 'week'
  >('text');

  constructor() {
    this.host.reset = () => this.value.set('');
    this.host.empty = computed(() => !this.value());
    ɵuseDfInputStyles();
  }

  /**
   * Utility method to focus the input field. This can be used to programmatically focus the input field from outside the component.
   */
  focus(options?: FocusOptions) {
    this.host.focus(options);
  }
}

/**
 * The number input component, used to create an number input field.
 *
 * It can be used as a standalone component or as a form field control within a {@link DfFormField} component.
 *
 * When used with a `[formField]`, it adds a parsing error state if the input value cannot be parsed as a number.
 *
 * @since 22.1
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'input[dfNumberInput]',
  hostDirectives: [
    {
      directive: ɵDfInputHost,
      inputs: ['alwaysShowInvalid', 'required', 'aria-describedby', 'disabled', 'readonly', 'dfSize', 'id'],
      outputs: ['touch']
    }
  ],
  host: {
    '[value]': 'rawValue()',
    '(input)': 'rawValue.set($any($event).target.value)',
    '[attr.type]': 'type()',
    '[attr.inputmode]': 'inputmode()'
  },
  template: ''
})
export class DfNumberInput implements FormValueControl<number | null>, DfFormFieldControlReference {
  private readonly host = inject(ɵDfInputHost);
  /** @internal */
  readonly formFieldControl: DfFormFieldControl = this.host;

  /**
   * Value of the input field.
   */
  readonly value = model<number | null>(null);

  private readonly rawValue = transformedValue(this.value, {
    parse: (val) => {
      const parsed = val ? Number(val) : null;
      return Number.isNaN(parsed) ? { error: { kind: 'parse' } } : { value: parsed };
    },
    format: (val) => val?.toString() ?? ''
  });

  /**
   * type of the input.
   *
   * `DfNumberInput` only supports numerical input types. The default type is `'text'`.
   */
  readonly type = input<'number' | 'text'>('text');

  /**
   * inputmode of the input.
   *
   * This controls the type of virtual keyboard displayed on mobile devices.
   */
  readonly inputmode = input<'numeric' | 'decimal'>('decimal');

  constructor() {
    this.host.reset = () => this.value.set(null);
    this.host.empty = computed(() => this.value() === null);
    ɵuseDfInputStyles();
  }

  /**
   * Utility method to focus the input field. This can be used to programmatically focus the input field from outside the component.
   */
  focus(options?: FocusOptions) {
    this.host.focus(options);
  }
}
