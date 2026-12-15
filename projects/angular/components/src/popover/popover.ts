import { computed as computedStore, writable } from '@amadeus-it-group/tansu';
import { NgTemplateOutlet } from '@angular/common';
import {
  ApplicationRef,
  booleanAttribute,
  Component,
  contentChild,
  createComponent,
  DOCUMENT,
  effect,
  ElementRef,
  EnvironmentInjector,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  TemplateRef,
  untracked,
  ViewEncapsulation
} from '@angular/core';
import {
  AgnosWidgetDirective,
  callWidgetFactory,
  useDirectiveForElement,
  useDirectiveForHost
} from '@design-factory/angular/internals';
import type { AngularWidget } from '@design-factory/angular/internals';
import { createPopover, type PopoverSize, type PopoverWidget } from '@design-factory/core/components/popover';
import { resolveOverlayContainer } from '@design-factory/core/services/overlayContainer';
import type { PlacementWithShortcuts } from '@design-factory/core/services/positioning';

/**
 * Valid placement values for the popover.
 * @since 22.1
 */
export type DfPopoverPlacement = PlacementWithShortcuts;

/**
 * Accepted value for the popover `placement` input.
 *
 * Either an array of placements or a space-separated string of placements, in order of preference.
 * The first placement that fits the viewport will be used.
 *
 * @since 22.1
 */
export type DfPopoverPlacementArray = DfPopoverPlacement[] | `${DfPopoverPlacement}${string}`;

/**
 * Available popover sizes.
 * @since 22.1
 */
export type DfPopoverSize = PopoverSize;

/**
 * Internal component that renders the popover window.
 * @internal
 */
@Component({
  selector: 'df-popover-window',
  imports: [NgTemplateOutlet],
  template: `<ng-container *ngTemplateOutlet="content()" />`,
  host: {
    class: 'df-popover',
    '[class.df-popover-sm]': "widget().state.size() === 'sm'",
    '[class.df-popover-lg]': "widget().state.size() === 'lg'"
  }
})
class DfPopoverWindow {
  readonly widget = input.required<AngularWidget<PopoverWidget>>();
  readonly content = input.required<TemplateRef<unknown>>();
}

/**
 * A semantic heading for the popover window.
 * @since 22.1
 */
@Component({
  selector: 'df-popover-header',
  template: '<ng-content />',
  host: { class: 'df-popover-header', role: 'heading', 'aria-level': '3' }
})
export class DfPopoverHeader {
  /**
   * Id of the popover heading.
   * @defaultValue `'dfId-[number]'`
   */
  readonly id = input<string>();

  constructor() {
    const popover = inject(DfPopover);
    effect((onCleanup) => {
      popover['headerId$'].set(this.id() ?? '');
      onCleanup(() => popover['headerId$'].set(''));
    });
    useDirectiveForHost(popover['directives'].headingDirective);
  }
}

/**
 * Body content for the popover window.
 * @since 22.1
 */
@Component({
  selector: 'df-popover-body',
  template: '<ng-content />',
  host: { class: 'df-popover-body' }
})
export class DfPopoverBody {}

/**
 * A component that owns rich content displayed beside a focusable trigger.
 * @since 22.1
 */
@Component({
  selector: 'df-popover',
  styles: "@use '@design-factory/components-styles/popover';",
  encapsulation: ViewEncapsulation.None,
  template: '',
  host: { '[attr.id]': 'null' }
})
export class DfPopover extends AgnosWidgetDirective<PopoverWidget> {
  /**
   * Id of the popover window.
   * @defaultValue `'dfId-[number]'`
   */
  readonly id = input<string>();

  /**
   * Placement preferences for the popover.
   * @defaultValue `'auto'`
   */
  readonly placement = input<DfPopoverPlacementArray>('auto');

  /**
   * Element that contains the popover window.
   * @defaultValue `null`
   */
  readonly container = input<'body' | null>(null);

  /**
   * Visual size of the popover.
   * @defaultValue `'md'`
   */
  readonly size = input<DfPopoverSize>('md');

  /**
   * Whether showing and hiding the popover should be animated.
   * @defaultValue `true`
   */
  readonly animated = input(true, { transform: booleanAttribute });

