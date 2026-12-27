export const VIEW_REGISTRY = {
  reference: () => import('./referenceView.js'),
  archive: () => import('./archiveView.js'),
  erp: () => import('./erpTaxZakatView.js'),
  packages: () => import('./packagesView.js'),
  about: () => import('./aboutView.js'),
  managerial: () => import('./views/managerialView.js'),
  analysis: () => import('./views/analysisView.js'),
  feasibility: () => import('./views/feasibilityView.js'),
  assets: () => import('./views/assetsView.js'),
  toolbox: () => import('./views/toolboxView.js'),
  treasury: () => import('./views/treasuryView.js'),
  trade: () => import('./views/tradeView.js'),
  audit: () => import('./views/auditView.js'),
  readiness: () => import('./views/readinessView.js'),
  library: () => import('./views/libraryView.js'),
  practice: () => import('./views/practiceView.js'),
  sectors: () => import('./views/sectorCasesView.js')
} as const;

export type LazyViewName = keyof typeof VIEW_REGISTRY;
