import { afterEach, describe, expect, test, vi, type Mock } from 'vitest';
import type { PropsConfig } from '../../types';
import { createDropdown } from '../dropdown/dropdown';
import { createPopover, type PopoverProps } from './popover';

const waitForNextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const waitForMacrotask = () => new Promise<void>((resolve) => setTimeout(resolve));

/**
 * Starts a transition and checks its promise before awaiting it: an animated transition is still pending
 * after a frame, a non-animated one has already resolved after a macrotask.
 */
async function expectTransition(
  start: () => Promise<void>,
  { animated, callback }: { animated: boolean; callback: Mock }
) {
  const callsBefore = callback.mock.calls.length;
  let settled = false;
  const promise = start().then(() => {
    settled = true;
  });
  if (animated) {
    await waitForNextFrame();
    expect(settled).toBe(false);
    expect(callback).toHaveBeenCalledTimes(callsBefore);
  } else {
    await waitForMacrotask();
    expect(settled).toBe(true);
  }
  await promise;
  expect(callback).toHaveBeenCalledTimes(callsBefore + 1);
}

const transitionCases = [
  { animatedProp: true, animated: undefined, expectAnimation: true },
  { animatedProp: false, animated: undefined, expectAnimation: false },
  { animatedProp: true, animated: false, expectAnimation: false },
  { animatedProp: false, animated: true, expectAnimation: true }
];

