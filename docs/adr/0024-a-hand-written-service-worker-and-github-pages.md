# ADR 0024 — A hand-written service worker, deployed to GitHub Pages

**Status:** accepted
**Date:** 2026-12-07

## Context

Phase 8 asks for full offline capability, installability and a deployment with CI. The brief
names `vite-plugin-pwa`, which was never installed: it would be a new dependency with Workbox
behind it. There was no git remote, so `ci.yml` had never run.

Bench's offline problem is unusually small. The route lives in the hash, so there is one HTML
file and no navigation fallback to configure. Every built file is content-hashed. Nothing is
fetched from another origin at runtime.

## Decision

Alexander chose a hand-written service worker and GitHub Pages from a public repository.

- **`build/sw-template.js`** is the worker: on install it caches every file of its build or
  fails as a whole; on activate it deletes earlier `bench-*` caches and takes over open pages; a
  navigation is answered with the cached `index.html`; a build file comes from the cache, and
  anything else from the network. A new build waits until the page posts `skip-waiting`.
- **`build/service-worker.ts`** is a Vite plugin that writes `dist/sw.js` from the template, with
  the build's file list and a version derived from it. It skips the build manifest, the `.woff`
  and `.ttf` copies of fonts that every supported browser replaces with `.woff2`, and the Plex
  Cyrillic and Vietnamese subsets. It keeps Greek, which holds Ω, τ and φ. The list is about
  90 files and 1.5 MB.
- **`src/pwa/service-worker.ts`** registers it in production only and drives a corner notice:
  "saved for offline use" on the first install, and "a new version is ready" with a Reload button
  when a newer build waits. It never reloads by itself, so a half-filled calculator is not swapped
  out. It checks for a new build when the app comes back to the foreground, because an installed
  app left open never navigates.
- **Installability:** `public/manifest.webmanifest`, `standalone`, graphite theme colour, and
  icons drawn by `scripts/make-icons.mjs`. The script writes the same geometry as an SVG and as
  the 192, 512, maskable and Apple touch PNGs, with its own rasteriser and PNG encoder. The icon
  is a slashed zero over a signal rule: the readout's own numeral and its "derived" mark.
- **`base: './'`**, so one build works at a domain's root and under a Pages project path.
- **Deploy is a job in `ci.yml`**: a push to `main` that passes the whole gate uploads
  `apps/web/dist` and deploys it. What is deployed is exactly what was tested. Pull requests run
  the gate only.

## Consequences

- No new dependency, and the worker is about 70 lines, tested by running the real template
  against a fake `self` (`build/service-worker.test.ts`).
- What the cache-first strategy costs: an update is seen on the second visit, after the notice.
  That is the right trade for a lecture hall's Wi-Fi.
- Pages from a free account needs a public repository. Commits from Phase 8 on use the GitHub
  noreply address; earlier commits keep the address they were made with, since rewriting
  history was not asked for.
- The dev server never registers the worker. Check offline behaviour against `vite preview` of a
  real build: load it, stop the server, reload.
