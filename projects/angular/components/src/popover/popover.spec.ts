import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi, type Mock } from 'vitest';
import { DfDropdown } from '../dropdown/dropdown';
import { DfDropdownToggle } from '../dropdown/dropdown-toggle';
import { DfModal, DfModalHeader } from '../modal/modal';
import { DfTooltip } from '../tooltip/tooltip';
import { DfPopover, DfPopoverBody, DfPopoverHeader, type DfPopoverPlacementArray } from './popover';
import { DfPopoverAnchor } from './popover-anchor';

const waitForMacrotask = () => new Promise<void>((resolve) => setTimeout(resolve));

@Component({
  template: `
    <button #trigger [dfPopover]="popover" [dfPopoverDisabled]="disabled()">Trigger</button>
    <df-popover #popover [placement]="placement()" [size]="size()" [container]="container()" [animated]="false">
      <ng-template>
        <df-popover-header>Popover heading</df-popover-header>
        <df-popover-body><strong>Projected content</strong></df-popover-body>
      </ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfPopoverHeader, DfPopoverBody]
})
class PopoverHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  readonly placement = signal<DfPopoverPlacementArray>('auto');
  readonly size = signal<'sm' | 'md' | 'lg'>('md');
  readonly container = signal<'body' | null>(null);
  readonly disabled = signal(false);
}

@Component({
  template: `
    <button #trigger [dfPopover]="popover">Trigger</button>
    <df-popover #popover id="info" [animated]="false">
      <ng-template><df-popover-header>Popover heading</df-popover-header></ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfPopoverHeader]
})
class PopoverStaticIdHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
}

@Component({
  template: `
    <button #trigger [dfPopover]="popover">Trigger</button>
    <df-popover #popover [id]="popoverId()" [animated]="false">
      <ng-template><df-popover-header [id]="headingId()">Popover heading</df-popover-header></ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfPopoverHeader]
})
class PopoverDynamicIdsHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  readonly popoverId = signal('popover-before');
  readonly headingId = signal<string | undefined>(undefined);
}

@Component({
  template: `
    <button #trigger [dfPopover]="popover">Trigger</button>
    <df-popover #popover [animated]="false">
      <ng-template><df-popover-header id="my-heading">Popover heading</df-popover-header></ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfPopoverHeader]
})
class PopoverStaticHeaderIdHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
}

@Component({
  template: `
    <input #target />
    <button #trigger [dfPopover]="popover">Trigger</button>
    <df-popover #popover [animated]="false" [trapFocus]="true" [positionTarget]="target">
      <ng-template>
        <button id="first">First</button>
        <button id="last">Last</button>
      </ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor]
})
class PopoverTrapFocusHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  readonly target = viewChild.required<ElementRef<HTMLInputElement>>('target');
}

const destroyed = vi.fn();

@Component({
  selector: 'df-popover-destroy-probe',
  template: '',
  standalone: true
})
class PopoverDestroyProbe {
  constructor() {
    inject(DestroyRef).onDestroy(destroyed);
  }
}

@Component({
  template: `
    <button [dfPopover]="popover">Trigger</button>
    <df-popover #popover [animated]="false">
      <ng-template
        ><df-popover-body><df-popover-destroy-probe /></df-popover-body
      ></ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfPopoverBody, PopoverDestroyProbe]
})
class PopoverLifecycleHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
}

@Component({
  template: `
    <button [dfPopover]="popover" [dfPopoverDisabled]="disabled()">Trigger</button>
    <df-popover #popover [(opened)]="opened" [animated]="false"><ng-template>Content</ng-template></df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor]
})
class PopoverDisabledHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly disabled = signal(false);
  readonly opened = signal(false);
}

@Component({
  template: `
    <button [dfPopover]="popover">Trigger</button>
    <df-popover #popover [(opened)]="opened" [animated]="animated()"><ng-template>Content</ng-template></df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor]
})
class PopoverApiHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly animated = signal(false);
  readonly opened = signal(false);
}

/**
 * Starts a transition and checks its promise before awaiting it: an animated transition is still pending
 * until transitionend, while a non-animated one resolves within a macrotask.
 */