describe('Popover', () => {
  function initTest(
    popoverProps?: PropsConfig<PopoverProps>,
    options: {
      existingDescription?: string;
      withHeading?: boolean;
    } = {}
  ) {
    const popover = createPopover(popoverProps);
    const referenceElement = document.createElement('button');
    const windowElement = document.createElement('div');
    const headingElement = document.createElement('div');
    if (options.existingDescription) {
      referenceElement.setAttribute('aria-describedby', options.existingDescription);
    }
    document.body.append(referenceElement, windowElement);
    const anchorDirectiveInstance = popover.directives.anchorDirective(referenceElement);
    const windowDirectiveInstance = popover.directives.windowDirective(windowElement);
    let headingDirectiveInstance = options.withHeading
      ? popover.directives.headingDirective(headingElement)
      : undefined;
    const detachHeading = () => {
      headingDirectiveInstance?.destroy?.();
      headingDirectiveInstance = undefined;
    };

    return {
      popover,
      referenceElement,
      windowElement,
      headingElement,
      detachHeading,
      destroy() {
        detachHeading();
        windowDirectiveInstance?.destroy?.();
        anchorDirectiveInstance?.destroy?.();
        referenceElement.remove();
        windowElement.remove();
        headingElement.remove();
      }
    };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  test('uses the documented defaults', () => {
    const popover = createPopover();

    expect(popover.state$()).toMatchObject({
      opened: false,
      placement: expect.arrayContaining(['top', 'bottom']),
      container: null,
      size: 'md',
      disabled: false,
      animated: true,
      visible: false,
      hidden: true
    });
  });

  test('shows immediately on the first opening when animation is disabled', async () => {
    vi.useFakeTimers();
    const onShown = vi.fn();
    const popover = createPopover({ props: { animated: false, onShown } });
    const referenceElement = document.createElement('button');
    const windowElement = document.createElement('div');
    windowElement.style.transition = 'opacity 1s';
    document.body.append(referenceElement, windowElement);
    const anchorDirectiveInstance = popover.directives.anchorDirective(referenceElement);

    const opening = popover.api.open();
    const windowDirectiveInstance = popover.directives.windowDirective(windowElement);
    try {
      await opening;
      expect(onShown).toHaveBeenCalledOnce();
      expect(popover.state$().visible).toBe(true);
      expect(popover.state$().hidden).toBe(false);
    } finally {
      windowDirectiveInstance?.destroy?.();
      anchorDirectiveInstance?.destroy?.();
      referenceElement.remove();
      windowElement.remove();
    }
  });

  test('open resolves after the popover is shown', async () => {
    const onShown = vi.fn();
    const onOpenedChange = vi.fn();
    const { popover, destroy } = initTest({ props: { animated: false, onShown, onOpenedChange } });

    try {
      await popover.api.open();

      expect(onShown).toHaveBeenCalledOnce();
      expect(onOpenedChange).toHaveBeenCalledWith(true);
      expect(popover.state$().hidden).toBe(false);
    } finally {
      destroy();
    }
  });

  test('close resolves after the popover is hidden', async () => {
    const onHidden = vi.fn();
    const onOpenedChange = vi.fn();
    const { popover, destroy } = initTest({ props: { animated: false, onHidden, onOpenedChange } });

    try {
      await popover.api.open();
      await popover.api.close();

      expect(onHidden).toHaveBeenCalledOnce();
      expect(onOpenedChange.mock.calls).toEqual([[true], [false]]);
      expect(popover.state$().hidden).toBe(true);
    } finally {
      destroy();
    }
  });

  test.each(transitionCases)(
    'open/close/toggle($animated) with animated prop $animatedProp: animation = $expectAnimation',
    async ({ animatedProp, animated, expectAnimation }) => {
      const style = document.head.appendChild(document.createElement('style'));
      style.textContent = '.df-fade { transition: opacity 200ms; } .df-fade:not(.df-show) { opacity: 0; }';
      const onShown = vi.fn();
      const onHidden = vi.fn();
      const { popover, destroy } = initTest({ props: { animated: animatedProp, onShown, onHidden } });

      try {
        await expectTransition(() => popover.api.open(animated), { animated: expectAnimation, callback: onShown });
        expect(popover.state$().hidden).toBe(false);

        await expectTransition(() => popover.api.close(animated), { animated: expectAnimation, callback: onHidden });
        expect(popover.state$().hidden).toBe(true);

        await expectTransition(() => popover.api.toggle(animated), {
          animated: expectAnimation,
          callback: onShown
        });
        expect(popover.state$().hidden).toBe(false);

        await expectTransition(() => popover.api.toggle(animated), {
          animated: expectAnimation,
          callback: onHidden
        });
        expect(popover.state$().hidden).toBe(true);
      } finally {
        destroy();
        style.remove();
      }
    }
  );

  test('toggles on trigger click and closes on outside click', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    const inside = document.createElement('button');
    windowElement.append(inside);
    const outside = document.createElement('button');
    document.body.append(outside);

    referenceElement.click();
    expect(popover.state$().opened).toBe(true);

    inside.click();
    expect(popover.state$().opened).toBe(true);

    outside.click();
    expect(popover.state$().opened).toBe(false);

    outside.remove();
    destroy();
  });

  test('does not close again on outside clicks while the popover is fading out', () => {
    const onOpenedChange = vi.fn();
    const { popover, destroy } = initTest({ props: { onOpenedChange } });
    const outside = document.body.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      outside.click();
      outside.click();

      expect(onOpenedChange.mock.calls).toEqual([[true], [false]]);
      expect(popover.state$().opened).toBe(false);
    } finally {
      outside.remove();
      destroy();
    }
  });

  test('does not close a click popover when focus moves outside', () => {
    const { popover, referenceElement, destroy } = initTest({ props: { animated: false } });
    const outside = document.createElement('button');
    document.body.append(outside);

    referenceElement.click();
    outside.focus();
    expect(popover.state$().opened).toBe(true);

    outside.remove();
    destroy();
  });

  test('Escape closes a click popover without moving focus from an unrelated element', () => {
    const { popover, destroy } = initTest({ props: { animated: false } });
    const outside = document.createElement('button');
    document.body.append(outside);
    outside.focus();
    popover.api.open();

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.body.dispatchEvent(escape);
    expect(popover.state$().opened).toBe(false);
    expect(escape.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(outside);

    outside.remove();
    destroy();
  });

  test('Escape from inside the popover closes it', () => {
    const { popover, windowElement, destroy } = initTest({ props: { animated: false } });
    const button = windowElement.appendChild(document.createElement('button'));
    popover.api.open();

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    button.dispatchEvent(escape);

    expect(popover.state$().opened).toBe(false);
    expect(escape.defaultPrevented).toBe(true);

    destroy();
  });

  test('Escape from inside the popover is ignored when an inner handler prevents the event', () => {
    const { popover, windowElement, destroy } = initTest({ props: { animated: false } });
    const button = windowElement.appendChild(document.createElement('button'));
    button.addEventListener('keydown', (event) => event.preventDefault());
    popover.api.open();

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    button.dispatchEvent(escape);

    expect(popover.state$().opened).toBe(true);
    expect(escape.defaultPrevented).toBe(true);

    destroy();
  });

  test('Escape from outside the trigger and popover closes it', () => {
    const { popover, destroy } = initTest({ props: { animated: false } });
    const outside = document.body.appendChild(document.createElement('button'));
    popover.api.open();

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    outside.dispatchEvent(escape);

    expect(popover.state$().opened).toBe(false);
    expect(escape.defaultPrevented).toBe(true);

    outside.remove();
    destroy();
  });

  test('Escape from the trigger closes the popover', () => {
    const { popover, referenceElement, destroy } = initTest({ props: { animated: false } });
    popover.api.open();

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    referenceElement.dispatchEvent(escape);

    expect(popover.state$().opened).toBe(false);
    expect(escape.defaultPrevented).toBe(true);

    destroy();
  });

  test('Escape restores focus to the trigger when focus is on body', () => {
    const { popover, referenceElement, destroy } = initTest({ props: { animated: false } });
    document.body.focus();
    popover.api.open();

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));

    expect(popover.state$().opened).toBe(false);
    expect(document.activeElement).toBe(referenceElement);

    destroy();
  });

  test('returns focus to the trigger when closing from inside the window', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    const input = document.createElement('input');
    windowElement.append(input);

    popover.api.open();
    input.focus();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(popover.state$().opened).toBe(false);
    expect(document.activeElement).toBe(referenceElement);

    popover.api.open();
    input.focus();
    popover.api.close();
    expect(document.activeElement).toBe(referenceElement);

    destroy();
  });

  test('toggle restores focus from inside the popover and preserves focus outside it', async () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({ props: { animated: false } });
    const inside = windowElement.appendChild(document.createElement('button'));
    const outside = document.body.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      await vi.waitFor(() => expect(windowElement.classList.contains('df-show')).toBe(true));
      outside.focus();
      popover.api.toggle();
      expect(document.activeElement).toBe(outside);
      await vi.waitFor(() => expect(popover.state$().hidden).toBe(true));

      popover.api.open();
      await vi.waitFor(() => expect(windowElement.classList.contains('df-show')).toBe(true));
      inside.focus();
      expect(document.activeElement).toBe(inside);
      popover.api.toggle();
      expect(document.activeElement).toBe(referenceElement);
    } finally {
      outside.remove();
      destroy();
    }
  });

  test('restores focus after an outside click that leaves focus on body', () => {
    const { popover, referenceElement, destroy } = initTest({ props: { animated: false } });
    const outside = document.createElement('div');
    document.body.append(outside);
    document.body.focus();
    popover.api.open();

    outside.click();

    expect(popover.state$().opened).toBe(false);
    expect(document.activeElement).toBe(referenceElement);

    outside.remove();
    destroy();
  });

  test('does not move focus into the popover when an earlier trigger listener prevents Tab', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    const first = windowElement.appendChild(document.createElement('button'));
    referenceElement.addEventListener('keydown', (event) => event.preventDefault(), { capture: true });

    try {
      popover.api.open();
      referenceElement.focus();

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      referenceElement.dispatchEvent(tab);

      expect(tab.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(referenceElement);
      expect(document.activeElement).not.toBe(first);
    } finally {
      destroy();
    }
  });

  test('Tab from the trigger enters the popover', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    const first = windowElement.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      referenceElement.focus();

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      referenceElement.dispatchEvent(tab);

      expect(document.activeElement).toBe(first);
      expect(tab.defaultPrevented).toBe(true);
    } finally {
      destroy();
    }
  });

  test('Tab from the last tabbable popover element skips a trailing tabindex="-1" element', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    const button = windowElement.appendChild(document.createElement('button'));
    const notTabbable = windowElement.appendChild(document.createElement('div'));
    notTabbable.tabIndex = -1;
    const after = document.body.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      button.focus();

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      button.dispatchEvent(tab);

      expect(tab.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(after);
      expect(referenceElement).not.toBe(document.activeElement);
    } finally {
      after.remove();
      destroy();
    }
  });

  test('Shift+Tab from after the popover focuses its last tabbable element', () => {
    const { popover, windowElement, destroy } = initTest({ props: { animated: false } });
    const button = windowElement.appendChild(document.createElement('button'));
    const notTabbable = windowElement.appendChild(document.createElement('div'));
    notTabbable.tabIndex = -1;
    const after = document.body.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      after.focus();

      const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      after.dispatchEvent(shiftTab);

      expect(shiftTab.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(button);
      expect(document.activeElement).not.toBe(notTabbable);
    } finally {
      after.remove();
      destroy();
    }
  });

  test('Tab from the trigger skips a leading tabindex="-1" element', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    const notTabbable = windowElement.appendChild(document.createElement('div'));
    notTabbable.tabIndex = -1;
    const button = windowElement.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      referenceElement.focus();

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      referenceElement.dispatchEvent(tab);

      expect(tab.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(button);
      expect(document.activeElement).not.toBe(notTabbable);
    } finally {
      destroy();
    }
  });

  test.each(['body', 'inline'] as const)('Tab from the last focusable exits a popover in %s DOM order', (order) => {
    const { popover, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    const after = document.body.appendChild(document.createElement('button'));
    const last = windowElement.appendChild(document.createElement('button'));
    if (order === 'body') {
      document.body.insertBefore(after, windowElement);
    }

    try {
      popover.api.open();
      last.focus();

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      last.dispatchEvent(tab);

      expect(document.activeElement).toBe(after);
      expect(tab.defaultPrevented).toBe(true);
    } finally {
      after.remove();
      destroy();
    }
  });

  test('Shift+Tab from the first popover focusable returns to the trigger', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    const first = windowElement.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      first.focus();

      const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      first.dispatchEvent(shiftTab);

      expect(document.activeElement).toBe(referenceElement);
      expect(shiftTab.defaultPrevented).toBe(true);
    } finally {
      destroy();
    }
  });

  test('Shift+Tab from the popover trigger is not intercepted', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({
      props: { animated: false }
    });
    windowElement.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      referenceElement.focus();

      const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      referenceElement.dispatchEvent(shiftTab);

      expect(shiftTab.defaultPrevented).toBe(false);
    } finally {
      destroy();
    }
  });

  test('Shift+Tab from after the popover focuses its last focusable', () => {
    const { popover, windowElement, destroy } = initTest({ props: { animated: false } });
    const after = document.body.appendChild(document.createElement('button'));
    const last = windowElement.appendChild(document.createElement('button'));
    document.body.insertBefore(after, windowElement);

    try {
      popover.api.open();
      after.focus();

      const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      after.dispatchEvent(shiftTab);

      expect(document.activeElement).toBe(last);
      expect(shiftTab.defaultPrevented).toBe(true);
    } finally {
      after.remove();
      destroy();
    }
  });

  test('Tab skips the popover before its trigger', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({ props: { animated: false } });
    const before = document.body.insertBefore(document.createElement('button'), referenceElement);
    document.body.insertBefore(windowElement, referenceElement);
    windowElement.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      before.focus();

      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      before.dispatchEvent(tab);

      expect(document.activeElement).toBe(referenceElement);
      expect(tab.defaultPrevented).toBe(true);
    } finally {
      before.remove();
      destroy();
    }
  });

  test('Shift+Tab skips the popover before its trigger', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({ props: { animated: false } });
    const before = document.body.insertBefore(document.createElement('button'), referenceElement);
    document.body.insertBefore(windowElement, referenceElement);
    windowElement.appendChild(document.createElement('button'));

    try {
      popover.api.open();
      referenceElement.focus();

      const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      referenceElement.dispatchEvent(shiftTab);

      expect(document.activeElement).toBe(before);
      expect(shiftTab.defaultPrevented).toBe(true);
    } finally {
      before.remove();
      destroy();
    }
  });

  test('does not handle Tab when the popover is closed', () => {
    const { windowElement, destroy } = initTest({ props: { animated: false } });
    windowElement.appendChild(document.createElement('button'));
    const after = document.body.appendChild(document.createElement('button'));
    after.focus();

    const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
    after.dispatchEvent(shiftTab);

    expect(document.activeElement).toBe(after);
    expect(shiftTab.defaultPrevented).toBe(false);

    after.remove();
    destroy();
  });

  test('does not intercept Tab when the window has no focusable content', () => {
    const { popover, referenceElement, destroy } = initTest({ props: { animated: false } });
    popover.api.open();

    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    referenceElement.dispatchEvent(tab);

    expect(tab.defaultPrevented).toBe(false);

    destroy();
  });

  test('does not move focus for prevented Tab events inside the popover', () => {
    const { popover, windowElement, destroy } = initTest({ props: { animated: false } });
    const first = windowElement.appendChild(document.createElement('button'));
    const last = windowElement.appendChild(document.createElement('button'));
    const after = document.body.appendChild(document.createElement('button'));
    first.addEventListener('keydown', (event) => event.preventDefault());
    last.addEventListener('keydown', (event) => event.preventDefault());

    try {
      popover.api.open();

      first.focus();
      const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
      first.dispatchEvent(shiftTab);
      expect(shiftTab.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(first);

      last.focus();
      const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      last.dispatchEvent(tab);
      expect(tab.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(last);
    } finally {
      after.remove();
      destroy();
    }
  });

  test('uses dialog popup ARIA and labels the window only when a heading is attached', () => {
    const { popover, referenceElement, windowElement, headingElement, destroy } = initTest(
      { props: { animated: false, id: '' } },
      { withHeading: true }
    );
    const popoverId = popover.state$().id;

    expect(popoverId).toMatch(/^dfId-\d+$/);
    expect(windowElement.id).toBe(popoverId);
    expect(referenceElement.getAttribute('aria-haspopup')).toBe('dialog');
    expect(referenceElement.getAttribute('aria-expanded')).toBe('false');
    expect(referenceElement.getAttribute('aria-controls')).toBe(popoverId);

    popover.api.open();

    expect(referenceElement.getAttribute('aria-expanded')).toBe('true');
    expect(referenceElement.getAttribute('aria-controls')).toBe(popoverId);
    expect(windowElement.getAttribute('role')).toBe('dialog');
    expect(windowElement.hasAttribute('aria-modal')).toBe(false);
    const headingId = popover.state$().headingId;
    expect(headingId).toMatch(/^dfId-\d+$/);
    expect(headingId).not.toBe(popoverId);
    expect(windowElement.getAttribute('aria-labelledby')).toBe(headingId);
    expect(headingElement.id).toBe(headingId);
    expect(referenceElement.hasAttribute('aria-describedby')).toBe(false);

    destroy();
  });

  test('uses an explicit popover id and generates a separate heading id', () => {
    const { popover, referenceElement, windowElement, headingElement, destroy } = initTest(
      { props: { animated: false, id: 'info' } },
      { withHeading: true }
    );

    popover.api.open();

    expect(windowElement.id).toBe('info');
    expect(referenceElement.getAttribute('aria-controls')).toBe('info');
    expect(headingElement.id).toMatch(/^dfId-\d+$/);
    expect(headingElement.id).not.toBe('info');
    expect(windowElement.getAttribute('aria-labelledby')).toBe(headingElement.id);

    destroy();
  });

  test('uses an explicit headingId for the heading and window label', () => {
    const { popover, windowElement, headingElement, destroy } = initTest(
      { props: { animated: false, id: 'info', headingId: 'info-title' } },
      { withHeading: true }
    );

    popover.api.open();

    expect(headingElement.id).toBe('info-title');
    expect(windowElement.getAttribute('aria-labelledby')).toBe('info-title');

    destroy();
  });

  test('updates the window id while preserving the generated heading id', () => {
    const { popover, referenceElement, windowElement, headingElement, destroy } = initTest(
      { props: { animated: false, id: 'before' } },
      { withHeading: true }
    );

    popover.api.open();
    const headingId = headingElement.id;
    expect(headingId).toMatch(/^dfId-\d+$/);
    expect(headingId).not.toBe('before');
    popover.patch({ id: 'after' });

    expect(windowElement.id).toBe('after');
    expect(referenceElement.getAttribute('aria-controls')).toBe('after');
    expect(headingElement.id).toBe(headingId);
    expect(windowElement.getAttribute('aria-labelledby')).toBe(headingId);

    destroy();
  });

  test('does not label the window when no heading is attached', () => {
    const { popover, windowElement, destroy } = initTest({ props: { animated: false } });

    popover.api.open();

    expect(windowElement.getAttribute('role')).toBe('dialog');
    expect(windowElement.hasAttribute('aria-labelledby')).toBe(false);

    destroy();
  });

  test('removes the window label when the heading is detached', () => {
    const { popover, windowElement, detachHeading, destroy } = initTest(
      { props: { animated: false } },
      { withHeading: true }
    );

    popover.api.open();
    expect(windowElement.hasAttribute('aria-labelledby')).toBe(true);

    detachHeading();
    expect(windowElement.hasAttribute('aria-labelledby')).toBe(false);
    destroy();
  });

  test('does not add aria-describedby and preserves any existing value', async () => {
    const { popover, referenceElement, destroy } = initTest(
      { props: { animated: false } },
      { existingDescription: 'existing-description' }
    );
    popover.api.open();

    expect(referenceElement.getAttribute('aria-describedby')).toBe('existing-description');

    popover.api.close();
    await vi.waitFor(() => expect(popover.state$().hidden).toBe(true));
    expect(referenceElement.getAttribute('aria-describedby')).toBe('existing-description');

    destroy();
  });

  test('disabled blocks trigger interactions but leaves the API and opened state usable', () => {
    const { popover, referenceElement, destroy } = initTest({
      props: { animated: false }
    });
    popover.patch({ disabled: true });
    referenceElement.click();
    expect(popover.state$().opened).toBe(false);

    popover.api.open();
    expect(popover.state$().opened).toBe(true);

    referenceElement.click();
    expect(popover.state$().opened).toBe(true);

    popover.api.close();
    expect(popover.state$().opened).toBe(false);
    referenceElement.click();
    expect(popover.state$().opened).toBe(false);
    popover.api.open();
    expect(popover.state$().opened).toBe(true);
    popover.api.toggle();
    expect(popover.state$().opened).toBe(false);

    destroy();
  });

  test('a disabled anchor has no aria-haspopup, and aria-expanded and aria-controls only while open', () => {
    const popover = createPopover({ props: { animated: false, id: 'info' } });
    const referenceElement = document.createElement('button');
    document.body.append(referenceElement);
    const anchorDirectiveInstance = popover.directives.anchorDirective(referenceElement);
    const expectAria = (aria: { haspopup: string | null; expanded: string | null; controls: string | null }) =>
      expect({
        haspopup: referenceElement.getAttribute('aria-haspopup'),
        expanded: referenceElement.getAttribute('aria-expanded'),
        controls: referenceElement.getAttribute('aria-controls')
      }).toEqual(aria);

    expectAria({ haspopup: 'dialog', expanded: 'false', controls: null });
    popover.patch({ disabled: true });
    expectAria({ haspopup: null, expanded: null, controls: null });

    popover.api.open();
    expectAria({ haspopup: null, expanded: 'true', controls: 'info' });
    popover.patch({ disabled: false });
    expectAria({ haspopup: 'dialog', expanded: 'true', controls: 'info' });
    popover.patch({ disabled: true });
    expectAria({ haspopup: null, expanded: 'true', controls: 'info' });

    popover.api.close();
    expectAria({ haspopup: null, expanded: null, controls: null });
    popover.patch({ disabled: false });
    expectAria({ haspopup: 'dialog', expanded: 'false', controls: null });

    anchorDirectiveInstance?.destroy?.();
    referenceElement.remove();
  });

  test('closes a programmatically opened disabled popover on outside click and Escape', () => {
    const { popover, destroy } = initTest({ props: { disabled: true, animated: false } });
    const outside = document.createElement('button');
    document.body.append(outside);

    popover.api.open();
    outside.click();
    expect(popover.state$().opened).toBe(false);

    popover.api.open();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(popover.state$().opened).toBe(false);

    outside.remove();
    destroy();
  });

  test('opening a second popover by click or API closes the first', () => {
    const first = initTest({ props: { animated: false } });
    const second = initTest({ props: { animated: false } });

    first.popover.api.open();
    second.referenceElement.click();
    expect(first.popover.state$().opened).toBe(false);
    expect(second.popover.state$().opened).toBe(true);

    first.popover.api.open();
    expect(first.popover.state$().opened).toBe(true);
    expect(second.popover.state$().opened).toBe(false);

    first.destroy();
    second.destroy();
  });

  test('Tab from the last popover element to the outside does not close it', () => {
    const { popover, windowElement, destroy } = initTest({ props: { animated: false } });
    const inside = windowElement.appendChild(document.createElement('button'));
    const outside = document.body.appendChild(document.createElement('button'));

    popover.api.open();
    inside.focus();
    inside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));

    expect(document.activeElement).toBe(outside);
    expect(popover.state$().opened).toBe(true);

    outside.remove();
    destroy();
  });

  describe('trigger and position target', () => {
    function initTriggerTest(props?: Partial<PopoverProps>) {
      const popover = createPopover({ props: { animated: false, placement: ['bottom-start'], ...props } });
      const trigger = document.createElement('button');
      const target = document.createElement('input');
      const windowElement = document.createElement('div');
      windowElement.style.width = '50px';
      windowElement.style.height = '50px';
      target.style.cssText = 'position: absolute; left: 300px; top: 200px; width: 100px; height: 20px;';
      trigger.style.cssText = 'position: absolute; left: 10px; top: 10px; width: 20px; height: 20px;';
      document.body.append(trigger, target, windowElement);
      const instances = [
        popover.directives.triggerDirective(trigger),
        popover.directives.windowDirective(windowElement)
      ];
      return {
        popover,
        trigger,
        target,
        windowElement,
        attachTarget() {
          instances.push(popover.directives.positionTargetDirective(target));
          return instances.at(-1);
        },
        destroy() {
          instances.forEach((instance) => instance?.destroy?.());
          trigger.remove();
          target.remove();
          windowElement.remove();
        }
      };
    }

    const waitForPosition = async () => {
      await waitForNextFrame();
      await waitForMacrotask();
    };

    test('a trigger gets the ARIA attributes but does not toggle on click', () => {
      const { popover, trigger, destroy } = initTriggerTest();

      try {
        expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
        expect(trigger.getAttribute('aria-expanded')).toBe('false');

        trigger.click();
        expect(popover.state$().opened).toBe(false);

        void popover.api.open();
        trigger.click();
        expect(popover.state$().opened).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('true');
      } finally {
        destroy();
      }
    });

    test('Escape restores focus to the trigger', () => {
      const { popover, trigger, windowElement, destroy } = initTriggerTest();
      const button = windowElement.appendChild(document.createElement('button'));

      try {
        void popover.api.open();
        button.focus();
        button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));

        expect(popover.state$().opened).toBe(false);
        expect(document.activeElement).toBe(trigger);
      } finally {
        destroy();
      }
    });

    test('positions against the trigger, then against the position target while it is attached', async () => {
      const { popover, trigger, target, windowElement, attachTarget, destroy } = initTriggerTest();

      try {
        const expectBelow = (reference: HTMLElement) => {
          const rect = reference.getBoundingClientRect();
          expect(parseFloat(windowElement.style.left)).toBe(rect.left);
          expect(parseFloat(windowElement.style.top)).toBeGreaterThanOrEqual(rect.bottom);
          expect(parseFloat(windowElement.style.top)).toBeLessThan(rect.bottom + 10);
        };
        void popover.api.open();
        await waitForPosition();
        expectBelow(trigger);

        const targetInstance = attachTarget();
        await waitForPosition();
        expectBelow(target);

        targetInstance?.destroy?.();
        await waitForPosition();
        expectBelow(trigger);
      } finally {
        destroy();
      }
    });

    test('a click inside the position target does not close the popover', () => {
      const { popover, target, attachTarget, destroy } = initTriggerTest();
      attachTarget();

      try {
        void popover.api.open();
        target.click();
        expect(popover.state$().opened).toBe(true);

        document.body.click();
        expect(popover.state$().opened).toBe(false);
      } finally {
        destroy();
      }
    });
  });

  describe('trapFocus', () => {
    const tab = (element: HTMLElement, shiftKey = false) => {
      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      return event;
    };

    test('is false by default', () => {
      expect(createPopover().state$().trapFocus).toBe(false);
    });

    test('Tab and Shift+Tab cycle between the first and last focusable elements', () => {
      const { popover, windowElement, destroy } = initTest({ props: { animated: false, trapFocus: true } });
      const first = windowElement.appendChild(document.createElement('button'));
      const middle = windowElement.appendChild(document.createElement('button'));
      const last = windowElement.appendChild(document.createElement('button'));

      try {
        void popover.api.open();
        last.focus();
        expect(tab(last).defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(first);

        expect(tab(first, true).defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(last);

        middle.focus();
        expect(tab(middle).defaultPrevented).toBe(false);
        expect(popover.state$().opened).toBe(true);
      } finally {
        destroy();
      }
    });

    test('prevents Tab from leaving a window without focusable content', () => {
      const { popover, windowElement, destroy } = initTest({ props: { animated: false, trapFocus: true } });
      windowElement.tabIndex = -1;

      try {
        void popover.api.open();
        windowElement.focus();
        expect(tab(windowElement).defaultPrevented).toBe(true);
      } finally {
        destroy();
      }
    });
  });

  test('closes nested dropdowns before their containing popover on Escape', () => {
    const { popover, referenceElement, windowElement, destroy } = initTest({ props: { animated: false } });
    const dropdownAnchor = windowElement.appendChild(document.createElement('button'));
    const dropdownMenu = document.body.appendChild(document.createElement('div'));
    const dropdown = createDropdown();
    const anchorDirectiveInstance = dropdown.directives.anchorDirective(dropdownAnchor);
    const menuDirectiveInstance = dropdown.directives.menuDirective(dropdownMenu);

    popover.api.open();
    dropdown.api.open();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));

    expect(dropdown.state$().opened).toBe(false);
    expect(popover.state$().opened).toBe(true);
    expect(document.activeElement).toBe(dropdownAnchor);

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(popover.state$().opened).toBe(false);
    expect(document.activeElement).toBe(referenceElement);

    menuDirectiveInstance?.destroy?.();
    anchorDirectiveInstance?.destroy?.();
    dropdownMenu.remove();
    destroy();
  });
});
