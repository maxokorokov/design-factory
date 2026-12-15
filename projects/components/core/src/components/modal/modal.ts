import { computed, readable, writable } from '@amadeus-it-group/tansu';
import type { ConfigValidator, Directive, PropsConfig, Widget, WidgetFactory } from '../../types';
import { createEscapeStackEntry } from '../../services/escapeStack';
import { createTransition } from '../../services/transitions/baseTransitions';
import { createSimpleClassTransition } from '../../services/transitions/simpleClassTransition';
import { browserDirective } from '../../utils/directive';
import { noop } from '../../utils/func';
import { generateId } from '../../utils/id';
import { addEvent } from '../../utils/internal/dom';
import { promiseWithResolve } from '../../utils/internal/promise';
import { stateStores, writablesForProps } from '../../utils/stores';
import { createTypeEnum, testToNormalizeValue, typeBoolean, typeFunction, typeString } from '../../utils/writables';
import { createWidgetFactory } from '../../utils/widget';
import { addModalRef, createModalStackEntry, removeModalRef } from './modalStack';

export { dismissAllModals, hasOpenModals } from './modalStack';

/**
 * Visual types supported by the modal.
 *
 * Warning modals use the `alertdialog` role by default. Default, info and error modals use `dialog`.
 */
export type ModalType = 'default' | 'info' | 'warning' | 'error';

/** Horizontal width presets supported by the modal. */
export type ModalWidth = 'sm' | 'md' | 'lg' | 'xl';

/**
 * Identifies how a modal dismissal was requested.
 *
 * - `backdrop`: the user activated the native dialog backdrop.
 * - `escape`: the user pressed Escape.
 * - `close-button`: the standard modal header button was activated.
 * - `cancel`: a consumer-defined cancellation action was activated.
 * - `programmatic`: code requested dismissal without a user-originated reason.
 */
export type ModalDismissReason = 'backdrop' | 'escape' | 'close-button' | 'cancel' | 'programmatic';

/**
 * Set to `true` to block every user dismissal, or use a predicate that returns `true` for the reasons to block.
 * Programmatic dismissal and successful completion through `close()` bypass this policy.
 */
export type ModalDisableUserDismissal =
  boolean | ((reason: 'backdrop' | 'escape' | 'close-button' | 'cancel') => boolean);

/**
 * Outcome of one modal opening: successful completion with a result or dismissal with a reason.
 *
 * Modal outcome promises resolve to this union and never reject.
 */
export type ModalOutcome<TResult> =
  { status: 'closed'; result: TResult } | { status: 'dismissed'; reason: ModalDismissReason };

/** A typed handle to one opening of a modal. */
export interface ModalRef<TResult = void> {
  /**
   * Resolves when this opening is logically closed or dismissed.
   *
   * Resolution does not wait for the visual exit transition to finish.
   */
  readonly outcome: Promise<ModalOutcome<TResult>>;

  /**
   * Resolves when the native dialog finishes closing or is destroyed.
   *
   * Waits for the exit transition and synchronous `onHidden` cleanup. Never rejects.
   * Reopening before the dialog is hidden reuses this promise.
   */
  readonly hidden: Promise<void>;

  /**
   * Successfully completes this opening without applying dismissal policy.
   *
   * @param result - Successful result returned through `outcome`.
   */
  close(result: TResult): void;

  /**
   * Requests dismissal of this opening without a successful result.
   *
   * User-originated reasons apply `disableUserDismissal`. The default `programmatic` reason always bypasses it.
   *
   * @param reason - Dismissal reason. Defaults to `programmatic`.
   */
  dismiss(reason?: ModalDismissReason): void;
}

/** Properties of a framework-agnostic modal widget. */
export interface ModalProps<TResult = unknown> {
  /**
   * Visual type of the modal.
   *
   * @defaultValue `'default'`
   */
  type: ModalType;

  /**
   * Accessible role override applied by the framework adapter. When omitted, the role is derived from `type`.
   *
   * @defaultValue `undefined`
   */
  role: 'dialog' | 'alertdialog' | undefined;

