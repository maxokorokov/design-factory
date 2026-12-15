import {
  assertInInjectionContext,
  type Binding,
  booleanAttribute,
  Component,
  contentChild,
  DestroyRef,
  ElementRef,
  type EnvironmentInjector,
  forwardRef,
  inject,
  InjectionToken,
  Injector,
  input,
  output,
  TemplateRef,
  type Type,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation
} from '@angular/core';
import { DfIconButton } from '@design-factory/angular/button';
import { DfIcon, ɵxmark, ɵcircleInfo, ɵcircleMinus, ɵtriangleExclamation } from '@design-factory/angular/icon';
import { AgnosWidgetDirective, callWidgetFactory, useDirectiveForElement } from '@design-factory/angular/internals';
import {
  createModal,
  type ModalApi,
  type ModalDisableUserDismissal,
  type ModalDismissReason,
  type ModalOutcome,
  type ModalRef,
  type ModalType,
  type ModalWidget,
  type ModalWidth
} from '@design-factory/core/components/modal';

/**
 * Set to `true` to block every user dismissal, or use a predicate that returns `true` for the reasons to block.
 * Programmatic dismissal and successful completion through `close()` bypass this policy.
 *
 * @since 22.1
 */
export type DfModalDisableUserDismissal = ModalDisableUserDismissal;

/**
 * Identifies how a modal dismissal was requested.
 *
 * @since 22.1
 */
export type DfModalDismissReason = ModalDismissReason;

/**
 * Successful or dismissed outcome of one modal opening.
 *
 * @since 22.1
 */
export type DfModalOutcome<TResult> = ModalOutcome<TResult>;

/**
 * Typed handle to one modal opening.
 *
 * `outcome` resolves at logical completion. Await `hidden` for native dialog closure and content cleanup;
 * service-created modal hosts are also removed before it resolves.
 *
 * @since 22.1
 */
export type DfModalRef<TResult = void> = ModalRef<TResult>;

/**
 * Visual types supported by the modal.
 *
 * @since 22.1
 */
export type DfModalType = ModalType;

/**
 * Horizontal width presets supported by the modal.
 *
 * @since 22.1
 */
export type DfModalWidth = ModalWidth;

const transformDisableUserDismissal = (value: DfModalDisableUserDismissal | string): DfModalDisableUserDismissal =>
  typeof value === 'function' ? value : booleanAttribute(value);

/**
 * Imperative API for the containing modal.
 *
 * Unlike `DfModalRef`, this API belongs to the modal instance rather than one opening.
 *
 * @since 22.1
 */
export interface DfModalApi {
  /**
   * Returns whether the modal has a logically active opening.
   *
   * @returns `true` while an opening is active.
   */
  isOpen(): boolean;

  /**
   * Successfully completes the active opening without applying dismissal policy.
   *
   * @param result - Optional successful result for the active opening.
   */
  close(result?: unknown): void;

  /**
   * Requests dismissal of the active opening.
   *
   * @param reason - Dismissal reason. Defaults to `'programmatic'`.
   */
  dismiss(reason?: DfModalDismissReason): void;
}

const DF_MODAL_API = new InjectionToken<DfModalApi>('DfModalApi');

/**
 * Injects the API for the containing modal.
 *
 * Use this from modal content when custom logic needs to control the modal without depending on the `DfModal`
 * component.
 *
 * @returns The stable API for the containing modal instance.
 * @throws When called outside an Angular injection context or outside modal content.
 *
 * @since 22.1
 */
export function injectDfModalApi(): DfModalApi {
  assertInInjectionContext(injectDfModalApi);
  return inject(DF_MODAL_API);
}

const DF_MODAL_I18N_DEFAULTS = {
  ariaCloseButtonLabel: $localize`:@@df.modal.close:Close`
};

/**
 * Standard modal heading row. It owns the level-two heading and optional labelled close button.
 *
 * @since 22.1
 */
