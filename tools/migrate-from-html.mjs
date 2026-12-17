#!/usr/bin/env node
/**
 * One-shot migration tool: single-file HTML app  ->  React + Vite project files.
 *
 *   node tools/migrate-from-html.mjs <path/to/index.html> <project-root>
 *
 * It does NOT redesign anything. It:
 *   1. extracts every <style> block, in source order, into src/styles/*.css
 *   2. extracts every inline <script> (except the flash-free theme script that
 *      must stay in <head>) verbatim into public/legacy/NN-name.js
 *   3. parses the <body> markup with a real HTML parser and writes it out as JSX
 *      components (src/components/**, src/pages/**) + src/App.jsx
 *
 * The output is committed to the repo; this tool is kept only as a record of how
 * the migration was produced and so it can be re-run against a newer index.html.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'htmlparser2';

const [, , srcPath, root] = process.argv;
if (!srcPath || !root) {
  console.error('usage: migrate-from-html.mjs <index.html> <project-root>');
  process.exit(1);
}
const html = fs.readFileSync(srcPath, 'utf8');
const W = (rel, data) => {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
  return p;
};
const report = { styles: [], scripts: [], components: [], warnings: [] };

/* ------------------------------------------------------------------ */
/* 1. STYLES                                                           */
/* ------------------------------------------------------------------ */
const styleRe = /<style\b([^>]*)>([\s\S]*?)<\/style>/g;
const styles = [...html.matchAll(styleRe)].map((m) => ({
  id: (m[1].match(/id="([^"]+)"/) || [])[1] || null,
  css: m[2].replace(/^\n/, '').replace(/\s+$/, '') + '\n',
}));
if (styles.length !== 4) report.warnings.push(`expected 4 <style> blocks, found ${styles.length}`);

// Main block is split ONLY at its leading boundaries (reset | :root variables | rest)
// so cascade order is untouched.
{
  const main = styles[0].css;
  const rootStart = main.indexOf(':root');
  let depth = 0, i = main.indexOf('{', rootStart), rootEnd = -1;
  for (; i < main.length; i++) {
    if (main[i] === '{') depth++;
    else if (main[i] === '}' && --depth === 0) { rootEnd = i + 1; break; }
  }
  const reset = main.slice(0, rootStart).trimEnd() + '\n';
  const vars = main.slice(rootStart, rootEnd) + '\n';
  const rest = main.slice(rootEnd).replace(/^\s*\n/, '');
  W('src/styles/reset.css', '/* Original <style> block #1 — part 1/3: global reset & utility */\n' + reset);
  W('src/styles/variables.css', '/* Original <style> block #1 — part 2/3: :root design tokens */\n' + vars);
  W('src/styles/global.css', '/* Original <style> block #1 — part 3/3: base, layout, components, responsive (source order preserved) */\n' + rest);
  report.styles.push('reset.css', 'variables.css', 'global.css');
}
const styleNames = { 'bmh-enhance': 'enhance.css', 'bmh-winter': 'winter.css', 'bmh-v61': 'v61.css' };
for (const s of styles.slice(1)) {
  const name = styleNames[s.id] || `${s.id}.css`;
  W(`src/styles/${name}`, `/* Original <style id="${s.id}"> block */\n` + s.css);
  report.styles.push(name);
}

