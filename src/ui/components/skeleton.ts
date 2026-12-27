export function createSkeleton(label: string): HTMLElement {
  const skeleton = document.createElement('div');
  skeleton.className = 'skeleton-stack';
  skeleton.setAttribute('role', 'status');
  skeleton.setAttribute('aria-label', label);
  skeleton.setAttribute('aria-busy', 'true');
  for (const width of ['72%', '100%', '86%']) {
    const line = document.createElement('span');
    line.className = 'skeleton-line';
    line.style.width = width;
    skeleton.appendChild(line);
  }
  return skeleton;
}
