import { create } from 'zustand';

/**
 * The page's side of the service worker (ADR 0024): register it, say when Bench has been saved
 * for offline use, and say when a newer build is waiting — then swap only when asked, so a
 * calculator half filled in is never reloaded out from under someone.
 */

export type AppUpdate = 'none' | 'offline-ready' | 'update-ready';

export const useAppUpdate = create<{ readonly status: AppUpdate }>(() => ({ status: 'none' }));

let waiting: ServiceWorker | undefined;
let reloadWhenSwapped = false;

export function registerServiceWorker(): void {
  // The dev server serves source, not a build; there is nothing to cache there.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const container = navigator.serviceWorker;

  container.addEventListener('controllerchange', () => {
    if (reloadWhenSwapped) window.location.reload();
  });

  window.addEventListener('load', () => {
    container.register('./sw.js', { scope: './' }).then(watch, () => {
      // No service worker (a private window, an embedded webview): Bench still works online.
    });
  });
}

function watch(registration: ServiceWorkerRegistration): void {
  const installed = (worker: ServiceWorker) => {
    if (navigator.serviceWorker.controller) {
      waiting = worker;
      useAppUpdate.setState({ status: 'update-ready' });
    } else {
      useAppUpdate.setState({ status: 'offline-ready' });
    }
  };

  const track = (worker: ServiceWorker) => {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') installed(worker);
    });
  };

  if (registration.waiting && navigator.serviceWorker.controller) installed(registration.waiting);
  if (registration.installing) track(registration.installing);
  registration.addEventListener('updatefound', () => {
    if (registration.installing) track(registration.installing);
  });

  // An installed app left open for days never navigates, so it never checks for a new build on
  // its own. Coming back to it is the moment to look.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void registration.update().catch(() => undefined);
  });
}

/** Swaps to the waiting build and reloads once it has taken over. */
export function applyUpdate(): void {
  if (!waiting) return;
  reloadWhenSwapped = true;
  waiting.postMessage('skip-waiting');
}

export function dismissUpdate(): void {
  useAppUpdate.setState({ status: 'none' });
}
