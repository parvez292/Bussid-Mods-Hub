# Project status

**State: migration complete; verified offline against the original in Chromium.**

| Task | Status |
|---|---|
| Analyse original (markup, 4 CSS blocks, 11 scripts, deps) | Done |
| Vite + React project, folder structure | Done |
| Markup -> 51 JSX components, App.jsx | Done |
| CSS -> 6 ordered stylesheets | Done |
| JS -> 10 ordered legacy scripts + head theme script | Done |
| `npm install` / `npm run build` / dev server | Done, pass |
| Comparison tests (markup, handlers, UI, visual) | Done, pass |
| PWA: manifest, service worker, icons, deploy workflow | Done, PWA test passes |
| README, MIGRATION_REPORT, ZIP | Done |

## Open items (need your input, not migration work)
1. GitHub: Settings -> Pages -> Source = GitHub Actions; Firebase Auth -> authorized domain `parvez292.github.io`.
2. Set `AI_CHAT_ENDPOINT` and (optional) push: VAPID key + messaging SDK (placeholders in the original).
3. Test logged-in flows against your real Firebase project (see MIGRATION_REPORT "Not verified").

## Resume instructions
Nothing is half-done. To re-run the converter on a newer index.html:
`npm install && node tools/migrate-from-html.mjs <new index.html> .` (overwrites src/components, src/pages, src/styles, public/legacy), then `tests/run_all.sh`.