/* ------------------------------------------------------------------ */
/* 2. SCRIPTS                                                          */
/* ------------------------------------------------------------------ */
const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const inline = [...html.matchAll(scriptRe)]
  .map((m) => ({ attrs: m[1], id: (m[1].match(/id="([^"]+)"/) || [])[1] || null, code: m[2], index: m.index }))
  .filter((s) => !/\ssrc=/.test(s.attrs));
const prefs = inline.find((s) => s.id === 'bmh-prefs');
W('tools/generated/bmh-prefs.inline.js', prefs.code);
const legacyNames = { null: 'app-core' };
let n = 0;
for (const s of inline) {
  if (s.id === 'bmh-prefs') continue;
  n++;
  let name;
  if (s.id) name = s.id;
  else if (/serviceWorker\.register/.test(s.code) && s.code.length < 1000) name = 'sw-register';
  else name = legacyNames[null];
  const file = `${String(n).padStart(2, '0')}-${name}.js`;
  const line = html.slice(0, s.index).split('\n').length;
  W(`public/legacy/${file}`, `/* Migrated verbatim from inline <script${s.id ? ` id="${s.id}"` : ''}> (original index.html line ${line}). Classic script: shares global scope with the other legacy scripts. */\n` + s.code.replace(/^\n/, ''));
  report.scripts.push({ file, bytes: s.code.length, line });
}

/* ------------------------------------------------------------------ */
/* 3. MARKUP -> JSX                                                    */
/* ------------------------------------------------------------------ */
const bodyOpen = html.match(/<body\b[^>]*>/);
const bodyStart = bodyOpen.index + bodyOpen[0].length;
const firstBodyScript = html.indexOf('<script', bodyStart);
const markup = html.slice(bodyStart, firstBodyScript);
const doc = parseDocument(markup, { lowerCaseTags: false, lowerCaseAttributeNames: false, withStartIndices: true });

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const BOOL = new Set(['disabled', 'readonly', 'required', 'multiple', 'checked', 'selected', 'autofocus', 'hidden', 'open', 'controls', 'autoplay', 'muted', 'loop', 'playsinline', 'allowfullscreen', 'novalidate', 'reversed', 'default', 'itemscope']);
const ATTR = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', maxlength: 'maxLength', minlength: 'minLength', readonly: 'readOnly',
  autocomplete: 'autoComplete', colspan: 'colSpan', rowspan: 'rowSpan', contenteditable: 'contentEditable', spellcheck: 'spellCheck',
  crossorigin: 'crossOrigin', srcset: 'srcSet', allowfullscreen: 'allowFullScreen', frameborder: 'frameBorder', enterkeyhint: 'enterKeyHint',
  inputmode: 'inputMode', autocapitalize: 'autoCapitalize', autofocus: 'autoFocus', referrerpolicy: 'referrerPolicy', playsinline: 'playsInline',
  accesskey: 'accessKey', novalidate: 'noValidate', datetime: 'dateTime', hreflang: 'hrefLang', usemap: 'useMap', cellpadding: 'cellPadding',
  cellspacing: 'cellSpacing', charset: 'charSet', formaction: 'formAction', srcdoc: 'srcDoc', autoplay: 'autoPlay', 'xlink:href': 'xlinkHref',
};
const EVENT = {
  click: 'Click', dblclick: 'DoubleClick', change: 'Change', input: 'Input', keydown: 'KeyDown', keyup: 'KeyUp', keypress: 'KeyPress', blur: 'Blur',
  focus: 'Focus', scroll: 'Scroll', error: 'Error', load: 'Load', submit: 'Submit', mouseover: 'MouseOver', mouseout: 'MouseOut',
  mouseenter: 'MouseEnter', mouseleave: 'MouseLeave', mousedown: 'MouseDown', mouseup: 'MouseUp', touchstart: 'TouchStart', touchend: 'TouchEnd',
  touchmove: 'TouchMove', contextmenu: 'ContextMenu',
};
const NO_WS_PARENTS = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'colgroup', 'select', 'optgroup', 'datalist', 'ul', 'ol']);
// <ul>/<ol> accept whitespace in React, but only keep it if it already exists in source (cheap & faithful) -> removed from this set below.
NO_WS_PARENTS.delete('ul'); NO_WS_PARENTS.delete('ol');

