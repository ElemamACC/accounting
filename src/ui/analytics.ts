export function configureCloudflareAnalytics(token: string): void {
  if (!token) return;
  if (!/^[A-Za-z0-9_-]{10,}$/.test(token)) {
    throw new Error('Cloudflare Web Analytics token is invalid.');
  }
  if (document.getElementById('cloudflare-web-analytics')) return;
  const script = document.createElement('script');
  script.id = 'cloudflare-web-analytics';
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.async = true;
  script.defer = true;
  script.setAttribute('data-cf-beacon', JSON.stringify({ token }));
  document.head.appendChild(script);
}
