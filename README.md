# BUSSID Mods Hub V6.1 — React + Vite

Migration of the single-file `index.html` (Frozen Winter Edition) to a React 18 + Vite 5 project.
This is a **migration, not a redesign**: the UI is pixel-identical to the original (verified, see `MIGRATION_REPORT.md`).

## Technologies
React 18, Vite 5 (`@vitejs/plugin-react`), Font Awesome 6.5.1 (now bundled locally), Firebase 10.14.0 compat SDKs and EmailJS v3 (CDN, as in the original).

## Quick start
```bash
npm install
npm run dev        # development server (http://localhost:5173)
npm run build      # production build -> dist/
npm run preview    # serve the production build locally
```

## How the project is organised
```
index.html                 head metadata, CDN SDKs, flash-free theme script (bmh-prefs), #root
vite.config.js             React plugin + `legacyScripts` plugin (script ordering, see below)
public/                    manifest.json, sw.js, icons (PWA)
public/legacy/             the ORIGINAL application logic, verbatim, as ordered classic scripts
  01-app-core.js           main app (Firebase, auth, posts, chat, admin, ...)
  02-sw-register.js        service-worker registration
  03..10-bmh-*.js          layered feature scripts (enhance, v6, v7, v8, v9, v62, Z+, i18n EN/বাংলা)
src/
  main.jsx                 synchronous React render + CSS imports (original order)
  App.jsx                  original <body> composition (#app > #main > views ...)
  pages/                   the 20 views (HomeView, CreateView, AdminView, ...)
  components/              Screens/, Modals/, Navbar/, Support/, Effects/, common/
  styles/                  reset, variables, global, enhance, winter, v61 (original <style> blocks, order preserved)
  utils/legacyHandlers.js  legacy()/nativeOn(): keeps `this`, `event`, `return false` of inline handlers
tools/migrate-from-html.mjs   the converter that produced src/ and public/legacy/ (kept for reference/re-runs)
reference/original/index.html the untouched original
tests/                     Chromium comparison tests (original vs build)
```

## Important: why the original JavaScript is kept as classic scripts
The original is ~1 MB of tightly coupled imperative code (357+ functions in the main script alone, 246 `innerHTML`
assignments, ~230 inline handlers that call functions by bare name; later scripts patch globals defined by earlier ones).
Rewriting it into hooks/state could not be done without changing behaviour. So the markup is React components, but the logic
runs unchanged in the shared global scope, in the original order, before `DOMContentLoaded`.
**Do not** remove `defer`, reorder the numbered files, or convert them to ES modules without migrating everything they share.
React components are static and render once; the legacy code owns all later DOM updates.

## Configuration
No environment variables are required; all integration points are exactly as in the original (inside `public/legacy/01-app-core.js`):
Firebase project config (line ~6), ImgBB upload key (~14), EmailJS ids (~9613), FCM/VAPID (~77), auto-post bot URL (~8159),
AI chat endpoint `AI_CHAT_ENDPOINT` (~9417, **a placeholder `YOUR-SUBDOMAIN` in the original** — set it to your deployed Worker).
Note these values are visible to every visitor of a client-side app; restrict keys by domain/quota in their provider consoles.

## PWA (installable app) — included
Live URL this build targets: https://parvez292.github.io/Bussid-Mods-Hub/ (works at any path; paths are relative).
| File | Purpose |
|---|---|
| `public/manifest.json` | name, colours, `standalone` display, icons (192, 512, maskable 512) |
| `public/sw.js` | service worker: precaches the app shell, works offline, network-first pages, caches pinned CDN libs/fonts, never caches Firebase/APIs/uploads; push handlers ready |
| `public/icon-192.png`, `public/icons/*` | app icons (generated from the same bus glyph + gradient as the loading screen) |
| `vite.config.js` (`pwaServiceWorker`) | injects the build's file list + a content hash into `dist/sw.js` so every deploy updates the cache automatically |

Install: Android/Chrome/Edge — menu → *Install app*; iPhone — Safari → Share → *Add to Home Screen*.
To replace the icons, overwrite the PNGs in `public/` keeping the same names and sizes.
Push notifications are **not active** (as in the original): the Firebase *messaging* SDK is not loaded and `FCM_VAPID_KEY` in `01-app-core.js` is still `PASTE_YOUR_VAPID_PUBLIC_KEY_HERE`. To enable: add `firebase-messaging-compat.js` to `index.html` next to the other Firebase scripts and paste your VAPID key; `sw.js` already handles incoming pushes.

## Deployment (GitHub Pages — automatic)
1. Upload the project (contents of this folder, **not** `node_modules`/`dist`) to your repo `parvez292/Bussid-Mods-Hub`, branch `main`. Make sure the hidden folder `.github/workflows/` is uploaded.
2. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions** (one time).
3. Every push to `main` runs `.github/workflows/deploy.yml` (npm ci → build → publish `dist/`). Watch it in the **Actions** tab.
4. **Firebase Console → Authentication → Settings → Authorized domains → add `parvez292.github.io`** (login fails without this).
Other static hosts (Netlify, Firebase Hosting, …) also work: publish the `dist/` folder over HTTPS.

## Tests
```bash
tests/setup.sh      # once: local pinned CDN copies, playwright, chromium
tests/run_all.sh    # build + markup fidelity + handler/UI differential + visual parity + PWA (installability, offline)
```
