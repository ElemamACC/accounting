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
  sectors: () => import('./views/sectorCasesView.js'),
  workspace: () => import('./views/workspaceView.js'),
  roadmap: () => import('./views/roadmapView.js'),
  academyExtras: () => import('./views/learningExtrasView.js'),
  dataLab: () => import('./views/dataLabView.js'),
  homeExperience: () => import('./views/homeView.js'),
  careerTools: () => import('./views/careerToolsView.js'),
  cv: () => import('./views/cvView.js')
} as const;

export type LazyViewName = Exclude<keyof typeof VIEW_REGISTRY, 'workspace' | 'roadmap' | 'academyExtras' | 'dataLab' | 'homeExperience' | 'careerTools'>;
