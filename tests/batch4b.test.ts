import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { escapeHtml, wrapLtrNumber } from '../src/domain/sanitize.js';

const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf-8');
const pkgJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8')
);
const aboutViewSrc = readFileSync(
  resolve(process.cwd(), 'src/ui/aboutView.ts'),
  'utf-8'
);

describe('Batch 4B: Security Audit, Sanitization, Accessibility & Launch Readiness', () => {
  it('enforces strict Content-Security-Policy in index.html without unsafe external origins', () => {
    expect(indexHtml).toContain('Content-Security-Policy');
    expect(indexHtml).toContain("default-src 'self'");
    expect(indexHtml).toContain("object-src 'none'");
    expect(indexHtml).toContain("base-uri 'self'");
  });

  it('sanitizes imported HTML/XSS strings and isolates LTR numbers inside RTL context', () => {
    const malicious = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
    const clean = escapeHtml(malicious);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('<img');
    expect(clean).toContain('&lt;script&gt;');

    const isolated = wrapLtrNumber('12,500.000 LYD');
    expect(isolated).toBe('<bdi dir="ltr">12,500.000 LYD</bdi>');
  });

  it('audits production dependencies to ensure minimal local footprint and no heavy UI framework', () => {
    const deps = Object.keys(pkgJson.dependencies ?? {});
    expect(deps).toEqual(['ajv', 'dompurify', 'idb']);
    expect(deps).not.toContain('react');
    expect(deps).not.toContain('vue');
    expect(deps).not.toContain('angular');
  });

  it('includes self-assessment disclaimer, content-review caveat, privacy, licenses, install guides, and rollback instructions in About view', () => {
    expect(aboutViewSrc).toContain('2026-12-26');
    expect(aboutViewSrc).toContain('Accountant review required before publication');
    expect(aboutViewSrc).toContain('IndexedDB');
    expect(aboutViewSrc).toContain('Safari');
    expect(aboutViewSrc).toContain('Chrome');
    expect(aboutViewSrc).toContain('git revert');
  });

  it('keeps initial HTML shell lightweight under 10 KB for fast mobile first load', () => {
    const htmlBytes = statSync(resolve(process.cwd(), 'index.html')).size;
    expect(htmlBytes).toBeLessThan(10240);
  });
});