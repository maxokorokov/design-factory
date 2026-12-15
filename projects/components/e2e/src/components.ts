import {
  LoaderPO,
  DfLoaderPO,
  DfLoaderLegacyPO,
  PageLoaderPO,
  DfPageLoaderPO,
  DfPageLoaderLegacyPO,
  AccordionPO,
  AlertPO,
  BasePO,
  TagPO,
  TagButtonPO,
  BreadcrumbPO,
  ButtonGroupPO,
  CarouselPO,
  CollapsePO,
  DfAccordionLegacyPO,
  DfAccordionPO,
  DfTagLegacyPO,
  DfTagPO,
  DfTagButtonPO,
  DfBreadcrumbLegacyPO,
  DfBreadcrumbPO,
  DfButtonGroupLegacyPO,
  DfButtonGroupPO,
  DfCarouselLegacyPO,
  DfCollapseLegacyPO,
  DfAlertLegacyPO,
  DfAlertPO,
  DfDatepickerLegacyPO,
  DfDatepickerPO,
  DfDrawerPO,
  DfDropdownLegacyPO,
  DfDropdownPO,
  DfModalLegacyPO,
  DfModalPO,
  DfMultiSelectPO,
  DfSelectPO,
  DfPaginationLegacyPO,
  DfPopoverLegacyPO,
  DfPopoverPO,
  DfRadioLegacyPO,
  DfRadioPO,
  DfRatingLegacyPO,
  DfRatingPO,
  DfScrollspyLegacyPO,
  DfScrollspyPO,
  DfStepperLegacyPO,
  DfStepperPO,
  DfToastLegacyPO,
  DfToastPO,
  DfTooltipLegacyPO,
  DfTooltipPO,
  RadioPO,
  RatingPO,
  ScrollspyPO,
  DfTopnavLegacyPO,
  DfTopnavPO,
  SliderPO,
  DfSliderLegacyPO,
  DfSliderPO,
  DrawerPO,
  DropdownPO,
  ModalPO,
  PaginationPO,
  PopoverPO,
  SidenavPO,
  DfSidenavPO,
  StepperPO,
  TooltipPO,
  ToastPO,
  TopnavPO,
  DfTreePO,
  TreePO,
  DfTreeLegacyPO,
  DfPaginationPO,
  DfTabSetLegacyPO,
  DfTabSetPO,
  DfTabSetNavPO,
  TabSetPO,
  ProgressBarPO,
  DfProgressBarLegacyPO,
  DfProgressBarPO
} from '@design-factory/page-objects';
import type { Fixtures, Locator, Page, PlaywrightTestArgs } from '@playwright/test';

export type ComponentPO<T> = {
  get: (index?: number) => T;
  all: () => Promise<T[]>;
};

type TagPOFactory = (container: Page | Locator) => TagPO;
type TagButtonPOFactory = (container: Page | Locator) => TagButtonPO;

type ComponentConstructor<T extends BasePO> = {
  new (container: Page | Locator, index?: number): T;
};

const createComponentPO = <T extends BasePO>(
  container: Page | Locator,
  ctor: ComponentConstructor<T>,
  collectionSelector = new ctor(container).getComponentSelector()
): ComponentPO<T> => {
  return {
    get: (index = 0) => new ctor(container, index),
    all: async () =>
      Array.from(
        { length: await container.locator(collectionSelector).count() },
        (_, i: number) => new ctor(container, i)
      )
  };
};

export type ComponentFixtures = {
  legacy: boolean;
  LoaderPO: ComponentPO<LoaderPO>;
  PageLoaderPO: ComponentPO<PageLoaderPO>;
  AlertPO: ComponentPO<AlertPO>;
  TagPO: TagPOFactory;
  TagButtonPO: TagButtonPOFactory;
  BreadcrumbPO: ComponentPO<BreadcrumbPO>;
  ButtonGroupPO: ComponentPO<ButtonGroupPO>;
  CarouselPO: ComponentPO<CarouselPO>;
  CollapsePO: ComponentPO<CollapsePO>;
  DatepickerPO: ComponentPO<DfDatepickerPO>;
  DatepickerLegacyPO: ComponentPO<DfDatepickerLegacyPO>;
  RadioPO: ComponentPO<RadioPO>;
  RatingPO: ComponentPO<RatingPO>;
  ScrollspyPO: ComponentPO<ScrollspyPO>;
  AccordionPO: ComponentPO<AccordionPO>;
  SidenavPO: ComponentPO<SidenavPO>;
  SliderPO: ComponentPO<SliderPO>;
  DropdownPO: ComponentPO<DropdownPO>;
  ModalPO: ComponentPO<ModalPO>;
  PaginationPO: ComponentPO<PaginationPO>;
  PopoverPO: ComponentPO<PopoverPO>;
  StepperPO: ComponentPO<StepperPO>;
  TooltipPO: ComponentPO<TooltipPO>;
  ToastPO: ComponentPO<ToastPO>;
  TopnavPO: ComponentPO<TopnavPO>;
  DrawerPO: ComponentPO<DrawerPO>;
  TreePO: ComponentPO<TreePO>;
  TabSetPO: ComponentPO<TabSetPO>;
  TabSetNavPO: ComponentPO<DfTabSetNavPO>;
  ProgressBarPO: ComponentPO<ProgressBarPO>;
  SelectPO: ComponentPO<DfSelectPO>;
  MultiSelectPO: ComponentPO<DfMultiSelectPO>;
};

