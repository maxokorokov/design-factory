import { computed, derived, readable, writable } from '@amadeus-it-group/tansu';
import { createEscapeStackDirective } from '../../services/escapeStack';
import {
  autoPlacements,
  createPositioning,
  typePlacementWithShortcutsArray,
  type Placement,
  type PlacementWithShortcuts
} from '../../services/positioning';
import { createTransition } from '../../services/transitions/baseTransitions';
import { fadeTransition } from '../../services/transitions/simpleClassTransition';
import type { ConfigValidator, Directive, PropsConfig, SSRHTMLElement, Widget, WidgetFactory } from '../../types';
import {
  browserDirective,
  createAttributesDirective,
  createBrowserStoreDirective,
  directiveSubscribe,
  mergeDirectives
} from '../../utils/directive';
import { noop } from '../../utils/func';
import { addEvent, isLogicallyInside } from '../../utils/internal/dom';
import { findNextTabbableElementOutside, getTabbableElements } from '../../utils/internal/isFocusable';
import { addAnchoredTabOrder } from '../../utils/internal/tabOrder';
import { idWithDefault, stateStores, writablesForProps } from '../../utils/stores';
import { createWidgetFactory } from '../../utils/widget';
import { createTypeEnum, typeBoolean, typeFunction, typeString } from '../../utils/writables';

let currentOpenPopoverClose: (() => void) | undefined;

export type PopoverPlacement = PlacementWithShortcuts;
export type PopoverSize = 'sm' | 'md' | 'lg';

/**
 * Common props and state for the Popover component.
 */
interface PopoverCommonPropsAndState {
  /**
   * Id of the popover window. A generated id is used when empty.
   */
  id: string;

  /**
   * Id of the popover heading. A generated id is used when empty.
   */
  headingId: string;

  /**
   * If `true` the popover is open.
   */
  opened: boolean;

  /**
   * Preferred placements for the popover.
   */
  placement: Placement[];

  /**
   * Element that contains the popover window.
   */
  container: 'body' | null;

  /**
   * Size of the popover.
   */
  size: PopoverSize;

  /**
   * Whether clicks on the anchor are disabled. The anchor then has no `aria-haspopup`, and has `aria-expanded` and
   * `aria-controls` only while the popover is opened through the API.
   */
  disabled: boolean;

  /**
   * Whether showing and hiding the popover should be animated.
   */
  animated: boolean;

  /**
   * Whether Tab and Shift+Tab cycle inside the popover window instead of leaving it.
   */
  trapFocus: boolean;
}

/**
 * Properties accepted by the popover widget.
 */
export interface PopoverProps extends PopoverCommonPropsAndState {
  onOpenedChange: (opened: boolean) => void;
  onShown: () => void;
  onHidden: () => void;
}

/**
 * Reactive state exposed by the popover widget.
 */
export interface PopoverState extends PopoverCommonPropsAndState {
  visible: boolean;
  hidden: boolean;
}

/**
 * Imperative operations supported by the popover widget.
 */
export interface PopoverApi {
  /**
   * Opens the popover.
   *
   * @param animated - whether the transition should be animated. If omitted, the `animated` prop is used.
   * @returns A promise that resolves once the opening transition has finished.
   */
  open(animated?: boolean): Promise<void>;

  /**
   * Closes the popover.
   *
   * @param animated - whether the transition should be animated. If omitted, the `animated` prop is used.
   * @returns A promise that resolves once the closing transition has finished.
   */
  close(animated?: boolean): Promise<void>;

  /**
   * Opens or closes the popover.
   *
   * @param animated - whether the transition should be animated. If omitted, the `animated` prop is used.
   * @returns A promise that resolves once the opening or closing transition has finished.
   */
  toggle(animated?: boolean): Promise<void>;
}

/**
 * DOM directives provided by the popover widget.
 */
export interface PopoverDirectives {
  /**
   * Element that toggles the popover on click. It is also the trigger and, without position target, the positioning reference.
   */
  anchorDirective: Directive<void, SSRHTMLElement>;
  /**
   * Element that opens the popover through the API: it receives the ARIA attributes, focus on close, and is the positioning
   * reference without position target. Use either `anchorDirective` or `triggerDirective`, not both.
   */
  triggerDirective: Directive<void, SSRHTMLElement>;
  /**
   * Element used as positioning reference instead of the anchor or trigger. Clicks inside it do not close the popover.
   */
  positionTargetDirective: Directive<void, SSRHTMLElement>;
  windowDirective: Directive<void, SSRHTMLElement>;
  headingDirective: Directive<void, SSRHTMLElement>;
}

export type PopoverWidget = Widget<PopoverProps, PopoverState, PopoverApi, PopoverDirectives>;

