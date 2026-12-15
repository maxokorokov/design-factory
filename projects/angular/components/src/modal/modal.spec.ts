import { Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { AngularState } from '@design-factory/angular/internals';
import type { ModalWidget } from '@design-factory/core/components/modal';
import { describe, expect, test, vi } from 'vitest';
import {
  DfModal,
  type DfModalDisableUserDismissal,
  DfModalHeader,
  injectDfModalApi,
  type DfModalType,
  type DfModalWidth
} from './modal';
import { DfModalClose, DfModalDismiss } from './modal-action';
import { injectDfModalConfig, provideDfModalConfig } from './modal.config';

const getModalState = (modal: DfModal) => (modal as unknown as { readonly state: AngularState<ModalWidget> }).state;

@Component({
  template: `
    <df-modal
      #modal
      [role]="role()"
      [type]="type()"
      [animated]="animated()"
      [centered]="centered()"
      [width]="width()"
      [ariaCloseButtonLabel]="ariaCloseButtonLabel()"
      [hideCloseButton]="hideCloseButton()"
      [disableUserDismissal]="disableUserDismissal()"
    >
      <ng-template />
    </df-modal>
  `,
  imports: [DfModal]
})
class ModalInputsHost {
  readonly modal = viewChild.required(DfModal);
  readonly role = signal<'dialog' | 'alertdialog'>('alertdialog');
  readonly type = signal<DfModalType>('error');
  readonly animated = signal(false);
  readonly centered = signal(true);
  readonly width = signal<DfModalWidth>('xl');
  readonly ariaCloseButtonLabel = signal('Close input modal');
  readonly hideCloseButton = signal(true);
  readonly disableEscape: DfModalDisableUserDismissal = (reason) => reason === 'escape';
  readonly disableUserDismissal = signal<DfModalDisableUserDismissal>(this.disableEscape);
}

@Component({
  template: `
    <df-modal #modal animated="false" centered hideCloseButton disableUserDismissal>
      <ng-template />
    </df-modal>
  `,
  imports: [DfModal]
})
class ModalBooleanAttributesHost {
  readonly modal = viewChild.required(DfModal);
}

@Component({
  template: `
    <df-modal #modal>
      <ng-template>
        <df-modal-header>Configured modal</df-modal-header>
      </ng-template>
    </df-modal>
  `,
  imports: [DfModal, DfModalHeader],
  providers: [
    provideDfModalConfig({
      animated: false,
      ariaCloseButtonLabel: 'Dismiss dialog'
    })
  ]
})
class ModalConfigHost {
  readonly modal = viewChild.required(DfModal);
}

@Component({
  template: `
    <df-modal #modal ariaCloseButtonLabel="Close configured modal">
      <ng-template>
        <df-modal-header>Configured modal</df-modal-header>
      </ng-template>
    </df-modal>
  `,
  imports: [DfModal, DfModalHeader],
  providers: [provideDfModalConfig({ ariaCloseButtonLabel: 'Dismiss dialog' })]
})
class ModalConfigOverrideHost {
  readonly modal = viewChild.required(DfModal);
}

@Component({
  template: `
    <df-modal
      #modal
      [animated]="false"
      (closed)="onClosed($event)"
      (dismissed)="onDismissed($event)"
      (shown)="onShown()"
      (hidden)="onHidden()"
    >
      <ng-template>
        <df-modal-header>Lifecycle modal</df-modal-header>
      </ng-template>
    </df-modal>
  `,
  imports: [DfModal, DfModalHeader]
})
class ModalLifecycleHost {
  readonly modal = viewChild.required(DfModal);
  readonly onClosed = vi.fn();
  readonly onDismissed = vi.fn();
  readonly onShown = vi.fn();
  readonly onHidden = vi.fn();
}

const declarativeContentDestroyed = vi.fn();

@Component({ selector: 'df-modal-lifecycle-content-probe', template: '' })
class ModalLifecycleContentProbe {
  constructor() {
    inject(DestroyRef).onDestroy(declarativeContentDestroyed);
  }
}

@Component({
  selector: 'df-modal-lifecycle-owner-host',
  template: `
    <df-modal #modal [animated]="false">
      <ng-template><df-modal-lifecycle-content-probe /></ng-template>
    </df-modal>
  `,
  imports: [DfModal, ModalLifecycleContentProbe]
})
class ModalLifecycleOwnerHost {
  readonly modal = viewChild.required(DfModal);
}

@Component({
  template: `
    <df-modal #modal [animated]="false" [disableUserDismissal]="disableUserDismissal">
      <ng-template>
        <df-modal-header>Guarded modal</df-modal-header>
      </ng-template>
    </df-modal>
  `,
  imports: [DfModal, DfModalHeader]
})
class ModalDismissalPolicyHost {
  readonly modal = viewChild.required(DfModal);
  readonly disableUserDismissal = vi.fn(
    (reason: 'backdrop' | 'escape' | 'close-button' | 'cancel') => reason === 'cancel'
  );
}

@Component({ selector: 'df-modal-api-probe', template: '' })
class ModalApiProbe {
  readonly modal = injectDfModalApi();
}

@Component({
  template: `
    <df-modal #modal [animated]="false">
      <ng-template>
        <df-modal-api-probe />
      </ng-template>
    </df-modal>
  `,
  imports: [DfModal, ModalApiProbe]
})
class ModalApiHost {
  readonly modal = viewChild.required(DfModal);
  readonly probe = viewChild.required(ModalApiProbe);
}

@Component({
  template: `
    <df-modal #modal [animated]="false" [disableUserDismissal]="disableUserDismissal">
      <ng-template>
        <df-modal-header>Action modal</df-modal-header>

        <button id="close-with-result" [dfModalClose]="result">Save</button>
        <button id="close-without-result" dfModalClose>Done</button>
        <button id="dismiss" dfModalDismiss>Cancel</button>
      </ng-template>
    </df-modal>
  `,
  imports: [DfModal, DfModalClose, DfModalDismiss, DfModalHeader]
})
class ModalActionsHost {
  readonly modal = viewChild.required(DfModal);
  readonly result = { saved: true };
  readonly disableUserDismissal = vi.fn(() => false);
}

const lazyContentCreated = vi.fn();

@Component({ selector: 'df-modal-lazy-content-probe', template: 'Lazy modal content' })
class ModalLazyContentProbe {
  readonly modal = injectDfModalApi();

  constructor() {
    lazyContentCreated();
  }
}

@Component({
  template: `
    <df-modal #modal [animated]="false">
      <ng-template>
        <df-modal-header>Lazy modal</df-modal-header>
        <df-modal-lazy-content-probe />
        <button id="lazy-close" dfModalClose>Close</button>
      </ng-template>
    </df-modal>
  `,
  imports: [DfModal, DfModalClose, DfModalHeader, ModalLazyContentProbe]
})
class ModalLazyContentHost {
  readonly modal = viewChild.required(DfModal);
}

describe('DfModal', () => {
  test('should identify injectDfModalApi when called outside an injection context', () => {
    expect(() => injectDfModalApi()).toThrow(
      /NG0203: injectDfModalApi\(\) can only be used within an injection context/
    );
  });

  test('should identify injectDfModalConfig when called outside an injection context', () => {
    expect(() => injectDfModalConfig()).toThrow(
      /NG0203: injectDfModalConfig\(\) can only be used within an injection context/
    );
  });

  test('should identify injectDfModalConfig when called within a reactive context', () => {
    const config = computed(() => injectDfModalConfig());

    expect(() => config()).toThrow(/NG0602: injectDfModalConfig\(\) cannot be called from within a reactive context/);
  });

  describe('configuration and inputs', () => {
    test('should render a native dialog', async () => {
      const fixture = TestBed.createComponent(DfModal);
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('dialog')).toBeTruthy();
    });

    test('should require a declarative content template when opened', async () => {
      const fixture = TestBed.createComponent(DfModal);
      await fixture.whenStable();

      expect(() => fixture.componentInstance.open()).toThrow();
    });

    test('should propagate inputs to the modal state', async () => {
      const fixture = TestBed.createComponent(ModalInputsHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const modal = component.modal();
      const state = getModalState(modal);

      expect(state.role()).toBe('alertdialog');
      expect(state.type()).toBe('error');
      expect(state.animated()).toBe(false);
      expect(state.centered()).toBe(true);
      expect(state.width()).toBe('xl');
      expect(state.ariaCloseButtonLabel()).toBe('Close input modal');
      expect(state.showCloseButton()).toBe(false);
      expect(state.disableUserDismissal()).toBe(component.disableEscape);

      component.role.set('dialog');
      component.type.set('info');
      component.animated.set(true);
      component.centered.set(false);
      component.width.set('sm');
      component.ariaCloseButtonLabel.set('Close updated modal');
      component.hideCloseButton.set(false);
      component.disableUserDismissal.set(true);
      await fixture.whenStable();

      expect(state.role()).toBe('dialog');
      expect(state.type()).toBe('info');
      expect(state.animated()).toBe(true);
      expect(state.centered()).toBe(false);
      expect(state.width()).toBe('sm');
      expect(state.ariaCloseButtonLabel()).toBe('Close updated modal');
      expect(state.showCloseButton()).toBe(false);
      expect(state.disableUserDismissal()).toBe(true);
    });

    test('should coerce boolean attribute inputs', async () => {
      const fixture = TestBed.createComponent(ModalBooleanAttributesHost);
      await fixture.whenStable();

      const modal = fixture.componentInstance.modal();

      expect(modal.animated()).toBe(false);
      expect(modal.centered()).toBe(true);
      expect(modal.hideCloseButton()).toBe(true);
      expect(modal.disableUserDismissal()).toBe(true);
    });

    test('should apply modal configuration', async () => {
      const fixture = TestBed.createComponent(ModalConfigHost);
      await fixture.whenStable();

      const modal = fixture.componentInstance.modal();
      const ref = modal.open();
      await fixture.whenStable();
      const state = getModalState(modal);
      const closeButton = fixture.nativeElement.querySelector('.df-modal-close') as HTMLButtonElement;

      expect(state.animated()).toBe(false);
      expect(closeButton.ariaLabel).toBe('Dismiss dialog');

      ref.close();
      await ref.outcome;
    });

    test('should override modal configuration with an input', async () => {
      const fixture = TestBed.createComponent(ModalConfigOverrideHost);
      await fixture.whenStable();

      const ref = fixture.componentInstance.modal().open();
      await fixture.whenStable();
      const closeButton = fixture.nativeElement.querySelector('.df-modal-close') as HTMLButtonElement;

      expect(getModalState(fixture.componentInstance.modal()).ariaCloseButtonLabel()).toBe('Close configured modal');
      expect(closeButton.ariaLabel).toBe('Close configured modal');

      ref.close();
      await ref.outcome;
    });
  });

  describe('imperative API and outputs', () => {
    test('should destroy open content with its declarative host', async () => {
      declarativeContentDestroyed.mockClear();
      const fixture = TestBed.createComponent(ModalLifecycleOwnerHost);
      await fixture.whenStable();

      const modal = fixture.componentInstance.modal();
      const dismissedEmit = vi.spyOn(modal.dismissed, 'emit');
      const ref = modal.open();
      await fixture.whenStable();

      expect(declarativeContentDestroyed).not.toHaveBeenCalled();

      fixture.destroy();

      expect(declarativeContentDestroyed).toHaveBeenCalledOnce();
      expect(dismissedEmit).not.toHaveBeenCalled();
      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'programmatic' });
      await expect(ref.hidden).resolves.toBeUndefined();
    });

    test('should provide an injectable modal API to its content', async () => {
      const fixture = TestBed.createComponent(ModalApiHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const result = { saved: true };

      expect(component.modal().isOpen()).toBe(false);

      const ref = component.modal().open<typeof result>();
      await fixture.whenStable();
      const modal = component.probe().modal;
      expect(modal.isOpen()).toBe(true);

      modal.close(result);

      await expect(ref.outcome).resolves.toEqual({ status: 'closed', result });
      expect(modal.isOpen()).toBe(false);
    });

    test('should open and close with a result', async () => {
      const fixture = TestBed.createComponent(ModalLifecycleHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const modal = component.modal();
      const result = { saved: true };

      expect(modal.isOpen()).toBe(false);

      const ref = modal.open<typeof result>();

      expect(modal.isOpen()).toBe(true);

      modal.close(result);

      await expect(ref.outcome).resolves.toEqual({ status: 'closed', result });
      expect(modal.isOpen()).toBe(false);
      expect(component.onClosed).toHaveBeenCalledOnce();
      expect(component.onClosed).toHaveBeenCalledWith(result);
      expect(component.onDismissed).not.toHaveBeenCalled();
    });

    test('should emit shown after opening and hidden after closing', async () => {
      const fixture = TestBed.createComponent(ModalLifecycleHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const modal = component.modal();
      modal.open();

      await vi.waitFor(() => expect(component.onShown).toHaveBeenCalledOnce());
      expect(component.onHidden).not.toHaveBeenCalled();

      modal.close();

      await vi.waitFor(() => expect(component.onHidden).toHaveBeenCalledOnce());
      expect(component.onShown).toHaveBeenCalledOnce();
    });

    test('should dismiss with a reason', async () => {
      const fixture = TestBed.createComponent(ModalLifecycleHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const modal = component.modal();
      const ref = modal.open();

      modal.dismiss('cancel');

      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'cancel' });
      expect(modal.isOpen()).toBe(false);
      expect(component.onDismissed).toHaveBeenCalledOnce();
      expect(component.onDismissed).toHaveBeenCalledWith('cancel');
      expect(component.onClosed).not.toHaveBeenCalled();
    });

    test('should use the programmatic dismissal reason by default', async () => {
      const fixture = TestBed.createComponent(ModalLifecycleHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const modal = component.modal();
      const ref = modal.open();

      modal.dismiss();

      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'programmatic' });
      expect(component.onDismissed).toHaveBeenCalledWith('programmatic');
    });

    test('should forward the user-dismissal policy to the modal widget', async () => {
      const fixture = TestBed.createComponent(ModalDismissalPolicyHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const modal = component.modal();
      const ref = modal.open();
      await fixture.whenStable();
      component.disableUserDismissal.mockClear();

      modal.dismiss('cancel');

      expect(component.disableUserDismissal).toHaveBeenCalledOnce();
      expect(component.disableUserDismissal).toHaveBeenCalledWith('cancel');
      expect(modal.isOpen()).toBe(true);

      modal.dismiss();
      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'programmatic' });
      expect(component.disableUserDismissal).toHaveBeenCalledOnce();
    });
  });

  describe('action directives', () => {
    test('should close with a result', async () => {
      const fixture = TestBed.createComponent(ModalActionsHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const ref = component.modal().open<typeof component.result>();
      await fixture.whenStable();
      const button = fixture.nativeElement.querySelector('#close-with-result') as HTMLButtonElement;
      component.disableUserDismissal.mockClear();

      expect(button.type).toBe('button');

      button.click();

      await expect(ref.outcome).resolves.toEqual({ status: 'closed', result: component.result });
      expect(component.disableUserDismissal).not.toHaveBeenCalled();
    });

    test('should close with undefined when no result is provided', async () => {
      const fixture = TestBed.createComponent(ModalActionsHost);
      await fixture.whenStable();

      const ref = fixture.componentInstance.modal().open();
      await fixture.whenStable();
      (fixture.nativeElement.querySelector('#close-without-result') as HTMLButtonElement).click();

      await expect(ref.outcome).resolves.toEqual({ status: 'closed', result: undefined });
    });

    test('should dismiss with cancel', async () => {
      const fixture = TestBed.createComponent(ModalActionsHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;
      const ref = component.modal().open();
      await fixture.whenStable();
      const button = fixture.nativeElement.querySelector('#dismiss') as HTMLButtonElement;
      component.disableUserDismissal.mockClear();

      expect(button.type).toBe('button');
      button.click();

      await expect(ref.outcome).resolves.toEqual({ status: 'dismissed', reason: 'cancel' });
      expect(component.disableUserDismissal).toHaveBeenCalledWith('cancel');
    });
  });

  describe('lazy declarative content', () => {
    test('should create content once for the active opening and destroy it after hidden', async () => {
      lazyContentCreated.mockClear();
      const fixture = TestBed.createComponent(ModalLazyContentHost);
      await fixture.whenStable();

      const component = fixture.componentInstance;

      expect(lazyContentCreated).not.toHaveBeenCalled();
      expect(fixture.nativeElement.textContent).not.toContain('Lazy modal content');

      const firstRef = component.modal().open();
      const repeatedRef = component.modal().open();

      expect(repeatedRef).toBe(firstRef);
      expect(lazyContentCreated).toHaveBeenCalledOnce();
      expect(fixture.nativeElement.textContent).toContain('Lazy modal content');
      expect(fixture.nativeElement.querySelector('dialog').open).toBe(true);
      (fixture.nativeElement.querySelector('#lazy-close') as HTMLButtonElement).click();

      await expect(firstRef.outcome).resolves.toEqual({ status: 'closed', result: undefined });
      await firstRef.hidden;
      expect(fixture.nativeElement.textContent).not.toContain('Lazy modal content');
      expect(fixture.nativeElement.querySelector('dialog').open).toBe(false);
    });
  });
});