const BLOCK = new Set(['div', 'section', 'article', 'header', 'footer', 'nav', 'main', 'aside', 'ul', 'ol', 'li', 'form', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button']);
const I = (n) => '  '.repeat(n);
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const collapse = (t) => t.replace(/[ \t\r\n\f]+/g, ' ');
const lit = (s) => JSON.stringify(s).replace(/\u00a0/g, '\\u00a0').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

function splitDecls(css) {
  const out = []; let cur = '', depth = 0, q = null;
  for (const ch of css) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ';' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}
function styleObject(css) {
  const props = [];
  for (const d of splitDecls(css)) {
    const k = d.indexOf(':');
    if (k < 0) continue;
    let name = d.slice(0, k).trim(), val = d.slice(k + 1).trim();
    if (!name) continue;
    if (/!important/i.test(val)) report.warnings.push(`inline !important dropped semantics: ${name}:${val}`);
    let key;
    if (name.startsWith('--')) key = JSON.stringify(name);
    else if (name.startsWith('-ms-')) key = 'ms' + camel(name.slice(4)).replace(/^./, (c) => c.toUpperCase());
    else if (name.startsWith('-')) key = camel(name).replace(/^./, (c) => c.toUpperCase());
    else key = camel(name.toLowerCase());
    props.push(`${/^[A-Za-z_$][\w$]*$/.test(key) ? key : key}: ${lit(val)}`);
  }
  return `{{ ${props.join(', ')} }}`;
}

function emitAttrs(n, ctx) {
  const tag = n.name, a = n.attribs, out = [];
  const inSvg = ctx.svg || tag === 'svg';
  const type = (a.type || '').toLowerCase();
  for (const [rawName, val] of Object.entries(a)) {
    let name = rawName;
    const lname = name.toLowerCase();
    // inline event handlers
    if (/^on[a-z]+$/.test(lname)) {
      const ev = lname.slice(2);
      if (!EVENT[ev]) throw new Error(`unmapped event ${lname} on <${tag}>`);
      const nativeChange = ev === 'change' && ((tag === 'input' && !['file', 'checkbox', 'radio'].includes(type)) || tag === 'textarea');
      ctx.usesLegacy = true;
      if (nativeChange) { ctx.usesNative = true; out.push(`ref={nativeOn('change', function (event) { ${val.trim()} })}`); report.warnings.push(`native change listener kept for <${tag}${a.id ? ' #' + a.id : ''}>`); }
      else out.push(`on${EVENT[ev]}={legacy(function (event) { ${val.trim()} })}`);
      continue;
    }
    if (lname === 'style') { out.push(`style=${styleObject(val)}`); continue; }
    if (tag === 'option' && lname === 'selected') continue;
    if (tag === 'input' && lname === 'value') { out.push(`defaultValue=${attrVal(val)}`); continue; }
    if (tag === 'input' && lname === 'checked') { out.push('defaultChecked'); continue; }
    if (tag === 'textarea' && lname === 'value') { out.push(`defaultValue=${attrVal(val)}`); continue; }
    if (ATTR[lname]) name = ATTR[lname];
    else if (inSvg && !/^(data|aria)-/.test(name) && name.includes('-')) name = camel(name);
    else if (inSvg && name.includes(':')) name = camel(name.replace(':', '-'));
    if (BOOL.has(lname) && (val === '' || val === lname)) { out.push(name); continue; }
    if (/^href$/i.test(name) && /^\s*javascript:/i.test(val)) report.warnings.push(`javascript: href on <${tag}>`);
    out.push(`${name}=${attrVal(val)}`);
  }
  if (tag === 'select') {
    const sel = findSelected(n);
    if (sel != null) out.push(`defaultValue=${attrVal(sel)}`);
  }
  if (tag === 'textarea') {
    const t = n.children.map((c) => c.data || '').join('');
    if (t) out.push(`defaultValue=${attrVal(t.replace(/^\n/, ''))}`);
  }
  return out;
}
const attrVal = (v) => (/["&\n\r]/.test(v) ? `{${lit(v)}}` : `"${v}"`);
function findSelected(sel) {
  const walk = (nodes) => {
    for (const c of nodes) {
      if (c.name === 'option' && 'selected' in c.attribs) return c.attribs.value ?? c.children.map((x) => x.data || '').join('').trim();
      if (c.name === 'optgroup') { const r = walk(c.children); if (r != null) return r; }
    }
    return null;
  };
  return walk(sel.children);
}

function emitText(t, ind, parent) {
  const data = parent && ['pre'].includes(parent.name) ? t.data : collapse(t.data);
  if (data === ' ') return NO_WS_PARENTS.has(parent?.name) ? null : `${I(ind)}{" "}`;
  if (NO_WS_PARENTS.has(parent?.name) && !data.trim()) return null;
  if (/^[^\s{}<>&]/.test(data) && /[^\s{}<>&]$/.test(data) && !/[{}<>&]/.test(data)) return `${I(ind)}${data}`;
  return `${I(ind)}{${lit(data)}}`;
}

function emitNode(n, ind, ctx, parent) {
  if (n.type === 'text') return emitText(n, ind, parent);
  if (n.type === 'comment') return `${I(ind)}{/* ${n.data.trim().replace(/\*\//g, '* /')} */}`;
  if (n.type === 'script' || n.type === 'style') throw new Error('unexpected <' + n.name + '> inside body markup');
  if (n.type !== 'tag') return null;
  return emitEl(n, ind, ctx);
}

function emitEl(n, ind, ctx) {
  const tag = n.name;
  const inner = { ...ctx, svg: ctx.svg || tag === 'svg' };
  const attrs = emitAttrs(n, inner);
  ctx.usesLegacy ||= inner.usesLegacy; ctx.usesNative ||= inner.usesNative;
  const hasFn = attrs.some((x) => x.includes('function ('));
  const oneLine = attrs.join(' ');
  const open = attrs.length === 0 ? `<${tag}` : (oneLine.length + tag.length < 90 && !hasFn && !oneLine.includes('\n')) ? `<${tag} ${oneLine}` : `<${tag}\n${attrs.map((x) => I(ind + 1) + x).join('\n')}\n${I(ind)}`;
  const selfClose = VOID.has(tag) || tag === 'textarea' || (n.children.length === 0 && inner.svg);
  if (selfClose) return `${I(ind)}${open}${open.endsWith('\n' + I(ind)) ? '' : ' '}/>`;
  // Leading/trailing whitespace inside a block container is always collapsed by the browser -> safe to drop.
  let kidNodes = n.children;
  if (BLOCK.has(tag)) {
    const isWs = (c) => c.type === 'text' && !c.data.trim();
    let a = 0, b = kidNodes.length;
    while (a < b && isWs(kidNodes[a])) a++;
    while (b > a && isWs(kidNodes[b - 1])) b--;
    kidNodes = kidNodes.slice(a, b);
  }
  const kids = kidNodes.map((c) => emitNode(c, ind + 1, inner, n)).filter((x) => x != null);
  ctx.usesLegacy ||= inner.usesLegacy; ctx.usesNative ||= inner.usesNative;
  if (!kids.length) return `${I(ind)}${open}></${tag}>`;
  return `${I(ind)}${open}>\n${kids.join('\n')}\n${I(ind)}</${tag}>`;
}

/* ---- component registry: which top-level / #app / #main elements become which component ---- */
const R = (name, dir, ...ids) => ({ name, dir, ids });
const REG = [
  R('BackgroundEffects', 'components/Effects', 'bmh-aurora', 'bmh-frost', 'bmh-snow', 'bg-fx', 'reading-progress-bar', 'bump-stack'),
  R('LoadingScreen', 'components/Screens', 'loading-screen'),
  R('BannedScreen', 'components/Screens', 'banned-screen'),
  R('VerificationScreen', 'components/Screens', 'verification-screen'),
  R('MaintenanceScreen', 'components/Screens', 'maintenance-screen'),
  R('DeviceLimitScreen', 'components/Screens', 'device-limit-screen'),
  R('AuthScreen', 'components/Screens', 'auth-screen'),
  R('Topbar', 'components/Navbar', 'topbar'),
  R('PullToRefreshLoader', 'components/common', 'ptr-loader'),
  R('TutorialListView', 'pages', 'tutorialList-view'),
  R('TutorialVideoView', 'pages', 'tutorialVideo-view'),
  R('HomeView', 'pages', 'home-view'),
  R('DetailView', 'pages', 'detail-view'),
  R('CreateView', 'pages', 'create-view'),
  R('ProfileView', 'pages', 'profile-view'),
  R('EditProfileView', 'pages', 'edit-profile-view'),
  R('MyPostsView', 'pages', 'myposts-view'),
  R('SearchView', 'pages', 'search-view'),
  R('LeaderboardView', 'pages', 'leaderboard-view'),
  R('FavoritesView', 'pages', 'favorites-view'),
  R('UserView', 'pages', 'user-view'),
  R('NotificationsView', 'pages', 'notifications-view'),
  R('MessagesView', 'pages', 'messages-view'),
  R('ChatView', 'pages', 'chat-view'),
  R('ChatOptionsModal', 'components/Modals', 'chat-options-modal'),
  R('MessageActionModal', 'components/Modals', 'msg-action-modal'),
  R('MessageEditModal', 'components/Modals', 'msg-edit-modal'),
  R('PrivacyView', 'pages', 'privacy-view'),
  R('TermsView', 'pages', 'terms-view'),
  R('AboutView', 'pages', 'about-view'),
  R('ContactView', 'pages', 'contact-view'),
  R('AdminView', 'pages', 'admin-view'),
  R('LiveSupportFab', 'components/Support', 'live-support-fab', 'fab-menu'),
  R('LiveSupportView', 'components/Support', 'livesupport-view'),
  R('BottomNav', 'components/Navbar', 'bottomnav'),
  R('ScrollTopButton', 'components/common', 'scroll-top'),
  R('Toast', 'components/common', 'toast'),
  R('Lightbox', 'components/common', 'lightbox'),
  R('ConfirmModal', 'components/Modals', 'confirm-modal'),
  R('ShareOverlay', 'components/Modals', 'share-overlay'),
  R('NewMessageModal', 'components/Modals', 'new-msg-modal'),
  R('NoticeModal', 'components/Modals', 'notice-modal'),
  R('ReportModal', 'components/Modals', 'report-modal'),
  R('UserModal', 'components/Modals', 'user-modal'),
  R('PostModal', 'components/Modals', 'post-modal'),
  R('AdminReviewModal', 'components/Modals', 'adm-review-modal'),
  R('ChatModal', 'components/Modals', 'chat-modal'),
  R('LiveSupportAdminModal', 'components/Modals', 'livesupport-admin-modal'),
  R('ProfileCardModal', 'components/Modals', 'profile-card-modal'),
  R('DeleteAccountModal', 'components/Modals', 'delete-account-modal'),
  R('OfflineScreen', 'components/Screens', 'offline-screen'),
];
const byAnyId = new Map(REG.flatMap((r) => r.ids.map((i) => [i, r])));
const used = new Set();

function writeComponent(reg, nodes) {
  const ctx = {};
  const tags = nodes.filter((c) => c.type === 'tag');
  const single = tags.length === 1 && nodes.every((c) => c.type === 'tag');
  const ind = single ? 2 : 3;
  const body = nodes.map((c) => emitNode(c, ind, ctx, null)).filter((x) => x != null).join('\n');
  const up = '../'.repeat(reg.dir.split('/').length);
  const helpers = [ctx.usesLegacy && 'legacy', ctx.usesNative && 'nativeOn'].filter(Boolean);
  const imp = helpers.length ? `import { ${helpers.join(', ')} } from '${up}utils/legacyHandlers.js';\n` : '';
  const jsx = single ? body : `${I(2)}<>\n${body}\n${I(2)}</>`;
  const src = `import { memo } from 'react';\n${imp}\n/**\n * ${reg.name} — migrated 1:1 from the original index.html markup (ids: ${reg.ids.join(', ')}).\n * Static markup: rendered once; runtime behaviour is provided by the preserved\n * legacy scripts in public/legacy/, which look elements up by id exactly as before.\n */\nfunction ${reg.name}() {\n  return (\n${jsx}\n  );\n}\n\nexport default memo(${reg.name});\n`;
  const rel = `src/${reg.dir}/${reg.name}.jsx`;
  W(rel, src);
  report.components.push({ name: reg.name, file: rel, ids: reg.ids, bytes: src.length });
}

// --- build App.jsx explicitly (we need to descend into #app and #main) ---
function renderApp() {
  const imports = []; const ctx = {};
  const rootSeq = [];
  const handleChildren = (children, ind, parent) => {
    // like emitSeq but descends into #app and #main
    const out = [];
    for (let k = 0; k < children.length; k++) {
      const c = children[k];
      // whitespace between block-level siblings of the composition layer has no rendering effect
      if (c.type === 'text' && !c.data.trim()) continue;
      if (c.type === 'tag' && (c.attribs.id === 'app' || c.attribs.id === 'main')) {
        const attrs = emitAttrs(c, ctx);
        const kids = handleChildren(c.children, ind + 1, c);
        out.push(`${I(ind)}<${c.name}${attrs.length ? ' ' + attrs.join(' ') : ''}>\n${kids.join('\n')}\n${I(ind)}</${c.name}>`);
        continue;
      }
      if (c.type === 'tag' && c.attribs.id && byAnyId.has(c.attribs.id)) {
        const reg = byAnyId.get(c.attribs.id);
        const nodes = []; const remaining = new Set(reg.ids); let j = k;
        while (remaining.size && j < children.length) {
          const x = children[j];
          if (x.type === 'tag') { if (!remaining.has(x.attribs.id)) throw new Error(`group ${reg.name}: unexpected ${x.name}#${x.attribs.id}`); remaining.delete(x.attribs.id); }
          nodes.push(x); j++;
        }
        writeComponent(reg, nodes); used.add(reg.name); imports.push(reg);
        out.push(`${I(ind)}<${reg.name} />`);
        k = j - 1;
        continue;
      }
      const s = emitNode(c, ind, ctx, parent);
      if (s != null) out.push(s);
    }
    return out;
  };
  const kids = handleChildren(doc.children, 3, null);
  const imp = imports.map((r) => {
    const rel = r.dir === 'pages' ? `./pages/${r.name}.jsx` : `./${r.dir}/${r.name}.jsx`;
    return `import ${r.name} from '${rel}';`;
  }).join('\n');
  const helpers = [ctx.usesLegacy && 'legacy', ctx.usesNative && 'nativeOn'].filter(Boolean);
  const hi = helpers.length ? `import { ${helpers.join(', ')} } from './utils/legacyHandlers.js';\n` : '';
  const src = `${imp}\n${hi}\n/**\n * App — the original <body> markup, composed in the original DOM order.\n * (#app and #main wrappers are kept so every CSS selector and every\n * getElementById() call in the preserved legacy scripts keeps working.)\n */\nexport default function App() {\n  return (\n    <>\n${kids.join('\n')}\n    </>\n  );\n}\n`;
  W('src/App.jsx', src);
}
renderApp();

const missing = REG.filter((r) => !used.has(r.name)).map((r) => r.name);
if (missing.length) throw new Error('registry entries never matched: ' + missing.join(', '));
fs.writeFileSync(path.join(root, 'tools/generated/migration-summary.json'), JSON.stringify(report, null, 2));
console.log(`styles: ${report.styles.length} files | legacy scripts: ${report.scripts.length} | components: ${report.components.length} | warnings: ${report.warnings.length}`);
report.warnings.forEach((w) => console.log('  warn:', w));
