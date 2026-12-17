import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

// Font Awesome 6.5.1 — was a CDN <link>, now bundled locally (same version, same class names).
import '@fortawesome/fontawesome-free/css/all.min.css';

// Original <style> blocks, imported in the SAME order they appeared in index.html (cascade preserved).
import './styles/reset.css';
import './styles/variables.css';
import './styles/global.css';
import './styles/enhance.css';
import './styles/winter.css';
import './styles/v61.css';

import App from './App.jsx';

/*
 * Render synchronously. This module is a deferred <script type="module">; the legacy scripts
 * (public/legacy/*.js) are deferred classic scripts listed AFTER it in index.html, so the
 * browser guarantees: React has rendered the markup -> legacy scripts run in order ->
 * DOMContentLoaded fires. That is exactly the timing the original single-file page had.
 */
// React 18's root.render() is asynchronous by default; flushSync commits the DOM before this
// module finishes, which is what the deferred legacy scripts depend on.
const root = createRoot(document.getElementById('root'));
flushSync(() => root.render(<App />));
