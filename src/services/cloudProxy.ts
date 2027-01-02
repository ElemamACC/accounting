import { fetchWithDeadline } from './deadline.js';
const DAILY_LIMIT = 5;
const STORAGE_KEY = 'elemamacc-cv-proxy-usage-v1';

export interface CloudProxyResponse {
  suggestion: string;
}

export async function requestCVSuggestion(
  endpoint: string,
  text: string,
  explicitConsent: boolean,
  fetcher: typeof fetch = globalThis.fetch
): Promise<CloudProxyResponse> {
  if (!explicitConsent) throw new Error('Consent is required before sending CV text.');
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new TypeError('The configured writing service must use HTTPS.');
  }
  if (text.trim().length === 0 || text.length > 5000) {
    throw new RangeError('CV text is empty or too long.');
  }
  enforceLocalDailyLimit();
  const response = await fetchWithDeadline(fetcher, url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ task: 'cv-phrasing', text })
  });
  if (!response.ok) throw new Error(`Writing service unavailable (${response.status}).`);
  const raw: unknown = await response.json();
  if (!raw || typeof raw !== 'object' || typeof (raw as Record<string, unknown>).suggestion !== 'string') {
    throw new TypeError('Writing service returned an invalid response.');
  }
  return { suggestion: (raw as { suggestion: string }).suggestion.slice(0, 5000) };
}

function enforceLocalDailyLimit(): void {
  const today = new Date().toISOString().slice(0, 10);
  let state: { date: string; count: number } = { date: today, count: 0 };
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' &&
          typeof (parsed as Record<string, unknown>).date === 'string' &&
          Number.isInteger((parsed as Record<string, unknown>).count)) {
        const candidate = parsed as { date: string; count: number };
        if (candidate.date === today) state = candidate;
      }
    }
  } catch {
    throw new Error('Local writing-service usage could not be checked.');
  }
  if (state.count >= DAILY_LIMIT) throw new Error('Daily writing-service limit reached.');
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: today, count: state.count + 1 }));
}