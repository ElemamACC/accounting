import {
  filterWorkspaceResources,
  getWorkspace,
  WORKSPACE_IDS,
  type WorkspaceDefinition
} from '../../domain/workspaces.js';
import type { Lang } from '../../domain/types.js';
import './workspaces.css';

const CONTENT_URL = './library/workspaces.json';
const TOOL_LABELS: Record<string, { ar: string; en: string }> = {
  journals: { ar: 'القيود اليومية', en: 'Journal entries' },
  reconciliations: { ar: 'المطابقات', en: 'Reconciliations' },
  statements: { ar: 'القوائم المالية', en: 'Financial statements' },
  'inventory-costing': { ar: 'تكلفة المخزون', en: 'Inventory costing' },
  'variance-analysis': { ar: 'تحليل الانحرافات', en: 'Variance analysis' },
  'break-even': { ar: 'تحليل التعادل', en: 'Break-even analysis' },
  'tax-reconciliation': { ar: 'المطابقة الضريبية', en: 'Tax reconciliation' },
  'deferred-tax': { ar: 'الضريبة المؤجلة', en: 'Deferred tax' },
  'zakat-workpaper': { ar: 'ورقة عمل زكوية تعليمية', en: 'Educational zakat workpaper' },
  'control-matrix': { ar: 'مصفوفة الرقابة', en: 'Control matrix' },
  'audit-evidence': { ar: 'أدلة المراجعة', en: 'Audit evidence' },
  'close-checklist': { ar: 'قائمة الإقفال', en: 'Closing checklist' },
  'financial-ratios': { ar: 'النسب المالية', en: 'Financial ratios' },
  'cash-forecast': { ar: 'التنبؤ النقدي', en: 'Cash forecast' },
  'master-budget': { ar: 'الموازنة الشاملة', en: 'Master budget' }
};

export async function renderWorkspaceView(lang: Lang, onBack: () => void): Promise<HTMLElement> {
  const ar = lang === 'ar';
  const root = document.createElement('main');
  root.className = 'card';
  const title = document.createElement('h2');
  title.textContent = ar ? 'مساحات العمل' : 'Workspaces';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn';
  back.textContent = ar ? 'العودة للمكتبة' : 'Back to library';
  back.onclick = onBack;
  root.append(title, back);
  try {
    const response = await fetch(CONTENT_URL);
    if (!response.ok) throw new Error('Workspace content unavailable.');
    const raw: unknown = await response.json();
    if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { workspaces?: unknown }).workspaces)) {
      throw new Error('Workspace content is invalid.');
    }
    const [standardsResponse, exercisesResponse] = await Promise.all([
      fetch('./library/standards.json'),
      fetch('./library/exercises.json')
    ]);
    if (!standardsResponse.ok || !exercisesResponse.ok) throw new Error('Workspace resources unavailable.');
    const standardData = await standardsResponse.json() as {
      standards: { id: string; standard: string; title: { ar: string; en: string }; fourParts: Record<string, { ar: string; en: string }> }[];
    };
    const exerciseData = await exercisesResponse.json() as {
      exercises: { id: string; topic: string; prompt: { ar: string; en: string }; solution: { ar: string; en: string } }[];
    };
    const workspaces = (raw as { workspaces: WorkspaceDefinition[] }).workspaces;
    const grid = document.createElement('div');
    grid.className = 'workspace-grid';
    for (const id of WORKSPACE_IDS) {
      const workspace = getWorkspace(workspaces, id);
      if (!workspace) continue;
      const card = document.createElement('article');
      card.className = 'workspace-card';
      const heading = document.createElement('h3');
      heading.textContent = workspace.title[lang];
      const description = document.createElement('p');
      description.textContent = workspace.description[lang];
      const tools = document.createElement('p');
      tools.textContent = `${ar ? 'الأدوات' : 'Tools'}: ${workspace.tools.map((tool) => TOOL_LABELS[tool]?.[lang] ?? '').filter(Boolean).join(' • ')}`;
      const standards = document.createElement('details');
      const standardsTitle = document.createElement('summary');
      standardsTitle.textContent = `${ar ? 'المعايير المرتبطة' : 'Related standards'} (${workspace.standardIds.length})`;
      standards.appendChild(standardsTitle);
      for (const standard of filterWorkspaceResources(standardData.standards, workspace.standardIds)) {
        const detail = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = `${standard.standard} — ${standard.title[lang]}`;
        const objective = document.createElement('p');
        objective.textContent = standard.fourParts.objective?.[lang] ?? '';
        detail.append(summary, objective);
        standards.appendChild(detail);
      }
      const exercises = document.createElement('details');
      const exercisesTitle = document.createElement('summary');
      exercisesTitle.textContent = `${ar ? 'تمارين محلولة' : 'Solved exercises'} (${workspace.exerciseIds.length})`;
      exercises.appendChild(exercisesTitle);
      for (const exercise of filterWorkspaceResources(exerciseData.exercises, workspace.exerciseIds)) {
        const detail = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = `${exercise.topic} — ${exercise.prompt[lang]}`;
        const solution = document.createElement('p');
        solution.textContent = exercise.solution[lang];
        detail.append(summary, solution);
        exercises.appendChild(detail);
      }
      card.append(heading, description, tools, standards, exercises);
      grid.appendChild(card);
    }
    root.appendChild(grid);
  } catch {
    const error = document.createElement('p');
    error.setAttribute('role', 'alert');
    error.textContent = ar ? 'تعذر تحميل مساحات العمل.' : 'Workspaces could not be loaded.';
    root.appendChild(error);
  }
  return root;
}
