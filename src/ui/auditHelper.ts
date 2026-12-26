import type { AttemptRecord, Lang, ProjectPackage } from '../domain/types.js';
import { escapeHtml, wrapLtrNumber } from '../domain/sanitize.js';

export function formatSafeProjectTitle(project: ProjectPackage, lang: Lang): string {
  return escapeHtml(project.title[lang]);
}

export function formatSafeNoticeBanner(notice: { ar: string; en: string } | null | undefined, lang: Lang): string {
  if (!notice) return '';
  const text = lang === 'ar' ? notice.ar : notice.en;
  if (!text || !text.trim()) return '';
  return escapeHtml(text.trim());
}

export function formatSafeAttemptMeta(attempt: AttemptRecord, lang: Lang): string {
  const safeVer = wrapLtrNumber(`v${escapeHtml(attempt.projectVersion)}`);
  const safeDate = wrapLtrNumber(escapeHtml(attempt.updatedAt.slice(0, 16).replace('T', ' ')));
  return lang === 'ar' ? `${safeVer} • ${safeDate}` : `${safeVer} • ${safeDate}`;
}

export function applyAuditAccessibility(root: HTMLElement, lang: Lang): void {
  root.setAttribute('role', 'main');
  root.setAttribute(
    'aria-label',
    lang === 'ar' ? 'منصة المدرب المحاسبي التفاعلي' : 'Interactive Accounting Trainer Platform'
  );
}
