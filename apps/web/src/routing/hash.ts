import { useCallback, useEffect, useState } from 'react';

/**
 * Hash routing, hand-rolled.
 *
 * The brief asks for two things that turn out to be one thing: routes generated from the
 * registry, and tool state serialised into the URL so a configured calculator is shareable.
 * A hash carries both — `#/ohms-law?V=12V&I=500m` — with no router dependency and no server
 * rewrite rules, which matters because this deploys as a static PWA.
 */

export interface Route {
  readonly toolId: string;
  readonly params: Readonly<Record<string, string>>;
}

export const HOME: Route = { toolId: '', params: {} };

export function parseHash(hash: string): Route {
  const withoutHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const cleaned = withoutHash.startsWith('/') ? withoutHash.slice(1) : withoutHash;
  if (cleaned === '') return HOME;

  const [path = '', query = ''] = cleaned.split('?');
  const params: Record<string, string> = {};

  for (const [key, value] of new URLSearchParams(query)) {
    if (value !== '') params[key] = value;
  }

  return { toolId: decodeURIComponent(path), params };
}

export function buildHash(route: Route): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(route.params)) {
    if (value.trim() !== '') query.set(key, value);
  }

  const search = query.toString();
  return `#/${encodeURIComponent(route.toolId)}${search === '' ? '' : `?${search}`}`;
}

export function useHashRoute(): {
  readonly route: Route;
  readonly navigate: (route: Route, options?: { readonly replace?: boolean }) => void;
} {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((next: Route, options: { replace?: boolean } = {}) => {
    const hash = buildHash(next);
    if (hash === window.location.hash) return;

    // Typing into a field replaces rather than pushes, so Back leaves the tool instead of
    // stepping through every keystroke.
    if (options.replace) {
      window.history.replaceState(null, '', hash);
      setRoute(parseHash(hash));
    } else {
      window.location.hash = hash;
    }
  }, []);

  return { route, navigate };
}
