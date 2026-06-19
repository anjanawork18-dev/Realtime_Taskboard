import React from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from 'react-error-boundary';
import App from '@/app/App';
import { primaryButton } from '@/shared/lib/uiClasses';
import '@/app/styles.css';

function ErrorFallback({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-board-bg p-6 text-board-text">
      <div className="max-w-xl rounded-lg border border-board-border bg-board-panel p-6 shadow-board dark:shadow-board-dark">
        <h1 className="text-2xl font-extrabold">Something went wrong</h1>
        <p className="mt-2 text-board-muted">{error.message}</p>
        <button className={`${primaryButton} mt-4`} type="button" onClick={resetErrorBoundary}>
          Try again
        </button>
      </div>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.DEV) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister();
    }
  });
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
