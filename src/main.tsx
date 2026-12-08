import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (
      msg.includes('OverQuotaMapError') ||
      msg.includes('QuotaExceededError') ||
      msg.includes('OVER_QUERY_LIMIT') ||
      msg.includes('RESOURCE_EXHAUSTED')
    ) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };
}

if ('serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    void (async () => {
      try {
        const hadController = Boolean(navigator.serviceWorker.controller);
        const regs = await navigator.serviceWorker.getRegistrations();
        let unregistered = false;
        for (const reg of regs) {
          const ok = await reg.unregister();
          if (ok) unregistered = true;
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter(
                (key) =>
                  key === 'app-code-cache' ||
                  key === 'app-pages-cache' ||
                  key.startsWith('workbox-')
              )
              .map((key) => caches.delete(key))
          );
        }
        if ((hadController || unregistered) && !sessionStorage.getItem('__dev_sw_cleaned_v1')) {
          sessionStorage.setItem('__dev_sw_cleaned_v1', '1');
          window.location.reload();
        }
      } catch {
        // Ignore cleanup issues in restricted contexts
      }
    })();
  } else {
    registerSW({
      immediate: true,
      onOfflineReady() {
        try {
          window.dispatchEvent(new CustomEvent('pwa-offline-ready'));
        } catch {
          // Ignore
        }
      },
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