async function expectTransition(
  start: () => Promise<void>,
  {
    fixture,
    animated,
    callback
  }: { fixture: ComponentFixture<PopoverApiHostComponent>; animated: boolean; callback: Mock }
) {
  const callsBefore = callback.mock.calls.length;
  let settled = false;
  const promise = start().then(() => {
    settled = true;
  });
  await fixture.whenStable();
  await waitForMacrotask();
  if (animated) {
    expect(settled).toBe(false);
    expect(callback).toHaveBeenCalledTimes(callsBefore);
    const window = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    window.dispatchEvent(new TransitionEvent('transitionend', { propertyName: 'opacity' }));
  } else {
    expect(settled).toBe(true);
  }
  await promise;
  expect(callback).toHaveBeenCalledTimes(callsBefore + 1);
}

const transitionCases = [
  { animatedInput: true, animated: undefined, expectAnimation: true },
  { animatedInput: false, animated: undefined, expectAnimation: false },
  { animatedInput: true, animated: false, expectAnimation: false },
  { animatedInput: false, animated: true, expectAnimation: true }
];

@Component({
  template: `
    <button #trigger dfTooltip="Tooltip" [dfPopover]="popover">Trigger</button>
    <df-popover #popover [animated]="false"><ng-template>Popover content</ng-template></df-popover>
  `,
  imports: [DfTooltip, DfPopover, DfPopoverAnchor]
})
class PopoverTooltipHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
}

@Component({
  template: `
    <button [dfPopover]="popover">Open popover</button>
    <df-popover #popover [animated]="false">
      <ng-template><button id="nested-tooltip" dfTooltip="Tooltip content">Tooltip</button></ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfTooltip]
})
class TooltipInPopoverHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
}

@Component({
  template: `
    <button [dfPopover]="first">First</button>
    <df-popover #first [animated]="false"><ng-template>First content</ng-template></df-popover>
    <button [dfPopover]="second">Second</button>
    <df-popover #second [animated]="false"><ng-template>Second content</ng-template></df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor]
})
class PopoverSiblingsHostComponent {
  readonly first = viewChild.required<DfPopover>('first');
  readonly second = viewChild.required<DfPopover>('second');
}

@Component({
  template: `
    <button [dfPopover]="popover">Open popover</button>
    <df-popover #popover [animated]="false">
      <ng-template>
        <button [dfDropdownToggle]="dropdown">Open menu</button>
        <df-dropdown #dropdown container="body">
          <button id="menu-content">Menu content</button>
        </df-dropdown>
      </ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfDropdown, DfDropdownToggle]
})
class PopoverDropdownHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
  readonly dropdown = viewChild(DfDropdown);
}

@Component({
  template: `
    <df-modal #modal [animated]="false">
      <ng-template>
        <button id="popover-trigger" [dfPopover]="popover">Open popover</button>
        <df-popover #popover [animated]="false"><ng-template>Popover content</ng-template></df-popover>
      </ng-template>
    </df-modal>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfModal]
})
class PopoverInModalHostComponent {
  readonly modal = viewChild.required(DfModal);
  readonly popover = viewChild.required<DfPopover>('popover');
}

@Component({
  template: `
    <button [dfPopover]="popover">Open popover</button>
    <df-popover #popover [animated]="false">
      <ng-template>
        <button id="open-modal" (click)="modal.open()">Open modal</button>
        <df-modal #modal [animated]="false"
          ><ng-template><df-modal-header>Nested modal</df-modal-header></ng-template></df-modal
        >
      </ng-template>
    </df-popover>
  `,
  imports: [DfPopover, DfPopoverAnchor, DfModal, DfModalHeader]
})
class ModalInPopoverHostComponent {
  readonly popover = viewChild.required<DfPopover>('popover');
}

const pressEscape = () =>
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));