  /**
   * Whether opening and closing are animated.
   *
   * @defaultValue `true`
   */
  animated: boolean;

  /**
   * Whether the modal is vertically centered.
   *
   * @defaultValue `false`
   */
  centered: boolean;

  /**
   * Responsive maximum width preset of the modal.
   *
   * @defaultValue `'md'`
   */
  width: ModalWidth;

  /**
   * Accessible label for the standard close button.
   *
   * @defaultValue `'Close'`
   */
  ariaCloseButtonLabel: string;

  /**
   * Whether to hide the standard close button. The button is also hidden when `disableUserDismissal` blocks
   * `close-button`.
   *
   * @defaultValue `false`
   */
  hideCloseButton: boolean;

  /**
   * Whether user-initiated dismissal requests are disabled completely or selectively by reason.
   *
   * A predicate returns `true` to block the given reason. Programmatic dismissal always remains available.
   *
   * @defaultValue `false`
   */
  disableUserDismissal: ModalDisableUserDismissal;

  /**
   * Called with the result when the modal is successfully closed, before the visual exit transition finishes.
   *
   * @defaultValue `() => {}`
   */
  onClosed: (result: TResult) => void;

  /**
   * Called with the reason when the modal is dismissed, before the visual exit transition finishes.
   *
   * @defaultValue `() => {}`
   */
  onDismissed: (reason: ModalDismissReason) => void;

  /**
   * Called when the modal is fully shown, after its visual enter transition.
   *
   * @defaultValue `() => {}`
   */
  onShown: () => void;

  /**
   * Called when the modal is fully hidden, after its visual exit transition and native dialog closure.
   *
   * @defaultValue `() => {}`
   */
  onHidden: () => void;
}

/** Reactive state exposed to framework adapters. */
export interface ModalState {
  /**
   * Whether the modal has a logically active opening.
   *
   * This becomes `false` when the outcome settles, before a visual exit transition necessarily finishes.
   */
  open: boolean;

  /** Stable ID used to associate the standard heading with the native dialog. */
  headingId: string;

  /** Resolved visual type of the modal. */
  type: ModalType;

  /** Whether opening and closing are animated. */
  animated: boolean;

  /** Whether the modal is vertically centered. */
  centered: boolean;

  /** Responsive maximum width preset of the modal. */
  width: ModalWidth;

  /** Accessible role resolved from the explicit override and visual type. */
  role: 'dialog' | 'alertdialog';

  /** Accessible label for the standard close button. */
  ariaCloseButtonLabel: string;

  /** Whether the standard close button is displayed after applying both close-button dismissal properties. */
  showCloseButton: boolean;

  /** Whether user-initiated dismissal requests are disabled completely or selectively by reason. */
  disableUserDismissal: ModalDisableUserDismissal;
}

/** Imperative API used by declarative and dynamically created framework adapters. */
export interface ModalApi<TResult = void> {
  /**
   * Opens the modal and returns a handle to this opening.
   *
   * The optional preparation callback runs synchronously after the opening reference is created and before the modal
   * becomes visible. It is not called when returning an existing active reference.
   *
   * Calling this method while the modal is already open returns its existing active reference.
   *
   * @param prepare - Synchronously prepares content that must exist before the native dialog opens.
   * @returns A reference whose outcome resolves when the opening is closed or dismissed.
   */
  open(prepare?: (ref: ModalRef<TResult>) => void): ModalRef<TResult>;

  /**
   * Successfully completes the active opening without applying dismissal policy.
   *
   * @param result - Successful result returned through the active reference outcome.
   */
  close(result: TResult): void;

  /**
   * Requests dismissal of the active opening without a successful result.
   *
   * User-originated reasons apply `disableUserDismissal`. The default `programmatic` reason always bypasses it.
   *
   * @param reason - Dismissal reason. Defaults to `programmatic`.
   */
  dismiss(reason?: ModalDismissReason): void;
}

