import { afterEach, describe, expect, test, vi } from 'vitest';
import { createModal, dismissAllModals, hasOpenModals } from './modal';

describe('Modal', () => {
  afterEach(() => {
    dismissAllModals();
  });

  describe('configuration and state', () => {
    test('should create a modal with the default state', () => {
      const modal = createModal();

      expect(modal.state$()).toEqual({
        open: false,
        headingId: expect.stringMatching(/^df-modal-heading-/),
        type: 'default',
        role: 'dialog',
        animated: true,
        centered: false,
        width: 'md',
        ariaCloseButtonLabel: 'Close',
        showCloseButton: true,
        disableUserDismissal: false
      });
    });

    test('should generate a unique heading id for each modal', () => {
      const first = createModal();
      const second = createModal();

      expect(first.stores.headingId$()).not.toBe(second.stores.headingId$());
    });

    test('should update modal state when patched', () => {
      const modal = createModal();

      modal.patch({
        type: 'error',
        role: 'alertdialog',
        animated: false,
        centered: true,
        width: 'xl',
        ariaCloseButtonLabel: 'Close dialog'
      });

      expect(modal.state$()).toMatchObject({
        type: 'error',
        role: 'alertdialog',
        animated: false,
        centered: true,
        width: 'xl',
        ariaCloseButtonLabel: 'Close dialog'
      });
    });

    test('should derive the role from the modal type', () => {
      const modal = createModal();

      for (const type of ['default', 'info', 'error'] as const) {
        modal.patch({ type });
        expect(modal.stores.role$()).toBe('dialog');
      }

      modal.patch({ type: 'warning' });
      expect(modal.stores.role$()).toBe('alertdialog');
    });

    test('should hide the close button when requested or when user dismissal is disabled', () => {
      const modal = createModal();

      modal.patch({ hideCloseButton: true });
      expect(modal.stores.showCloseButton$()).toBe(false);

      modal.patch({ hideCloseButton: false, disableUserDismissal: true });
      expect(modal.stores.showCloseButton$()).toBe(false);

      modal.patch({ disableUserDismissal: false });
      expect(modal.stores.showCloseButton$()).toBe(true);

      modal.patch({ disableUserDismissal: (reason) => reason === 'close-button' });
      expect(modal.stores.showCloseButton$()).toBe(false);

      modal.patch({ disableUserDismissal: (reason) => reason === 'escape' });
      expect(modal.stores.showCloseButton$()).toBe(true);
    });
  });

  describe('opening and closing', () => {
    test('should open and close with a result', async () => {
      const onClosed = vi.fn();
      const onDismissed = vi.fn();
      const modal = createModal<{ saved: boolean }>({ props: { onClosed, onDismissed } });
      const result = { saved: true };

      const ref = modal.api.open();

      expect(modal.stores.open$()).toBe(true);
      expect(hasOpenModals()).toBe(true);
      modal.api.close(result);

      await expect(ref.outcome).resolves.toEqual({ status: 'closed', result });
      expect(modal.stores.open$()).toBe(false);
      expect(hasOpenModals()).toBe(false);
      expect(onClosed).toHaveBeenCalledOnce();
      expect(onClosed).toHaveBeenCalledWith(result);
      expect(onDismissed).not.toHaveBeenCalled();
    });

    test('should return the active reference when opened more than once', async () => {
      const modal = createModal();
      const prepare = vi.fn();

      const first = modal.api.open(prepare);
      const second = modal.api.open(prepare);

      expect(second).toBe(first);
      expect(prepare).toHaveBeenCalledOnce();
      expect(prepare).toHaveBeenCalledWith(first);

      first.close();
      await first.outcome;
    });

    test('should prepare an opening before making it visible', async () => {
      const modal = createModal();
      const prepare = vi.fn(() => {
        expect(modal.stores.open$()).toBe(false);
      });

      const ref = modal.api.open(prepare);

      expect(prepare).toHaveBeenCalledWith(ref);
      expect(modal.stores.open$()).toBe(true);

      ref.close();
      await ref.outcome;
    });

    test('should roll back when preparing an opening fails', () => {
      const modal = createModal();
      const error = new Error('Could not prepare modal content');

      expect(() =>
        modal.api.open(() => {
          throw error;
        })
      ).toThrow(error);
      expect(modal.stores.open$()).toBe(false);
      expect(hasOpenModals()).toBe(false);
    });

    test('should not notify when logically completed without a native dialog', async () => {
      const onHidden = vi.fn();
      const modal = createModal({ props: { onHidden } });
      const ref = modal.api.open();

      ref.close();

      await ref.outcome;
      expect(onHidden).not.toHaveBeenCalled();
    });

    test('should create a new reference when reopened after closing', async () => {
      const modal = createModal();

      const first = modal.api.open();
      first.close();
      await first.outcome;

      const second = modal.api.open();
      expect(second).not.toBe(first);

      second.close();
      await second.outcome;
    });

    test('should dismiss with a reason', async () => {
      const onClosed = vi.fn();
      const onDismissed = vi.fn();
      const modal = createModal({ props: { onClosed, onDismissed } });
      const ref = modal.api.open();

      ref.dismiss('cancel');

      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'cancel' });
      expect(modal.stores.open$()).toBe(false);
      expect(hasOpenModals()).toBe(false);
      expect(onDismissed).toHaveBeenCalledOnce();
      expect(onDismissed).toHaveBeenCalledWith('cancel');
      expect(onClosed).not.toHaveBeenCalled();
    });
  });

  describe('dismissal policy', () => {
    test('should prevent user dismissal when disabled', async () => {
      const modal = createModal({ props: { disableUserDismissal: true } });
      const ref = modal.api.open();

      for (const reason of ['backdrop', 'escape', 'close-button', 'cancel'] as const) {
        ref.dismiss(reason);
        expect(modal.stores.open$()).toBe(true);
      }

      ref.dismiss();

      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'programmatic' });
    });

    test('should selectively prevent user dismissal', async () => {
      const disableUserDismissal = vi.fn((reason) => reason === 'close-button');
      const modal = createModal({ props: { disableUserDismissal } });
      const ref = modal.api.open();

      ref.dismiss('close-button');
      expect(modal.stores.open$()).toBe(true);

      ref.dismiss('cancel');

      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'cancel' });
      expect(disableUserDismissal).toHaveBeenNthCalledWith(1, 'close-button');
      expect(disableUserDismissal).toHaveBeenNthCalledWith(2, 'cancel');
    });

    test('should not check the policy for programmatic dismissal', async () => {
      const disableUserDismissal = vi.fn(() => true);
      const modal = createModal({ props: { disableUserDismissal } });
      const ref = modal.api.open();

      ref.dismiss();

      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'programmatic' });
      expect(disableUserDismissal).not.toHaveBeenCalled();
    });
  });

  describe('native dialog directive', () => {
    test.each(['first', 'second'] as const)(
      'keeps body scroll locked when closing the %s modal first',
      async (order) => {
        const { overflow } = document.body.style;
        document.body.style.overflow = 'auto';
        const first = createModal({ props: { animated: false } });
        const second = createModal({ props: { animated: false } });
        const firstDialog = document.body.appendChild(document.createElement('dialog'));
        const secondDialog = document.body.appendChild(document.createElement('dialog'));
        const firstDirective = first.directives.dialogDirective(firstDialog);
        const secondDirective = second.directives.dialogDirective(secondDialog);

        try {
          const firstRef = first.api.open();
          const secondRef = second.api.open();
          expect(document.body.style.overflow).toBe('hidden');

          const [closing, remaining] = order === 'first' ? [firstRef, secondRef] : [secondRef, firstRef];
          closing.close();
          await closing.hidden;
          expect(document.body.style.overflow).toBe('hidden');
          remaining.close();
          await remaining.hidden;
          expect(document.body.style.overflow).toBe('auto');
        } finally {
          secondDirective?.destroy?.();
          firstDirective?.destroy?.();
          secondDialog.remove();
          firstDialog.remove();
          document.body.style.overflow = overflow;
        }
      }
    );

    test('should synchronize the native dialog with modal state', async () => {
      const onShown = vi.fn();
      const onHidden = vi.fn();
      const modal = createModal({ props: { animated: false, onShown, onHidden } });
      const dialog = document.body.appendChild(document.createElement('dialog'));
      const directive = modal.directives.dialogDirective(dialog);
      await Promise.resolve();
      expect(onShown).not.toHaveBeenCalled();
      expect(onHidden).not.toHaveBeenCalled();

      const ref = modal.api.open();

      expect(dialog.open).toBe(true);
      expect(dialog.classList.contains('df-modal-show')).toBe(true);
      await vi.waitFor(() => expect(onShown).toHaveBeenCalledOnce());

      modal.api.close();

      await ref.outcome;
      await ref.hidden;
      expect(dialog.open).toBe(false);
      expect(dialog.classList.contains('df-modal-show')).toBe(false);
      expect(onHidden).toHaveBeenCalledOnce();

      const reopened = modal.api.open();
      expect(reopened.hidden).not.toBe(ref.hidden);
      await new Promise<void>((resolve) => dialog.addEventListener('close', () => resolve(), { once: true }));
      expect(dialog.open).toBe(true);
      reopened.dismiss();
      await reopened.hidden;

      directive?.destroy?.();
      dialog.remove();
    });

    test.each(['close', 'dismiss'] as const)(
      'should resolve hidden after an animated %s and cleanup',
      async (action) => {
        const events: string[] = [];
        const modal = createModal({ props: { animated: false, onHidden: () => events.push('cleanup') } });
        const dialog = document.body.appendChild(document.createElement('dialog'));
        dialog.style.transition = 'opacity 10s';
        const directive = modal.directives.dialogDirective(dialog);
        const ref = modal.api.open();
        void ref.hidden.then(() => events.push('hidden'));
        await Promise.resolve();
        expect(events).toEqual([]);

        modal.patch({ animated: true });
        ref[action](undefined);
        await ref.outcome;

        expect(dialog.open).toBe(true);
        expect(events).toEqual([]);
        dialog.dispatchEvent(new Event('transitionend'));
        await ref.hidden;

        expect(dialog.open).toBe(false);
        expect(events).toEqual(['cleanup', 'hidden']);
        // Late consumers can await the same completion without subscribing before the event.
        await expect(ref.hidden).resolves.toBeUndefined();

        directive?.destroy?.();
        dialog.remove();
      }
    );

    test('should reuse the hidden promise when reopening interrupts the exit transition', async () => {
      const onHidden = vi.fn();
      const modal = createModal({ props: { animated: false, onHidden } });
      const dialog = document.body.appendChild(document.createElement('dialog'));
      dialog.style.transition = 'opacity 10s';
      const directive = modal.directives.dialogDirective(dialog);
      const first = modal.api.open();
      const firstHidden = vi.fn();
      void first.hidden.then(firstHidden);
      await Promise.resolve();

      modal.patch({ animated: true });
      first.close();
      await expect(first.outcome).resolves.toEqual({ status: 'closed', result: undefined });
      const second = modal.api.open();
      const secondHidden = vi.fn();
      void second.hidden.then(secondHidden);
      dialog.dispatchEvent(new Event('transitionend'));
      await Promise.resolve();

      expect(second.outcome).not.toBe(first.outcome);
      expect(second.hidden).toBe(first.hidden);
      expect(modal.api.open()).toBe(second);
      expect(dialog.open).toBe(true);
      expect(firstHidden).not.toHaveBeenCalled();
      expect(secondHidden).not.toHaveBeenCalled();
      expect(onHidden).not.toHaveBeenCalled();

      second.dismiss();
      dialog.dispatchEvent(new Event('transitionend'));
      await second.hidden;

      await expect(second.outcome).resolves.toEqual({ status: 'dismissed', reason: 'programmatic' });
      expect(dialog.open).toBe(false);
      expect(firstHidden).toHaveBeenCalledOnce();
      expect(secondHidden).toHaveBeenCalledOnce();
      expect(onHidden).toHaveBeenCalledOnce();

      directive?.destroy?.();
      dialog.remove();
    });

    test('should translate native dismissal events', async () => {
      const modal = createModal({ props: { animated: false } });
      const dialog = document.body.appendChild(document.createElement('dialog'));
      const directive = modal.directives.dialogDirective(dialog);

      const backdropRef = modal.api.open();
      dialog.click();
      await expect(backdropRef.outcome).resolves.toEqual({ status: 'dismissed', reason: 'backdrop' });

      const escapeRef = modal.api.open();
      const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      dialog.dispatchEvent(escapeEvent);

      expect(escapeEvent.defaultPrevented).toBe(true);
      await expect(escapeRef.outcome).resolves.toEqual({ status: 'dismissed', reason: 'escape' });

      const nativeCancelRef = modal.api.open();
      const nativeCancelEvent = new Event('cancel', { cancelable: true });
      dialog.dispatchEvent(nativeCancelEvent);

      expect(nativeCancelEvent.defaultPrevented).toBe(true);
      await expect(nativeCancelRef.outcome).resolves.toEqual({ status: 'dismissed', reason: 'escape' });

      const nativeCloseRef = modal.api.open();
      dialog.close();
      await expect(nativeCloseRef.outcome).resolves.toEqual({ status: 'dismissed', reason: 'programmatic' });
      await expect(nativeCloseRef.hidden).resolves.toBeUndefined();

      directive?.destroy?.();
      dialog.remove();
    });

    test('should dismiss an open modal when destroyed', async () => {
      const modal = createModal({ props: { animated: false } });
      const dialog = document.body.appendChild(document.createElement('dialog'));
      const directive = modal.directives.dialogDirective(dialog);
      const ref = modal.api.open();

      directive?.destroy?.();

      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'programmatic' });
      await expect(ref.hidden).resolves.toBeUndefined();
      expect(modal.stores.open$()).toBe(false);
      expect(dialog.open).toBe(false);

      dialog.remove();
    });

    test('should resolve hidden when destroyed during the exit transition', async () => {
      const modal = createModal({ props: { animated: false } });
      const dialog = document.body.appendChild(document.createElement('dialog'));
      dialog.style.transition = 'opacity 10s';
      const directive = modal.directives.dialogDirective(dialog);
      const ref = modal.api.open();
      await Promise.resolve();
      modal.patch({ animated: true });
      ref.close();
      await ref.outcome;

      directive?.destroy?.();

      await expect(ref.hidden).resolves.toBeUndefined();
      expect(dialog.open).toBe(false);
      dialog.remove();
    });
  });

  describe('stack and global coordination', () => {
    test('should expose whether a modal is open reactively', () => {
      const values: boolean[] = [];
      const unsubscribe = hasOpenModals.subscribe((value) => values.push(value));
      const ref = createModal().api.open();

      ref.close();

      expect(values).toEqual([false, true, false]);
      unsubscribe();
    });

    test('should dismiss all open modals in reverse order', async () => {
      const dismissals: string[] = [];
      const disableUserDismissal = vi.fn(() => true);
      const first = createModal({
        props: { disableUserDismissal: true, onDismissed: (reason) => dismissals.push(`first:${reason}`) }
      });
      const second = createModal({
        props: { disableUserDismissal, onDismissed: (reason) => dismissals.push(`second:${reason}`) }
      });
      const firstRef = first.api.open();
      const secondRef = second.api.open();

      expect(hasOpenModals()).toBe(true);

      dismissAllModals();

      await expect(Promise.all([firstRef.outcome, secondRef.outcome])).resolves.toEqual([
        { status: 'dismissed', reason: 'programmatic' },
        { status: 'dismissed', reason: 'programmatic' }
      ]);
      expect(dismissals).toEqual(['second:programmatic', 'first:programmatic']);
      expect(disableUserDismissal).not.toHaveBeenCalled();
      expect(hasOpenModals()).toBe(false);
    });

    test('should handle cancellation only on the top native dialog', async () => {
      const first = createModal({ props: { animated: false } });
      const second = createModal({ props: { animated: false } });
      const firstDialog = document.body.appendChild(document.createElement('dialog'));
      const secondDialog = document.body.appendChild(document.createElement('dialog'));
      const firstDirective = first.directives.dialogDirective(firstDialog);
      const secondDirective = second.directives.dialogDirective(secondDialog);
      const firstRef = first.api.open();
      const secondRef = second.api.open();

      const backgroundCancel = new Event('cancel', { cancelable: true });
      firstDialog.dispatchEvent(backgroundCancel);
      expect(backgroundCancel.defaultPrevented).toBe(false);
      expect(first.stores.open$()).toBe(true);
      expect(second.stores.open$()).toBe(true);

      secondDialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      await expect(secondRef.outcome).resolves.toEqual({ status: 'dismissed', reason: 'escape' });
      expect(first.stores.open$()).toBe(true);

      firstDialog.dispatchEvent(new Event('cancel', { cancelable: true }));
      await expect(firstRef.outcome).resolves.toEqual({ status: 'dismissed', reason: 'escape' });

      firstDirective?.destroy?.();
      secondDirective?.destroy?.();
      firstDialog.remove();
      secondDialog.remove();
    });
  });
});
