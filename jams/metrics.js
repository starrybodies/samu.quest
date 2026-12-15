'use strict';
// The same templates also serve aliases and direct API routes. Only the public portfolio paths opt in.
(() => {
  if (location.hostname !== 'samu.quest') return;
  const archive = /^\/jams\/?$/.test(location.pathname);
  if (!archive && !/^\/jams\/fractalize\/?$/.test(location.pathname)) return;

  const script = document.createElement('script');
  script.defer = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://noog.symbai.studio/portfolio-metrics.js';
  document.head.append(script);

  if (archive) {
    document.querySelector('ol.album-list')?.addEventListener('click', e => {
      if (e.defaultPrevented || !e.target.closest('a.album-card')) return;
      window.dispatchEvent(new CustomEvent('site:goal', { detail: { event: 'jam_opened' } }));
    });
  }
})();
