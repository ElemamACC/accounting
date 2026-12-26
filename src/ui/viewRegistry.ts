export const VIEW_REGISTRY = {
  reference: () => import('./referenceView.js'),
  archive: () => import('./archiveView.js'),
  erp: () => import('./erpTaxZakatView.js'),
  packages: () => import('./packagesView.js'),
  about: () => import('./aboutView.js')
} as const;

export type LazyViewName = keyof typeof VIEW_REGISTRY;