const defaultPopoverConfig: PopoverProps = {
  id: '',
  headingId: '',
  opened: false,
  onOpenedChange: noop,
  onShown: noop,
  onHidden: noop,
  placement: autoPlacements,
  container: null,
  size: 'md',
  disabled: false,
  animated: true,
  trapFocus: false
};

const popoverConfigValidator: ConfigValidator<PopoverProps> = {
  id: typeString,
  headingId: typeString,
  opened: typeBoolean,
  onOpenedChange: typeFunction,
  onShown: typeFunction,
  onHidden: typeFunction,
  placement: typePlacementWithShortcutsArray,
  container: createTypeEnum<'body' | null>(['body', null]),
  size: createTypeEnum<PopoverSize>(['sm', 'md', 'lg']),
  disabled: typeBoolean,
  animated: typeBoolean,
  trapFocus: typeBoolean
};

/**
 * Creates a PopoverWidget with the given configuration.
 * @param config - Optional popover configuration.
 * @returns A PopoverWidget.
 */
export const createPopover: WidgetFactory<PopoverWidget> = createWidgetFactory(
  'popover',
  (config?: PropsConfig<PopoverProps>): PopoverWidget => {
    const [
      {
        opened$: initialOpened$,
        onOpenedChange$,
        onShown$,
        onHidden$,
        placement$,
        container$,
        size$,
        disabled$,
        animated$,
        trapFocus$,
        id$: dirtyId$,
        headingId$: dirtyHeadingId$,
        ...stateProps
      },
      patch
    ] = writablesForProps(defaultPopoverConfig, config, popoverConfigValidator);

    const positioning = createPositioning({
      props: {
        placement: placement$,
        strategy: 'absolute'
      }
    });
    const transition = createTransition({
      props: {
        transition: fadeTransition,
        visible: initialOpened$,
        animated: animated$,
        animatedOnInit: animated$,
        onVisibleChange: onOpenedChange$,
        onShown: () => onShown$()(),
        onHidden: () => onHidden$()()
      }
    });
    const visible$ = transition.stores.visible$;
    const id$ = idWithDefault(dirtyId$);
    const headingId$ = idWithDefault(dirtyHeadingId$);

    const { directive: triggerElementDirective, element$: triggerElement$ } = createBrowserStoreDirective();
    const { directive: positionTargetElementDirective, element$: positionTargetElement$ } =
      createBrowserStoreDirective();
    let windowElement: HTMLElement | undefined;
    const hasHeading$ = writable(false);

    const positionReferenceSubscription$ = derived(
      computed(() => positionTargetElement$() ?? triggerElement$()),
      (element, set) => {
        const instance = element ? positioning.directives.referenceDirective(element) : undefined;
        set(undefined);
        return () => instance?.destroy?.();
      },
      undefined
    );

    const close = (animated?: boolean, restoreOnBody = false): Promise<void> => {
      const referenceElement = triggerElement$();
      const activeElement = typeof document === 'undefined' ? null : document.activeElement;
      const focusWasInside = !!windowElement && !!activeElement && windowElement.contains(activeElement);
      const focusIsOnBody =
        restoreOnBody && typeof document !== 'undefined' && (!activeElement || activeElement === document.body);
      const shouldRestoreFocus = !!referenceElement && (focusWasInside || focusIsOnBody);
      const promise = transition.api.hide(animated);
      if (shouldRestoreFocus) {
        referenceElement?.focus();
      }
      return promise;
    };
    const toggle = (animated?: boolean) => (visible$() ? close(animated) : transition.api.show(animated));

    const singleOpenSubscription$ = readable(undefined, {
      onUse() {
        const closeCurrentPopover = () => void transition.api.hide();
        const update = () => {
          if (visible$()) {
            if (currentOpenPopoverClose !== closeCurrentPopover) {
              currentOpenPopoverClose?.();
              currentOpenPopoverClose = closeCurrentPopover;
            }
          } else if (currentOpenPopoverClose === closeCurrentPopover) {
            currentOpenPopoverClose = undefined;
          }
        };
        const unsubscribeOpened = visible$.subscribe(update);
        return () => {
          unsubscribeOpened();
          if (currentOpenPopoverClose === closeCurrentPopover) {
            currentOpenPopoverClose = undefined;
          }
        };
      }
    });

    const windowElementDirective = browserDirective((element: HTMLElement) => {
      windowElement = element;
      const removeClickListener = addEvent(
        document.documentElement,
        'click',
        (event: MouseEvent) => {
          if (visible$() && !isLogicallyInside(event, [triggerElement$(), positionTargetElement$(), windowElement])) {
            void close(undefined, true);
          }
        },
        { capture: true }
      );
      const removeTabOrderEvent = addAnchoredTabOrder({
        isActive: visible$,
        anchor: triggerElement$,
        content: () => windowElement,
        focusLast: () => {
          const last = windowElement && getTabbableElements(windowElement).at(-1);
          if (!last) {
            return false;
          }
          last.focus();
          return true;
        }
      });
      return {
        destroy() {
          removeClickListener();
          removeTabOrderEvent();
          if (windowElement === element) {
            windowElement = undefined;
          }
        }
      };
    });

    const headingDirective = mergeDirectives(
      createAttributesDirective(() => ({
        attributes: {
          id: headingId$
        }
      })),
      browserDirective(() => {
        hasHeading$.set(true);
        return {
          destroy() {
            hasHeading$.set(false);
          }
        };
      })
    );

    const referenceEventsDirective = createAttributesDirective(() => ({
      attributes: {
        'aria-haspopup': computed(() => (disabled$() ? undefined : 'dialog')),
        'aria-expanded': computed(() => (visible$() ? 'true' : disabled$() ? undefined : 'false')),
        'aria-controls': computed(() => (!transition.stores.hidden$() ? id$() : undefined))
      },
      events: {
        keydown: (event) => {
          const keyboardEvent = event;
          if (
            keyboardEvent.defaultPrevented ||
            keyboardEvent.key !== 'Tab' ||
            keyboardEvent.shiftKey ||
            !visible$() ||
            !windowElement
          ) {
            return;
          }
          const tabbableElements = getTabbableElements(windowElement);
          const first = tabbableElements[0];
          if (first) {
            keyboardEvent.preventDefault();
            first.focus();
          }
        }
      }
    }));

    const anchorClickDirective = createAttributesDirective(() => ({
      events: {
        click: () => {
          if (!disabled$()) {
            void toggle();
          }
        }
      }
    }));

    const windowEventsDirective = createAttributesDirective(() => ({
      attributes: {
        id: id$,
        role: readable('dialog'),
        'aria-labelledby': computed(() => (hasHeading$() ? headingId$() : undefined))
      },
      events: {
        keydown: (event) => {
          const keyboardEvent = event;
          const referenceElement = triggerElement$();
          if (keyboardEvent.defaultPrevented || keyboardEvent.key !== 'Tab' || !windowElement) {
            return;
          }
          const tabbableElements = getTabbableElements(windowElement);
          if (trapFocus$()) {
            const first = tabbableElements[0];
            const last = tabbableElements.at(-1);
            if (!first || !last) {
              keyboardEvent.preventDefault();
            } else if (keyboardEvent.shiftKey && keyboardEvent.target === first) {
              keyboardEvent.preventDefault();
              last.focus();
            } else if (!keyboardEvent.shiftKey && keyboardEvent.target === last) {
              keyboardEvent.preventDefault();
              first.focus();
            }
            return;
          }
          if (!tabbableElements.length || !referenceElement) {
            return;
          }
          if (keyboardEvent.shiftKey && keyboardEvent.target === tabbableElements[0]) {
            keyboardEvent.preventDefault();
            referenceElement.focus();
          } else if (!keyboardEvent.shiftKey && keyboardEvent.target === tabbableElements.at(-1)) {
            const next = findNextTabbableElementOutside(referenceElement, windowElement);
            if (next) {
              keyboardEvent.preventDefault();
              next.focus();
            }
          }
        }
      }
    }));

    const triggerDirective = mergeDirectives(
      triggerElementDirective,
      directiveSubscribe(positionReferenceSubscription$),
      directiveSubscribe(singleOpenSubscription$),
      referenceEventsDirective
    );

    return {
      ...stateStores<PopoverState>({
        opened$: visible$,
        ...stateProps,
        id$,
        headingId$,
        placement$,
        container$,
        size$,
        disabled$,
        animated$,
        trapFocus$,
        visible$: transition.stores.visible$,
        hidden$: transition.stores.hidden$
      }),
      patch,
      api: {
        open: (animated) => transition.api.show(animated),
        close: (animated) => close(animated),
        toggle
      },
      directives: {
        anchorDirective: mergeDirectives(triggerDirective, anchorClickDirective),
        triggerDirective,
        positionTargetDirective: mergeDirectives(
          positionTargetElementDirective,
          directiveSubscribe(positionReferenceSubscription$)
        ),
        windowDirective: mergeDirectives(
          positioning.directives.floatingDirective,
          transition.directives.directive,
          createEscapeStackDirective(visible$, () => void close(undefined, true)),
          windowElementDirective,
          windowEventsDirective
        ),
        headingDirective
      }
    };
  }
);
