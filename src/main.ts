import './ui/styles.css';

let refreshing = false;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });
}

const root = document.getElementById('app');
if (root) root.textContent = 'Loading ElemamACC…';

void import('./ui/app.js')
  .then(({ initApp }) => initApp())
  .catch((err: unknown) => {
    if (!root) return;
    root.textContent =
      err instanceof Error ? `Application failed to load: ${err.message}` : 'Application failed to load.';
  });
