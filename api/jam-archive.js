const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const albums = require('../jams/albums.json');

const page = readFileSync(join(process.cwd(), 'jams', 'archive.html'), 'utf8');
const formatDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
});
const newestFirst = [...albums].sort((a, b) => b.date.localeCompare(a.date));

function escapeHtml(value) {
  const chars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, char => chars[char]);
}

function albumCard(album, basePath) {
  const title = escapeHtml(album.title);
  const minutes = Math.floor(album.durationSeconds / 60);
  const hours = Math.floor(minutes / 60);
  const duration = (hours ? hours + ' hr ' : '') + minutes % 60 + ' min';
  const date = formatDate.format(new Date(album.date + 'T12:00:00Z'));
  return `<li>
    <a class="album-card" href="${basePath}/${encodeURIComponent(album.slug)}" aria-label="Open ${title} album">
      <div class="sleeve-frame"><img src="${escapeHtml(album.cover)}" alt="${escapeHtml(album.coverAlt)}" width="450" height="450" decoding="async"></div>
      <div class="album-copy">
        <time datetime="${escapeHtml(album.date)}">${date}</time>
        <h3>${title}</h3>
        <p class="album-meta">${album.tracks} ${album.tracks === 1 ? 'track' : 'tracks'} · ${duration}</p>
      </div>
      <span class="album-action" aria-hidden="true"><span class="action-label">Open album</span><span class="action-mark"><svg><use href="#arrow"/></svg></span></span>
    </a>
  </li>`;
}

module.exports = function archive(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  const basePath = req.query.archive === 'jam' ? '' : '/jams';
  const cards = newestFirst.map(album => albumCard(album, basePath)).join('\n');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Referrer-Policy', 'no-referrer');
  return res.status(200).end(req.method === 'HEAD' ? undefined : page.replace('<!-- albums -->', () => cards));
};
