/* Migrated verbatim from inline <script> (original index.html line 24290). Classic script: shares global scope with the other legacy scripts. */
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js')
                    .then((reg) => console.log('Service Worker Registered!', reg))
                    .catch((err) => console.error('Service Worker Registration Failed!', err));
            });
        }
    