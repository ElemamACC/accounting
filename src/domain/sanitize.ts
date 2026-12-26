export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeImportedText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  let cleaned = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    cleaned += code < 32 || code === 127 ? ' ' : input[i]!;
  }
  const sliced = cleaned.trim().slice(0, maxLength);
  return escapeHtml(sliced);
}

export function wrapLtrNumber(value: string | number): string {
  const safe = escapeHtml(String(value));
  return `<bdi dir="ltr">${safe}</bdi>`;
}