@Component({
  selector: 'df-modal-header',
  imports: [DfIcon, DfIconButton],
  host: { class: 'df-modal-header' },
  template: `
    <h2 class="df-modal-title" [id]="state.headingId()">
      @if (modalIcons[state.type()]) {
        <df-icon class="df-modal-icon" [icon]="modalIcons[state.type()]" />
      }
      <ng-content />
    </h2>
    @if (state.showCloseButton()) {
      <button
        dfIconButton
        variant="neutral"
        appearance="text"
        transparent
        [icon]="xmarkIcon"
        class="df-modal-close"
        [attr.aria-label]="state.ariaCloseButtonLabel()"
        (click)="close()"
      ></button>
    }
  `
})
export class DfModalHeader {
  private readonly xmarkIcon = ɵxmark;
  private readonly modalIcons = {
    default: '',
    info: ɵcircleInfo,
    warning: ɵtriangleExclamation,
    error: ɵcircleMinus
  };
  private readonly modal = inject(DF_MODAL_API);

  protected get state() {
    return (this.modal as DfModal)['state'];
  }

  protected close(): void {
    this.modal.dismiss('close-button');
  }
}

/**
 * Scrollable content region of a modal.
 *
 * @since 22.1
 */
@Component({
  selector: 'df-modal-body',
  host: { class: 'df-modal-body' },
  template: `<ng-content />`
})
export class DfModalBody {}

/**
 * Optional action group displayed at the logical start of the modal actions.
 *
 * Use it as a child of `<df-modal-actions>`.
 *
 * @since 22.1
 */
@Component({
  selector: 'df-modal-secondary-actions',
  host: { class: 'df-modal-secondary-actions' },
  template: `<ng-content />`
})
export class DfModalSecondaryActions {}

/**
 * Projected action region of a modal. Direct children form the primary, end-aligned action group.
 *
 * @since 22.1
 */
@Component({
  selector: 'df-modal-actions',
  host: { class: 'df-modal-actions' },
  template: `
    <ng-content select="df-modal-secondary-actions" />
    <div class="df-modal-primary-actions"><ng-content /></div>
  `
})
export class DfModalActions {}

/**
 * Declarative Design Factory modal backed by the native HTML dialog element.
 *
 * Provide the complete modal composition in a required direct `<ng-template>` child. The content is instantiated for
 * each opening and destroyed after the modal finishes closing.
 *
 * @since 22.1
 */
@Component({
  selector: 'df-modal',
  providers: [{ provide: DF_MODAL_API, useExisting: forwardRef(() => DfModal) }],
  encapsulation: ViewEncapsulation.None,
  styles: "@use '@design-factory/components-styles/modal';",
  template: `
    <dialog
      #dialog
      [class]="'df-modal df-modal-' + state.type() + ' df-modal-width-' + state.width()"
      [class.df-modal-animated]="state.animated()"
      [class.df-modal-centered]="state.centered()"
      [attr.role]="state.role()"
      [attr.aria-labelledby]="state.headingId()"
    >
      <div class="df-modal-surface">
        <ng-container #contentContainer />
      </div>
    </dialog>
  `
})
export class DfModal extends AgnosWidgetDirective<ModalWidget<unknown>> implements DfModalApi {
  private readonly destroyRef = inject(DestroyRef);

  /**
   * Accessible dialog role. When omitted, warning modals use `alertdialog` and all other types use `dialog`.
   *
   * @defaultValue Derived from `type`
   */
  readonly role = input<'dialog' | 'alertdialog'>();

  /**
   * Visual type. Default modals have no icon.
   *
   * @defaultValue `'default'`
   */
  readonly type = input<DfModalType>();

  /**
   * Whether opening and closing are animated.
   *
   * @defaultValue `true`
   */
  readonly animated = input(true, { transform: booleanAttribute });

  /**
   * Whether the modal is vertically centered.
   *
   * @defaultValue `false`
   */
  readonly centered = input(false, { transform: booleanAttribute });

  /**
   * Responsive maximum width preset.
   *
   * @defaultValue `'md'`
   */
  readonly width = input<DfModalWidth>();

  /**
   * Accessible label for the standard close button rendered by `<df-modal-header>`.
   *
   * @defaultValue Localized `'Close'`
   */
  readonly ariaCloseButtonLabel = input<string>();

  /**
   * Whether to hide the standard close button rendered by `<df-modal-header>`.
   *
   * The button is also hidden when `disableUserDismissal` blocks `close-button`.
   *
   * @defaultValue `false`
   */
  readonly hideCloseButton = input(false, { transform: booleanAttribute });

  /**
   * Whether user-initiated dismissal requests are disabled completely or selectively by reason.
   *
   * A predicate returns `true` to block the given reason. Programmatic dismissal always remains available.
   *
   * @defaultValue `false`
   */
  readonly disableUserDismissal = input(false, { transform: transformDisableUserDismissal });

