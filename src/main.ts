import './ui/styles.css';

const root = document.getElementById('app');
if (root) root.textContent = 'Loading ElemamACC…';

void import('./ui/app.js')
  .then(({ initApp }) => initApp())
  .catch((err: unknown) => {
    if (!root) return;
    root.textContent =
      err instanceof Error ? `Application failed to load: ${err.message}` : 'Application failed to load.';
  });