/** Framework-neutral DOM bindings for the native dialog element. */
export interface ModalDirectives {
  /** Synchronizes the native dialog and translates its events into core modal actions. */
  dialogDirective: Directive;
}

/** Framework-agnostic modal widget combining properties, reactive state, imperative API and DOM directives. */
export type ModalWidget<TResult = void> = Widget<ModalProps<TResult>, ModalState, ModalApi<TResult>, ModalDirectives>;

const defaultConfig: ModalProps = {
  type: 'default',
  role: undefined,
  animated: true,
  centered: false,
  width: 'md',
  ariaCloseButtonLabel: 'Close',
  hideCloseButton: false,
  disableUserDismissal: false,
  onClosed: noop,
  onDismissed: noop,
  onShown: noop,
  onHidden: noop
};

const configValidator: ConfigValidator<ModalProps> = {
  type: createTypeEnum<ModalType>(['default', 'info', 'warning', 'error']),
  role: createTypeEnum<ModalProps['role']>(['dialog', 'alertdialog']),
  animated: typeBoolean,
  centered: typeBoolean,
  width: createTypeEnum<ModalWidth>(['sm', 'md', 'lg', 'xl']),
  ariaCloseButtonLabel: typeString,
  hideCloseButton: typeBoolean,
  disableUserDismissal: {
    normalizeValue: testToNormalizeValue(
      (value): value is ModalDisableUserDismissal => typeof value === 'boolean' || typeof value === 'function'
    )
  },
  onClosed: typeFunction,
  onDismissed: typeFunction,
  onShown: typeFunction,
  onHidden: typeFunction
};

const dialogClassTransition = createSimpleClassTransition({
  animationPendingShowClasses: ['df-modal-show'],
  showClasses: ['df-modal-show']
});

