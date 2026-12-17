import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Legacy scripts (public/legacy/NN-name.js) are the original application logic, preserved verbatim.
 * They must be CLASSIC scripts (shared global scope: the markup's inline handlers call their
 * functions by bare name) and must execute AFTER React has rendered the markup but BEFORE
 * DOMContentLoaded. `defer` classic scripts and the module entry share one ordered queue, so the
 * legacy tags must come after the module tag. Vite appends its module tag at the very end of <head>
 * during its own HTML pass, so this plugin runs in the 'post' phase and appends the legacy tags
 * after it. The numeric filename prefix defines execution order.
 */
function legacyScripts() {
  let base = './';
  return {
    name: 'legacy-scripts',
    configResolved(cfg) { base = cfg.base.endsWith('/') ? cfg.base : cfg.base + '/'; },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const dir = path.resolve('public/legacy');
        const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
        const tags = files.map((f) => `  <script defer src="${base}legacy/${f}"></script>`).join('\n');
        return html.replace('</head>', `${tags}\n</head>`);
      },
    },
  };
}

/**
 * PWA: after the build, inject the list of emitted files (and a content-based version) into dist/sw.js so the
 * service worker precaches exactly what this build contains. Runs only for `vite build`.
 */
function pwaServiceWorker() {
  let outDir = 'dist';
  return {
    name: 'pwa-service-worker',
    apply: 'build',
    configResolved(cfg) { outDir = cfg.build.outDir; },
    closeBundle() {
      const out = path.resolve(outDir);
      const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
      const files = walk(out).map((f) => path.relative(out, f).split(path.sep).join('/')).filter((f) => f !== 'sw.js' && !f.endsWith('.map'));
      const heavy = (f) => /\.ttf$/.test(f);           // woff2 covers every modern browser; skip the big .ttf fallbacks
      const list = ['./', ...files.filter((f) => !heavy(f))].map((f) => (f === './' ? f : './' + f));
      const crypto = createRequire(import.meta.url)('node:crypto');
      const hash = crypto.createHash('sha1');
      for (const f of files) hash.update(f).update(fs.readFileSync(path.join(out, f)));
      const swPath = path.join(out, 'sw.js');
      let sw = fs.readFileSync(swPath, 'utf8');
      sw = sw.replace('/*__PRECACHE_LIST__*/[]', JSON.stringify(list, null, 2)).replace('__SW_VERSION__', hash.digest('hex').slice(0, 10));
      fs.writeFileSync(swPath, sw);
      console.log(`[pwa] sw.js: precaching ${list.length} files`);
    },
  };
}

// base './' keeps the build relocatable (any sub-path / static host / Capacitor WebView).
export default defineConfig({
  base: './',
  plugins: [react(), legacyScripts(), pwaServiceWorker()],
  build: { outDir: 'dist', sourcemap: false },
});