export const componentFixtures: Fixtures<ComponentFixtures, object, PlaywrightTestArgs> = {
  legacy: [false, { option: true }],
  SelectPO: async ({ page }, use) => {
    await use(createComponentPO(page, DfSelectPO));
  },
  MultiSelectPO: async ({ page }, use) => {
    await use(createComponentPO(page, DfMultiSelectPO));
  },
  LoaderPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<LoaderPO>(page, legacy ? DfLoaderLegacyPO : DfLoaderPO));
  },
  PageLoaderPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<PageLoaderPO>(page, legacy ? DfPageLoaderLegacyPO : DfPageLoaderPO));
  },
  TabSetNavPO: async ({ page }, use) => {
    await use(createComponentPO(page, DfTabSetNavPO));
  },
  TabSetPO: async ({ legacy, page }, use) => {
    await use(createComponentPO(page, legacy ? DfTabSetLegacyPO : DfTabSetPO));
  },
  AlertPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<AlertPO>(page, legacy ? DfAlertLegacyPO : DfAlertPO));
  },
  TagPO: async ({ legacy }, use) => {
    await use((container) => (legacy ? new DfTagLegacyPO(container) : new DfTagPO(container)));
  },
  TagButtonPO: async ({ legacy }, use) => {
    if (legacy) {
      throw new Error('Legacy TagButtonPO is not supported');
    }
    await use((container) => new DfTagButtonPO(container));
  },
  BreadcrumbPO: async ({ legacy, page }, use) => {
    await use(createComponentPO(page, legacy ? DfBreadcrumbLegacyPO : DfBreadcrumbPO));
  },
  ButtonGroupPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<ButtonGroupPO>(page, legacy ? DfButtonGroupLegacyPO : DfButtonGroupPO));
  },
  CarouselPO: async ({ legacy, page }, use) => {
    if (!legacy) {
      throw new Error('CarouselPO is only available in the Legacy project');
    }
    await use(createComponentPO(page, DfCarouselLegacyPO));
  },
  CollapsePO: async ({ legacy, page }, use) => {
    if (!legacy) {
      throw new Error('CollapsePO is only available in the Legacy project');
    }
    await use(createComponentPO(page, DfCollapseLegacyPO));
  },
  DatepickerPO: async ({ legacy, page }, use) => {
    if (legacy) {
      throw new Error('Legacy DatepickerPO is not supported, use DatepickerLegacyPO');
    }
    await use(createComponentPO(page, DfDatepickerPO));
  },
  DatepickerLegacyPO: async ({ legacy, page }, use) => {
    if (!legacy) {
      throw new Error('DatepickerLegacyPO is only available in the Legacy project');
    }
    await use(createComponentPO(page, DfDatepickerLegacyPO));
  },
  RatingPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<RatingPO>(page, legacy ? DfRatingLegacyPO : DfRatingPO));
  },
  RadioPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<RadioPO>(page, legacy ? DfRadioLegacyPO : DfRadioPO));
  },
  ScrollspyPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<ScrollspyPO>(page, legacy ? DfScrollspyLegacyPO : DfScrollspyPO));
  },
  AccordionPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<AccordionPO>(page, legacy ? DfAccordionLegacyPO : DfAccordionPO));
  },
  DropdownPO: async ({ legacy, page }, use) => {
    await use(
      legacy ? createComponentPO(page, DfDropdownLegacyPO) : createComponentPO(page, DfDropdownPO, '.df-dropdown-host')
    );
  },
  ModalPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<ModalPO>(page, legacy ? DfModalLegacyPO : DfModalPO));
  },
  PaginationPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<PaginationPO>(page, legacy ? DfPaginationLegacyPO : DfPaginationPO));
  },
  PopoverPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<PopoverPO>(page, legacy ? DfPopoverLegacyPO : DfPopoverPO));
  },
  SliderPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<SliderPO>(page, legacy ? DfSliderLegacyPO : DfSliderPO));
  },
  StepperPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<StepperPO>(page, legacy ? DfStepperLegacyPO : DfStepperPO));
  },
  TooltipPO: async ({ legacy, page }, use) => {
    await use(createComponentPO(page, legacy ? DfTooltipLegacyPO : DfTooltipPO));
  },
  ToastPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<ToastPO>(page, legacy ? DfToastLegacyPO : DfToastPO));
  },
  SidenavPO: async ({ legacy, page }, use) => {
    if (legacy) {
      throw new Error('Legacy SidenavPO is not supported');
    }
    await use(createComponentPO(page, DfSidenavPO));
  },
  TopnavPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<TopnavPO>(page, legacy ? DfTopnavLegacyPO : DfTopnavPO));
  },
  DrawerPO: async ({ page }, use) => {
    await use(createComponentPO(page, DfDrawerPO));
  },
  TreePO: async ({ legacy, page }, use) => {
    await use(createComponentPO<TreePO>(page, legacy ? DfTreeLegacyPO : DfTreePO));
  },
  ProgressBarPO: async ({ legacy, page }, use) => {
    await use(createComponentPO<ProgressBarPO>(page, legacy ? DfProgressBarLegacyPO : DfProgressBarPO));
  }
};