const createModalWidget = <TResult = void>(config?: PropsConfig<ModalProps<TResult>>): ModalWidget<TResult> => {
  const [
    {
      animated$,
      role$: roleOverride$,
      hideCloseButton$,
      type$,
      disableUserDismissal$,
      onClosed$,
      onDismissed$,
      onShown$,
      onHidden$,
      ...stateProps
    },
    patch
  ] = writablesForProps(
    defaultConfig as ModalProps<TResult>,
    config,
    configValidator as ConfigValidator<ModalProps<TResult>>
  );
  const open$ = writable(false);
  const headingId$ = readable(`df-modal-heading-${generateId()}`);
  const role$ = computed(() => roleOverride$() ?? (type$() === 'warning' ? 'alertdialog' : 'dialog'));
  const isUserDismissalDisabled = (reason: Exclude<ModalDismissReason, 'programmatic'>) => {
    const policy = disableUserDismissal$();
    return typeof policy === 'function' ? policy(reason) : policy;
  };
  const showCloseButton$ = computed(() => !hideCloseButton$() && !isUserDismissalDisabled('close-button'));
  let activeRef: { ref: ModalRef<TResult>; resolve: (outcome: ModalOutcome<TResult>) => void } | undefined;
  let pendingHidden: ReturnType<typeof promiseWithResolve> | undefined;

  const complete = (outcome: ModalOutcome<TResult>) => {
    if (activeRef) {
      const { ref, resolve } = activeRef;
      activeRef = undefined;
      removeModalRef(ref);
      open$.set(false);
      resolve(outcome);
      if (outcome.status === 'closed') {
        onClosed$()(outcome.result);
      } else {
        onDismissed$()(outcome.reason);
      }
    }
  };

  const requestDismiss = (reason: ModalDismissReason) => {
    if (!activeRef || (reason !== 'programmatic' && isUserDismissalDisabled(reason))) {
      return;
    }

    complete({ status: 'dismissed', reason });
  };

  const close = (result: TResult) => {
    complete({ status: 'closed', result });
  };

  const dismiss = (reason: ModalDismissReason = 'programmatic') => {
    requestDismiss(reason);
  };

  const api: ModalApi<TResult> = {
    open(prepare) {
      if (activeRef) {
        return activeRef.ref;
      }

      let resolveOutcome!: (outcome: ModalOutcome<TResult>) => void;
      const outcome = new Promise<ModalOutcome<TResult>>((resolve) => {
        resolveOutcome = resolve;
      });
      pendingHidden ??= promiseWithResolve();
      const ref: ModalRef<TResult> = {
        outcome,
        hidden: pendingHidden.promise,
        close(result) {
          if (activeRef?.ref === ref) {
            close(result);
          }
        },
        dismiss(reason) {
          if (activeRef?.ref === ref) {
            dismiss(reason);
          }
        }
      };
      activeRef = { ref, resolve: resolveOutcome };
      addModalRef(ref);

      try {
        prepare?.(ref);
        open$.set(true);
      } catch (error) {
        removeModalRef(ref);
        activeRef = undefined;
        open$.set(false);
        throw error;
      }
      return ref;
    },
    close,
    dismiss
  };

  const dialogDirective = browserDirective((dialog: HTMLDialogElement) => {
    // The transition runs an initial hide pass, so emit hidden only after a show transition has started.
    let shouldEmitHidden = false;
    const modalStackEntry = createModalStackEntry(dialog);
    const escapeStackEntry = createEscapeStackEntry(
      () => requestDismiss('escape'),
      () => [dialog]
    );
    const leaveModalStack = () => {
      modalStackEntry.leave();
      escapeStackEntry.leave();
    };
    const dialogTransition = createTransition({
      props: {
        animated: animated$,
        animatedOnInit: animated$,
        visible: open$,
        transition: (element, direction, animated, signal, context) => {
          if (direction === 'show') {
            shouldEmitHidden = true;
            if (!dialog.open) {
              dialog.showModal();
            }
            modalStackEntry.enter();
            escapeStackEntry.enter();
          }
          return dialogClassTransition(element, direction, animated, signal, context);
        },
        onShown: () => onShown$()(),
        onHidden: () => {
          // A cleanup callback can open a new cycle, which needs a fresh hidden promise.
          const hidden = pendingHidden;
          pendingHidden = undefined;
          dialog.close();
          leaveModalStack();
          if (shouldEmitHidden) {
            shouldEmitHidden = false;
            onHidden$()();
          }
          hidden?.resolve();
        }
      }
    });
    const dialogTransitionDirective = dialogTransition.directives.directive(dialog);

    const removeCancel = addEvent(dialog, 'cancel', (event) => {
      if (modalStackEntry.isTop()) {
        event.preventDefault();
        requestDismiss('escape');
      }
    });
    const removeClick = addEvent(dialog, 'click', (event) => {
      if (event.target === dialog && modalStackEntry.isTop()) {
        requestDismiss('backdrop');
      }
    });
    const removeClose = addEvent(dialog, 'close', () => {
      // The browser can deliver a queued close event after a new opening has started.
      if (dialog.open) {
        return;
      }
      leaveModalStack();
      if (open$()) {
        complete({ status: 'dismissed', reason: 'programmatic' });
      }
    });

    return {
      destroy() {
        dialogTransitionDirective?.destroy?.();
        removeCancel();
        removeClick();
        removeClose();
        dialog.classList.remove('df-modal-show');
        dialog.close();
        leaveModalStack();
        if (activeRef) {
          complete({ status: 'dismissed', reason: 'programmatic' });
        }
        pendingHidden?.resolve();
        pendingHidden = undefined;
      }
    };
  });

  return {
    ...stateStores<ModalState>({
      open$,
      headingId$,
      type$,
      role$,
      animated$,
      disableUserDismissal$,
      showCloseButton$,
      ...stateProps
    }),
    patch,
    directives: { dialogDirective },
    api
  };
};

/**
 * Creates a framework-agnostic modal widget with an optional typed result.
 *
 * @param config - Optional reactive or static modal configuration.
 * @returns A modal widget whose API and references use the configured result type.
 */
export const createModal: WidgetFactory<ModalWidget<unknown>, typeof createModalWidget> = createWidgetFactory(
  'modal',
  createModalWidget
);
