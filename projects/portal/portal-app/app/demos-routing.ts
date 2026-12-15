import { Routes } from '@angular/router';

export default [
  {
    path: 'skiplinks-basic',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-skiplinks-deprecated-basic').then(
        (m) => m.DfdSkipLinksDeprecatedBasic
      )
  },
  {
    path: 'sidenav-basic-with-icon',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-sidenav-basic-with-icon').then(
        (m) => m.DfDemoSidenavBasicWithIcon
      ),
    loadChildren: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-sidenav-basic-with-icon').then((m) => m.childRoutes)
  },
  {
    path: 'sidenav-basic-no-icon',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-sidenav-basic-no-icon').then(
        (m) => m.DfDemoSidenavBasicNoIcon
      ),
    loadChildren: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-sidenav-basic-no-icon').then((m) => m.childRoutes)
  },
  {
    path: 'scrollspy-basic',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-scrollspy-basic').then((m) => m.DfDemoScrollSpyBasic)
  },
  {
    path: 'scrollspy-status',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-scrollspy-status').then((m) => m.DfDemoScrollSpyStatus)
  },
  {
    path: 'scrollspy-service',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-scrollspy-service').then((m) => m.DfDemoScrollSpyService)
  },
  {
    path: 'pagination-routed',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-pagination-routed').then((m) => m.DfDemoPaginationRouted)
  },
  {
    path: 'pagination-routed-input',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-pagination-routed-input').then(
        (m) => m.DfDemoPaginationRoutedInput
      )
  },
  {
    path: 'pagination-states-sizes',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-pagination-states-sizes').then(
        (m) => m.DfDemoPaginationStatesSizes
      )
  },
  {
    path: 'alert-page',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-alert-deprecated-page').then((m) => m.DfdAlertPage)
  },
  {
    path: 'alert-banner',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-alert-banner').then((m) => m.DfDemoAlertBanner)
  },
  {
    path: 'dark-mode-showcase',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-dark-mode-showcase').then((m) => m.DfDemoDarkModeShowcase)
  },
  {
    path: 'topnav-brand',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-topnav-brand').then((m) => m.DfDemoTopNavBrand)
  },
  {
    path: 'topnav-navigation-flat',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-topnav-navigation-flat').then(
        (m) => m.DfDemoTopNavNavigationFlat
      ),
    loadChildren: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-topnav-navigation-flat').then((m) => m.childRoutes)
  },
  {
    path: 'topnav-navigation-tree',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-topnav-navigation-tree').then(
        (m) => m.DfDemoTopNavNavigationTree
      ),
    loadChildren: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-topnav-navigation-tree').then((m) => m.childRoutes)
  },
  {
    path: 'topnav-quick-actions',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-topnav-quick-actions').then((m) => m.DfDemoTopNavQuickActions)
  },
  {
    path: 'topnav-environment-banner',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-topnav-environment-banner').then(
        (m) => m.DfDemoTopNavEnvironmentBanner
      )
  },
  {
    path: 'cookies',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-pattern-cookies').then((m) => m.DfdPatternCookies)
  },
  {
    path: 'drawer-overlay-basic',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-drawer-overlay-basic').then((m) => m.DfDemoDrawerOverlayBasic)
  },
  {
    path: 'drawer-inline-basic',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-drawer-inline-basic').then((m) => m.DfDemoDrawerInlineBasic)
  },
  {
    path: 'typography-styles',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-fonts-styles').then((m) => m.NgbdFontsStyles)
  },
  {
    path: 'typography-inline',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-fonts-inline').then((m) => m.NgbdFontsInline)
  },
  {
    path: 'typography-blockquotes',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-fonts-blockquote').then((m) => m.NgbdFontsBlockquote)
  },
  {
    path: 'typography-lists',
    loadComponent: () => import('@design-factory/df-portal-demo/tags/df-demo-fonts-list').then((m) => m.NgbdFontsList)
  },
  {
    path: 'typography-overflow',
    loadComponent: () => import('@design-factory/df-portal-demo/tags/df-demo-fonts-wrap').then((m) => m.NgbdFontsWrap)
  },
  {
    path: 'typography-transform',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-fonts-transform').then((m) => m.NgbdFontsTransform)
  },
  {
    path: 'typography-font-weights',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-fonts-weight').then((m) => m.NgbdFontsWeight)
  },
  {
    path: 'datepicker-responsive',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-datepicker-responsive').then(
        (m) => m.DfDemoDatepickerResponsive
      )
  },
  {
    path: 'modal-mobile',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-modal-mobile').then((m) => m.DfDemoModalMobile)
  },
  {
    path: 'tabset-can-select',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-can-select').then((m) => m.DfDemoTabsetCanSelect)
  },
  {
    path: 'tabset-closable',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-closable').then((m) => m.DfDemoTabsetClosable)
  },
  {
    path: 'tabset-navigation',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-navigation').then((m) => m.DfDemoTabsetNavigation),
    loadChildren: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-navigation').then((m) => m.childRoutes)
  },
  {
    path: 'tabset-navigation-matching',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-navigation-matching').then(
        (m) => m.DfDemoTabsetNavigationMatching
      ),
    loadChildren: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-navigation-matching').then((m) => m.childRoutes)
  },
  {
    path: 'tabset-navigation-guard',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-navigation-guard').then(
        (m) => m.DfDemoTabsetNavigationGuard
      ),
    loadChildren: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-navigation-guard').then((m) => m.childRoutes)
  },
  {
    path: 'tabset-navigation-panel',
    loadComponent: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-navigation-panel').then(
        (m) => m.DfDemoTabsetNavigationPanel
      ),
    loadChildren: () =>
      import('@design-factory/df-portal-demo/tags/df-demo-tabset-navigation-panel').then((m) => m.childRoutes)
  }
] satisfies Routes;