describe('DfPopover', () => {
  afterEach(() => {
    document
      .querySelectorAll('df-popover-window, df-dropdown-window, df-tooltip-window')
      .forEach((element) => element.remove());
    vi.restoreAllMocks();
  });

  it.each(transitionCases)(
    'open/close/toggle($animated) with animated input $animatedInput: animation = $expectAnimation',
    async ({ animatedInput, animated, expectAnimation }) => {
      const style = document.head.appendChild(document.createElement('style'));
      // Long enough to never end before the pending check on a slow runner; expectTransition finishes it.
      style.textContent = '.df-popover.df-fade { transition: opacity 10s; }';
      const fixture = TestBed.createComponent(PopoverApiHostComponent);
      const component = fixture.componentInstance;
      component.animated.set(animatedInput);
      await fixture.whenStable();
      const popover = component.popover();
      const onShown = vi.fn();
      const onHidden = vi.fn();
      popover.shown.subscribe(onShown);
      popover.hidden.subscribe(onHidden);

      try {
        await expectTransition(() => popover.open(animated), {
          fixture,
          animated: expectAnimation,
          callback: onShown
        });
        expect(component.opened()).toBe(true);

        await expectTransition(() => popover.close(animated), {
          fixture,
          animated: expectAnimation,
          callback: onHidden
        });
        expect(component.opened()).toBe(false);
        await fixture.whenStable();

        await expectTransition(() => popover.toggle(animated), {
          fixture,
          animated: expectAnimation,
          callback: onShown
        });
        expect(component.opened()).toBe(true);

        await expectTransition(() => popover.toggle(animated), {
          fixture,
          animated: expectAnimation,
          callback: onHidden
        });
        expect(component.opened()).toBe(false);
        await fixture.whenStable();
        expect(fixture.nativeElement.querySelector('df-popover-window')).toBeNull();
      } finally {
        fixture.destroy();
        style.remove();
      }
    }
  );

  it('cycles focus with trapFocus and keeps the popover open on clicks inside its position target', async () => {
    const fixture = TestBed.createComponent(PopoverTrapFocusHostComponent);
    await fixture.whenStable();
    const { popover, target } = fixture.componentInstance;
    await popover().open();
    await fixture.whenStable();
    const window = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    const first = window.querySelector<HTMLButtonElement>('#first')!;
    const last = window.querySelector<HTMLButtonElement>('#last')!;

    last.focus();
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(first);
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(last);

    target().nativeElement.click();
    expect(popover().isOpen()).toBe(true);

    fixture.destroy();
  });

  it('renders its direct template, header/body components and accessible heading without an arrow', async () => {
    const fixture = TestBed.createComponent(PopoverHostComponent);
    await fixture.whenStable();
    fixture.componentInstance.trigger().nativeElement.click();
    await fixture.whenStable();

    const window = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    const header = window.querySelector('df-popover-header') as HTMLElement;

    expect(window.querySelector('df-popover-body')?.textContent?.trim()).toBe('Projected content');
    expect(header.textContent?.trim()).toBe('Popover heading');
    expect(header.getAttribute('role')).toBe('heading');
    expect(header.getAttribute('aria-level')).toBe('3');
    expect(window.getAttribute('aria-labelledby')).toBe(header.getAttribute('id'));
    expect(window.getAttribute('role')).toBe('dialog');
    expect(window.hasAttribute('aria-modal')).toBe(false);
    expect(window.querySelector('.df-popover-arrow, [class*="arrow"]')).toBeNull();
    expect(window.classList).toContain('df-popover');
    expect(window.classList).not.toContain('df-popover-md');
    expect(Array.from(window.classList).filter((name) => name.startsWith('df-popover'))).toEqual(['df-popover']);

    fixture.destroy();
  });

  it('omits aria-labelledby when the template has no popover header', async () => {
    const fixture = TestBed.createComponent(PopoverDisabledHostComponent);
    await fixture.whenStable();
    fixture.componentInstance.popover().open();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('df-popover-window')?.hasAttribute('aria-labelledby')).toBe(false);

    fixture.destroy();
  });

  it('creates template content on open and destroys it after close', async () => {
    destroyed.mockClear();
    const fixture = TestBed.createComponent(PopoverLifecycleHostComponent);
    await fixture.whenStable();
    const popover = fixture.componentInstance.popover();

    expect(fixture.nativeElement.querySelector('df-popover-destroy-probe')).toBeNull();
    popover.open();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('df-popover-destroy-probe')).not.toBeNull();

    popover.close();
    await vi.waitFor(() => expect(fixture.nativeElement.querySelector('df-popover-destroy-probe')).toBeNull());
    expect(destroyed).toHaveBeenCalledOnce();

    fixture.destroy();
  });

  it('updates the size class and renders inline after its trigger', async () => {
    const fixture = TestBed.createComponent(PopoverHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.size.set('sm');
    component.popover().open();
    await fixture.whenStable();

    let window = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    expect(window.classList).toContain('df-popover-sm');
    expect(Array.from(window.classList).filter((name) => name.startsWith('df-popover'))).toEqual([
      'df-popover',
      'df-popover-sm'
    ]);
    component.size.set('lg');
    await fixture.whenStable();
    window = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    expect(window.classList).toContain('df-popover-lg');
    expect(window.classList).not.toContain('df-popover-sm');
    expect(Array.from(window.classList).filter((name) => name.startsWith('df-popover'))).toEqual([
      'df-popover',
      'df-popover-lg'
    ]);
    expect(component.trigger().nativeElement.nextElementSibling).toBe(
      fixture.nativeElement.querySelector('df-popover')
    );

    fixture.destroy();
  });

  it('moves an open popover to the body when its container changes', async () => {
    const fixture = TestBed.createComponent(PopoverHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    const popoverHost = fixture.nativeElement.querySelector('df-popover') as HTMLElement;

    component.popover().open();
    await fixture.whenStable();

    const popoverWindow = popoverHost.querySelector('df-popover-window');
    expect(popoverWindow?.parentElement).toBe(popoverHost);

    component.container.set('body');
    await fixture.whenStable();

    expect(document.querySelector('body > df-popover-window')?.parentElement).toBe(document.body);
    expect(popoverHost.querySelector('df-popover-window')).toBeNull();
    expect(component.popover().isOpen()).toBe(true);
    fixture.destroy();
  });

  it('renders in body and inside an open dialog when container is body', async () => {
    const fixture = TestBed.createComponent(PopoverHostComponent);
    fixture.componentInstance.container.set('body');
    await fixture.whenStable();
    fixture.componentInstance.popover().open();
    await fixture.whenStable();
    expect(document.querySelector('body > df-popover-window')).not.toBeNull();
    fixture.destroy();

    const dialogFixture = TestBed.createComponent(PopoverInModalHostComponent);
    await dialogFixture.whenStable();
    const modalRef = dialogFixture.componentInstance.modal().open();
    await dialogFixture.whenStable();
    const popoverTrigger = document.querySelector('#popover-trigger') as HTMLButtonElement;
    popoverTrigger.click();
    await dialogFixture.whenStable();
    expect(document.querySelector('dialog df-popover-window')).not.toBeNull();
    pressEscape();
    await dialogFixture.whenStable();
    await vi.waitFor(() => expect(document.querySelector('dialog df-popover-window')).toBeNull());
    expect(dialogFixture.componentInstance.modal().isOpen()).toBe(true);
    modalRef.close();
    await modalRef.outcome;
    dialogFixture.destroy();
  });

  it('supports model binding, lifecycle outputs, and component methods', async () => {
    @Component({
      template: `
        <button [dfPopover]="popover">Trigger</button>
        <df-popover
          #popover
          [(opened)]="opened"
          (openedChange)="onOpenedChange()"
          (shown)="onShown()"
          (hidden)="onHidden()"
          [animated]="false"
        >
          <ng-template>Bound content</ng-template>
        </df-popover>
      `,
      imports: [DfPopover, DfPopoverAnchor]
    })
    class BindingHost {
      readonly popover = viewChild.required<DfPopover>('popover');
      opened = false;
      openedChangeCount = 0;
      shownCount = 0;
      hiddenCount = 0;

      onOpenedChange() {
        this.openedChangeCount++;
      }

      onShown() {
        this.shownCount++;
      }

      onHidden() {
        this.hiddenCount++;
      }
    }

    const fixture = TestBed.createComponent(BindingHost);
    await fixture.whenStable();
    const { popover } = fixture.componentInstance;

    expect(popover().isOpen()).toBe(false);
    popover().open();
    await fixture.whenStable();
    expect(fixture.componentInstance.opened).toBe(true);
    expect(fixture.componentInstance.openedChangeCount).toBe(1);
    await vi.waitFor(() => expect(fixture.componentInstance.shownCount).toBe(1));
    popover().toggle();
    await fixture.whenStable();
    expect(fixture.componentInstance.opened).toBe(false);
    expect(fixture.componentInstance.openedChangeCount).toBe(2);
    await vi.waitFor(() => expect(fixture.componentInstance.hiddenCount).toBe(1));

    popover().open();
    await fixture.whenStable();
    popover().close();
    await fixture.whenStable();
    await vi.waitFor(() => expect(fixture.componentInstance.hiddenCount).toBe(2));
    fixture.destroy();
  });

  it('keeps programmatic methods available while anchor interactions are disabled', async () => {
    const fixture = TestBed.createComponent(PopoverDisabledHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    const trigger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    component.disabled.set(true);
    await fixture.whenStable();

    trigger.click();
    await fixture.whenStable();
    expect(component.popover().isOpen()).toBe(false);

    component.popover().open();
    await fixture.whenStable();
    expect(component.popover().isOpen()).toBe(true);
    component.popover().toggle();
    await fixture.whenStable();
    expect(component.popover().isOpen()).toBe(false);
    component.popover().open();
    await fixture.whenStable();
    component.popover().close();
    await fixture.whenStable();
    component.opened.set(true);
    await fixture.whenStable();
    expect(component.popover().isOpen()).toBe(true);
    component.opened.set(false);
    await fixture.whenStable();
    expect(component.popover().isOpen()).toBe(false);

    fixture.destroy();
  });

  it('removes aria-haspopup from a disabled trigger and keeps aria-expanded and aria-controls only while open', async () => {
    const fixture = TestBed.createComponent(PopoverDisabledHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    const trigger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    const expectAria = async (aria: { haspopup: string | null; expanded: string | null; controls: boolean }) => {
      await fixture.whenStable();
      const window = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement | null;
      expect({
        haspopup: trigger.getAttribute('aria-haspopup'),
        expanded: trigger.getAttribute('aria-expanded'),
        controls: trigger.getAttribute('aria-controls')
      }).toEqual({ ...aria, controls: aria.controls ? window!.id : null });
    };

    await expectAria({ haspopup: 'dialog', expanded: 'false', controls: false });
    component.disabled.set(true);
    await expectAria({ haspopup: null, expanded: null, controls: false });

    component.opened.set(true);
    await expectAria({ haspopup: null, expanded: 'true', controls: true });
    component.disabled.set(false);
    await expectAria({ haspopup: 'dialog', expanded: 'true', controls: true });
    component.disabled.set(true);
    await expectAria({ haspopup: null, expanded: 'true', controls: true });

    component.popover().close();
    await vi.waitFor(() => expect(fixture.nativeElement.querySelector('df-popover-window')).toBeNull());
    await expectAria({ haspopup: null, expanded: null, controls: false });
    component.disabled.set(false);
    await expectAria({ haspopup: 'dialog', expanded: 'false', controls: false });

    fixture.destroy();
  });

  it('does not add aria-describedby next to a co-located tooltip', async () => {
    const fixture = TestBed.createComponent(PopoverTooltipHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    const trigger = component.trigger().nativeElement;
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 250));
    component.popover().open();
    await fixture.whenStable();

    const tooltipId = document.querySelector('df-tooltip-window')?.getAttribute('id');
    expect(tooltipId).toBeTruthy();
    expect(trigger.getAttribute('aria-describedby')).toBe(tooltipId);

    fixture.destroy();
  });

  it('closes a previously open popover when a sibling opens and Escape closes the latest only', async () => {
    const fixture = TestBed.createComponent(PopoverSiblingsHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.first().open();
    await fixture.whenStable();
    expect(component.first().isOpen()).toBe(true);

    (fixture.nativeElement.querySelectorAll('button')[1] as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(component.first().isOpen()).toBe(false);
    expect(component.second().isOpen()).toBe(true);

    component.first().open();
    await fixture.whenStable();
    expect(component.first().isOpen()).toBe(true);
    expect(component.second().isOpen()).toBe(false);

    component.second().open();
    await fixture.whenStable();
    expect(component.first().isOpen()).toBe(false);

    pressEscape();
    await fixture.whenStable();
    expect(component.first().isOpen()).toBe(false);
    expect(component.second().isOpen()).toBe(false);

    fixture.destroy();
  });

  it('closes a popover inside a modal before closing the modal', async () => {
    const fixture = TestBed.createComponent(PopoverInModalHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.modal().open();
    await fixture.whenStable();

    (fixture.nativeElement.querySelector('#popover-trigger') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(component.popover().isOpen()).toBe(true);
    expect(document.querySelector('dialog')?.open).toBe(true);

    pressEscape();
    await fixture.whenStable();
    expect(component.popover().isOpen()).toBe(false);
    expect(document.querySelector('dialog')?.open).toBe(true);

    fixture.destroy();
  });

  it('closes a tooltip inside the popover before the popover', async () => {
    const fixture = TestBed.createComponent(TooltipInPopoverHostComponent);
    await fixture.whenStable();
    const popover = fixture.componentInstance.popover();
    popover.open();
    await fixture.whenStable();
    const trigger = fixture.nativeElement.querySelector('#nested-tooltip') as HTMLButtonElement;
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    await vi.waitFor(() => expect(document.querySelector('df-tooltip-window')).not.toBeNull());

    pressEscape();
    await fixture.whenStable();
    await vi.waitFor(() => expect(document.querySelector('df-tooltip-window')).toBeNull());
    expect(popover.isOpen()).toBe(true);

    fixture.destroy();
  });

  it('closes an open modal before its containing popover', async () => {
    const fixture = TestBed.createComponent(ModalInPopoverHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.popover().open();
    await fixture.whenStable();
    const modalTrigger = fixture.nativeElement.querySelector('#open-modal') as HTMLButtonElement;
    modalTrigger.focus();
    modalTrigger.click();
    await fixture.whenStable();
    expect(document.querySelector('dialog')?.open).toBe(true);

    pressEscape();
    await fixture.whenStable();
    expect(document.querySelector('dialog')?.open).toBe(false);
    expect(component.popover().isOpen()).toBe(true);

    fixture.destroy();
  });

  it('closes a body-container dropdown before the containing popover and treats its content as inside', async () => {
    const fixture = TestBed.createComponent(PopoverDropdownHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.popover().open();
    await fixture.whenStable();
    component.dropdown()?.open();
    await fixture.whenStable();

    (document.querySelector('#menu-content') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(component.popover().isOpen()).toBe(true);

    pressEscape();
    await fixture.whenStable();
    expect(component.dropdown()?.isOpen()).toBe(false);
    expect(component.popover().isOpen()).toBe(true);

    fixture.destroy();
  });

  it('uses a static popover id for the window and heading without leaving it on the host', async () => {
    const fixture = TestBed.createComponent(PopoverStaticIdHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.popover().open();
    await fixture.whenStable();

    const host = fixture.nativeElement.querySelector('df-popover') as HTMLElement;
    const popoverWindow = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    const heading = fixture.nativeElement.querySelector('df-popover-header') as HTMLElement;

    expect(host.hasAttribute('id')).toBe(false);
    expect(popoverWindow.id).toBe('info');
    expect(component.trigger().nativeElement.getAttribute('aria-controls')).toBe('info');
    expect(heading.id).toMatch(/^dfId-\d+$/);
    expect(heading.id).not.toBe('info');
    expect(popoverWindow.getAttribute('aria-labelledby')).toBe(heading.id);

    fixture.destroy();
  });

  it('updates the window id while preserving the generated heading id', async () => {
    const fixture = TestBed.createComponent(PopoverDynamicIdsHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.popover().open();
    await fixture.whenStable();
    component.popoverId.set('popover-after');
    await fixture.whenStable();

    const popoverWindow = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    const heading = fixture.nativeElement.querySelector('df-popover-header') as HTMLElement;
    const headingId = heading.id;

    expect(headingId).toMatch(/^dfId-\d+$/);
    expect(headingId).not.toBe('popover-before');

    expect(popoverWindow.id).toBe('popover-after');
    expect(component.trigger().nativeElement.getAttribute('aria-controls')).toBe('popover-after');
    expect(heading.id).toBe(headingId);
    expect(popoverWindow.getAttribute('aria-labelledby')).toBe(headingId);

    fixture.destroy();
  });

  it('uses a static header id for the heading and window label', async () => {
    const fixture = TestBed.createComponent(PopoverStaticHeaderIdHostComponent);
    await fixture.whenStable();
    fixture.componentInstance.popover().open();
    await fixture.whenStable();

    const popoverWindow = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    const heading = fixture.nativeElement.querySelector('df-popover-header') as HTMLElement;

    expect(heading.id).toBe('my-heading');
    expect(popoverWindow.getAttribute('aria-labelledby')).toBe('my-heading');

    fixture.destroy();
  });

  it('updates the window label when the bound header id changes', async () => {
    const fixture = TestBed.createComponent(PopoverDynamicIdsHostComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.popover().open();
    await fixture.whenStable();
    component.headingId.set('heading-before');
    await fixture.whenStable();

    const popoverWindow = fixture.nativeElement.querySelector('df-popover-window') as HTMLElement;
    const heading = fixture.nativeElement.querySelector('df-popover-header') as HTMLElement;
    expect(heading.id).toBe('heading-before');
    expect(popoverWindow.getAttribute('aria-labelledby')).toBe('heading-before');

    component.headingId.set('heading-after');
    await fixture.whenStable();
    expect(heading.id).toBe('heading-after');
    expect(popoverWindow.getAttribute('aria-labelledby')).toBe('heading-after');

    fixture.destroy();
  });
});
