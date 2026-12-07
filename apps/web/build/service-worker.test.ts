import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import { buildVersion, fillTemplate, precacheList } from './service-worker.js';

/**
 * The service worker is a plain script copied into the build, so it is tested by running it:
 * the real template, filled the way the plugin fills it, against a fake `self` with a fake
 * Cache Storage (ADR 0024).
 */

// Relative to the package, which is where Vitest runs.
const template = readFileSync('build/sw-template.js', 'utf8');

describe('precacheList', () => {
  it('keeps the build and drops what no supported browser asks for', () => {
    const list = precacheList([
      'index.html',
      'assets/index-abc.js',
      'assets/index-abc.css',
      'assets/KaTeX_Main-Regular-x.woff2',
      'assets/KaTeX_Main-Regular-x.woff',
      'assets/KaTeX_Main-Regular-x.ttf',
      'assets/ibm-plex-sans-latin-wght-normal-x.woff2',
      'assets/ibm-plex-sans-greek-wght-normal-x.woff2',
      'assets/ibm-plex-sans-cyrillic-wght-normal-x.woff2',
      'assets/ibm-plex-mono-vietnamese-400-normal-x.woff2',
      '.vite/manifest.json',
      'manifest.webmanifest',
      'icons/icon-192.png',
    ]);
    expect(list).toEqual([
      './',
      './assets/KaTeX_Main-Regular-x.woff2',
      './assets/ibm-plex-sans-greek-wght-normal-x.woff2',
      './assets/ibm-plex-sans-latin-wght-normal-x.woff2',
      './assets/index-abc.css',
      './assets/index-abc.js',
      './icons/icon-192.png',
      './index.html',
      './manifest.webmanifest',
    ]);
  });
});

