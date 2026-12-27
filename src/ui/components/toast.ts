let activeToast: HTMLElement | null = null;

export function showToast(message: string): void {
  activeToast?.remove();
  const toast = document.createElement('div');
  toast.className = 'app-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = message;
  document.body.appendChild(toast);
  activeToast = toast;
  window.setTimeout(() => {
    toast.remove();
    if (activeToast === toast) activeToast = null;
  }, 2800);
}
