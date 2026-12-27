import './ui/styles.css';

let refreshing = false;
if ('serviceWorker' in navigator) {
  let firstControllerChange = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (firstControllerChange) {
      firstControllerChange = false;
      return;
    }
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  void navigator.serviceWorker.ready
    .then((registration) => {
      const update = () => {
        void registration.update().catch((error: unknown) => {
          console.error('Scheduled service worker update failed', error);
        });
      };
      window.setInterval(update, 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') update();
      });
    })
    .catch((error: unknown) => {
      console.error('Service worker registration is unavailable', error);
    });
}

const root = document.getElementById('app');

function showGlobalError(error: unknown, arMessage: string, enMessage: string): void {
  console.error('Unhandled application error', error);
  const notice = document.createElement('div');
  notice.className = 'app-toast';
  notice.setAttribute('role', 'alert');
  notice.textContent =
    document.documentElement.lang === 'en' ? enMessage : arMessage;
  document.body.appendChild(notice);
}

window.onerror = (message, source, line, column, error) => {
  showGlobalError(
    error ?? { message, source, line, column },
    'حدث خطأ غير متوقع. أعد فتح الصفحة.',
    'An unexpected error occurred. Reopen the page.'
  );
  return true;
};

window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
  showGlobalError(
    event.reason,
    'تعذر إكمال العملية. بياناتك المحفوظة لم تتغير.',
    'The operation could not be completed. Your saved data was not changed.'
  );
});

void import('./ui/app.js')
  .then(({ initApp }) => initApp())
  .catch((err: unknown) => {
    console.error('Application module failed to load', err);
    if (!root) return;
    root.textContent =
      document.documentElement.lang === 'en'
        ? 'The application could not start. Reload the page.'
        : 'تعذر بدء التطبيق. أعد تحميل الصفحة.';
  });