  /**
   * Whether Tab and Shift+Tab cycle inside the popover instead of leaving it.
   * @defaultValue `false`
   * @since 23.0
   */
  readonly trapFocus = input(false, { transform: booleanAttribute });

  /**
   * Element used to position the popover instead of its anchor. Clicks inside it do not close the popover.
   * @defaultValue `undefined`
   * @since 23.0
   */
  readonly positionTarget = input<HTMLElement>();

  /**
   * Whether the popover is open.
   * @defaultValue `false`
   */
  readonly opened = model(false);

  /**
   * Emits after the popover is shown.
   */
  readonly shown = output<void>();

  /**
   * Emits after the popover is hidden.
   */
  readonly hidden = output<void>();

  protected readonly anchorElement = signal<HTMLElement | undefined>(undefined);
  /** Element that opens the popover through the API, used instead of an anchor. */
  protected readonly triggerElement = signal<HTMLElement | undefined>(undefined);
  protected readonly anchorDisabled$: ReturnType<typeof writable<boolean>>;
  protected readonly headerId$: ReturnType<typeof writable<string>>;
  protected readonly content = contentChild.required(TemplateRef, { descendants: false });

  constructor() {
    const anchorDisabled$ = writable(false);
    const headerId$ = writable('');
    super(
      callWidgetFactory(createPopover, {
        defaultConfig: computedStore(() => ({
          disabled: anchorDisabled$(),
          headingId: headerId$()
        })),
        events: {
          onOpenedChange: (opened) => this.opened.set(opened),
          onShown: () => this.shown.emit(),
          onHidden: () => this.hidden.emit()
        }
      })
    );
    this.anchorDisabled$ = anchorDisabled$;
    this.headerId$ = headerId$;

    useDirectiveForElement(this.anchorElement, this.directives.anchorDirective);
    useDirectiveForElement(this.triggerElement, this.directives.triggerDirective);
    useDirectiveForElement(this.positionTarget, this.directives.positionTargetDirective);

    const applicationRef = inject(ApplicationRef);
    const document = inject(DOCUMENT);
    const elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    const elementInjector = inject(Injector);
    const environmentInjector = inject(EnvironmentInjector);
    effect((onCleanup) => {
      if (!this.state.hidden()) {
        const container = this.container();
        untracked(() => {
          const hostElement = document.createElement('df-popover-window');
          const parent =
            container === 'body'
              ? resolveOverlayContainer(
                  this.anchorElement() ?? this.triggerElement() ?? elementRef.nativeElement,
                  document.body
                )
              : elementRef.nativeElement;
          parent.appendChild(hostElement);
          const popoverWindow = createComponent(DfPopoverWindow, {
            hostElement,
            elementInjector,
            environmentInjector
          });
          popoverWindow.setInput('widget', this._agnosWidget);
          popoverWindow.setInput('content', this.content());
          useDirectiveForElement(hostElement, this.directives.windowDirective, popoverWindow.injector);
          applicationRef.attachView(popoverWindow.hostView);
          popoverWindow.changeDetectorRef.detectChanges();
          onCleanup(() => {
            applicationRef.detachView(popoverWindow.hostView);
            popoverWindow.destroy();
            hostElement.remove();
          });
        });
      }
    });
  }

  /**
   * Opens the popover.
   *
   * @param animated - whether the transition should be animated. If omitted, the component `animated` input is used.
   * @returns A promise that resolves once the opening transition has finished.
   */
  open(animated?: boolean): Promise<void> {
    return this.api.open(animated);
  }

  /**
   * Closes the popover.
   *
   * @param animated - whether the transition should be animated. If omitted, the component `animated` input is used.
   * @returns A promise that resolves once the closing transition has finished.
   */
  close(animated?: boolean): Promise<void> {
    return this.api.close(animated);
  }

  /**
   * Opens or closes the popover.
   *
   * @param animated - whether the transition should be animated. If omitted, the component `animated` input is used.
   * @returns A promise that resolves once the opening or closing transition has finished.
   */
  toggle(animated?: boolean): Promise<void> {
    return this.api.toggle(animated);
  }

  /**
   * Returns whether the popover is open.
   */
  isOpen(): boolean {
    return this.state.opened();
  }
}