  /**
   * Emitted with the successful result when the modal is closed.
   *
   * This logical event occurs before the visual exit transition finishes. The output is intentionally `any`; use
   * `DfModalRef<TResult>` for a typed outcome.
   */
  readonly closed = output<any>();

  /**
   * Emitted with the dismissal reason when the modal is dismissed.
   *
   * This logical event occurs before the visual exit transition finishes.
   */
  readonly dismissed = output<DfModalDismissReason>();

  /**
   * Emitted after the enter transition finishes.
   * @since 23.0
   */
  readonly shown = output<void>();

  /** Emitted after the exit transition finishes and the native dialog closes. */
  readonly hidden = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly contentTemplate = contentChild.required(TemplateRef, { descendants: false });
  private readonly contentContainer = viewChild.required('contentContainer', { read: ViewContainerRef });

  constructor() {
    super(
      callWidgetFactory(createModal, {
        defaultConfig: DF_MODAL_I18N_DEFAULTS,
        events: {
          onClosed: (result) => {
            if (!this.destroyRef.destroyed) {
              this.closed.emit(result);
            }
          },
          onDismissed: (reason) => {
            if (!this.destroyRef.destroyed) {
              this.dismissed.emit(reason);
            }
          },
          onShown: () => {
            if (!this.destroyRef.destroyed) {
              this.shown.emit();
            }
          },
          onHidden: () => {
            if (!this.destroyRef.destroyed) {
              this.contentContainer().clear();
              this.hidden.emit();
            }
          }
        }
      })
    );
    useDirectiveForElement(this.dialog, this.directives.dialogDirective);
  }

  /** @internal Render template content for an opening. */
  ɵsetContent<TResult>(content: TemplateRef<unknown>, modalRef: DfModalRef<TResult>): void {
    const view = this.contentContainer().createEmbeddedView(
      content,
      {
        $implicit: modalRef,
        close: (result: TResult) => modalRef.close(result),
        dismiss: (reason?: DfModalDismissReason) => modalRef.dismiss(reason)
      },
      {
        injector: this.contentContainer().injector
      }
    );
    view.detectChanges();
  }

  /** @internal Create component content inside this modal. */
  ɵsetComponent(
    content: Type<unknown>,
    injector: Injector,
    environmentInjector: EnvironmentInjector,
    bindings: Binding[]
  ): void {
    const componentRef = this.contentContainer().createComponent(content, {
      bindings,
      environmentInjector,
      injector: Injector.create({
        providers: [{ provide: DF_MODAL_API, useValue: this }],
        parent: injector
      })
    });
    componentRef.location.nativeElement.classList.add('df-modal-component-content');
    componentRef.changeDetectorRef.detectChanges();
  }

  /**
   * Opens this modal and returns a typed handle to the opening.
   *
   * The required direct `<ng-template>` child is instantiated for the opening.
   *
   * Calling this method while the modal is already open returns the existing active reference.
   *
   * @returns A reference whose outcome resolves when the opening is closed or dismissed.
   */
  open<TResult = void>(): DfModalRef<TResult> {
    return this.ɵopen<TResult>((modalRef) => this.ɵsetContent(this.contentTemplate(), modalRef));
  }

  /** @internal Open the underlying modal without creating declarative content. */
  ɵopen<TResult = void>(prepare?: (modalRef: DfModalRef<TResult>) => void): DfModalRef<TResult> {
    return (this.api as ModalApi<TResult>).open(prepare);
  }

  /**
   * Returns whether this modal has a logically active opening.
   *
   * It becomes `false` when the outcome settles, before an animated native dialog necessarily finishes closing.
   *
   * @returns `true` while an opening is logically active.
   */
  public isOpen(): boolean {
    return this.state.open();
  }

  /**
   * Successfully completes the active opening without applying dismissal policy.
   *
   * @param result - Optional successful result emitted through `closed` and the opening outcome.
   */
  close(result?: unknown): void {
    this.api.close(result);
  }

  /**
   * Requests dismissal of the active opening without a successful result.
   *
   * User-originated reasons apply `disableUserDismissal`. Programmatic dismissal always bypasses it.
   *
   * @param reason - Dismissal reason. Defaults to `'programmatic'`.
   */
  dismiss(reason: DfModalDismissReason = 'programmatic'): void {
    this.api.dismiss(reason);
  }
}