describe('buildVersion', () => {
  it('is stable for the same build and different for another', () => {
    expect(buildVersion('a\nb')).toBe(buildVersion('a\nb'));
    expect(buildVersion('a\nb')).not.toBe(buildVersion('a\nc'));
    expect(buildVersion('')).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('fillTemplate', () => {
  it('fills both placeholders and refuses a template it could not fill', () => {
    const filled = fillTemplate(template, 'v1', ['./', './index.html']);
    expect(filled).toContain('const VERSION = "v1";');
    expect(filled).toContain('const PRECACHE = ["./","./index.html"];');
    expect(() => fillTemplate('self.__BENCH_OTHER__', 'v1', [])).toThrow(/placeholder/);
  });
});

// --- running the worker ---------------------------------------------------------------------

const SCOPE = 'https://bench.test/app/';

interface FakeRequest {
  readonly url: string;
  readonly method: string;
  readonly mode: string;
}

function fakeWorker(version: string, files: readonly string[]) {
  const stores = new Map<string, Map<string, string>>();
  const listeners = new Map<string, (event: unknown) => void>();
  const fetch = vi.fn((request: FakeRequest) => Promise.resolve(`network:${request.url}`));
  const skipWaiting = vi.fn();
  const claim = vi.fn(() => Promise.resolve());

  const strip = (url: string) => url.split('?')[0] ?? url;
  const cacheFor = (name: string) => {
    const store = stores.get(name) ?? new Map<string, string>();
    stores.set(name, store);
    return {
      addAll: (urls: readonly string[]) => {
        for (const url of urls) store.set(new URL(url, SCOPE).href, `cached:${url}`);
        return Promise.resolve();
      },
      match: (request: FakeRequest | string, options?: { ignoreSearch?: boolean }) => {
        const url = typeof request === 'string' ? request : request.url;
        return Promise.resolve(store.get(options?.ignoreSearch ? strip(url) : url));
      },
    };
  };

  const self = {
    __BENCH_PRECACHE__: undefined,
    location: { origin: new URL(SCOPE).origin },
    registration: { scope: SCOPE },
    clients: { claim },
    skipWaiting,
    fetch,
    caches: {
      open: (name: string) => Promise.resolve(cacheFor(name)),
      keys: () => Promise.resolve([...stores.keys()]),
      delete: (name: string) => Promise.resolve(stores.delete(name)),
    },
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      listeners.set(type, listener);
    },
  };

  // The worker is a script that registers listeners on `self`; this is the only way to run it
  // as the browser would, with its globals supplied.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const run = new Function('self', fillTemplate(template, version, files)) as (
    scope: typeof self,
  ) => void;
  run(self);

  const dispatch = async (type: string, extra: object = {}) => {
    const pending: Promise<unknown>[] = [];
    let response: Promise<unknown> | undefined;
    listeners.get(type)?.({
      ...extra,
      waitUntil: (promise: Promise<unknown>) => pending.push(promise),
      respondWith: (promise: Promise<unknown>) => {
        response = promise;
      },
    });
    await Promise.all(pending);
    return response === undefined ? undefined : await response;
  };

  const request = (path: string, mode = 'no-cors', method = 'GET'): FakeRequest => ({
    url: new URL(path, SCOPE).href,
    method,
    mode,
  });

  return { stores, dispatch, request, fetch, skipWaiting, claim };
}

describe('the service worker', () => {
  const files = ['./', './index.html', './assets/index-abc.js'];

  it('keeps every file of its build on install', async () => {
    const worker = fakeWorker('v2', files);
    await worker.dispatch('install');
    expect([...(worker.stores.get('bench-v2')?.keys() ?? [])]).toEqual([
      SCOPE,
      `${SCOPE}index.html`,
      `${SCOPE}assets/index-abc.js`,
    ]);
  });

  it('drops earlier builds on activate, leaves other caches alone, and takes over', async () => {
    const worker = fakeWorker('v2', files);
    worker.stores.set('bench-v1', new Map());
    worker.stores.set('someone-else', new Map());
    await worker.dispatch('install');
    await worker.dispatch('activate');
    expect([...worker.stores.keys()].sort()).toEqual(['bench-v2', 'someone-else']);
    expect(worker.claim).toHaveBeenCalled();
  });

  it('answers every navigation with the cached page, whatever the path', async () => {
    const worker = fakeWorker('v2', files);
    await worker.dispatch('install');
    const response = await worker.dispatch('fetch', {
      request: worker.request('./?utm=x', 'navigate'),
    });
    expect(response).toBe('cached:./index.html');
    expect(worker.fetch).not.toHaveBeenCalled();
  });

  it('serves build files from the cache and anything else from the network', async () => {
    const worker = fakeWorker('v2', files);
    await worker.dispatch('install');
    expect(await worker.dispatch('fetch', { request: worker.request('assets/index-abc.js') })).toBe(
      'cached:./assets/index-abc.js',
    );
    expect(await worker.dispatch('fetch', { request: worker.request('assets/font.ttf') })).toBe(
      `network:${SCOPE}assets/font.ttf`,
    );
  });

  it('stays out of other origins and of anything but GET', async () => {
    const worker = fakeWorker('v2', files);
    await worker.dispatch('install');
    const elsewhere = { url: 'https://cdn.test/x.js', method: 'GET', mode: 'cors' };
    expect(await worker.dispatch('fetch', { request: elsewhere })).toBeUndefined();
    const post = worker.request('assets/index-abc.js', 'cors', 'POST');
    expect(await worker.dispatch('fetch', { request: post })).toBeUndefined();
  });

  it('waits for the page to ask before replacing the running build', async () => {
    const worker = fakeWorker('v2', files);
    await worker.dispatch('install');
    expect(worker.skipWaiting).not.toHaveBeenCalled();
    await worker.dispatch('message', { data: 'something else' });
    expect(worker.skipWaiting).not.toHaveBeenCalled();
    await worker.dispatch('message', { data: 'skip-waiting' });
    expect(worker.skipWaiting).toHaveBeenCalledOnce();
  });
});
