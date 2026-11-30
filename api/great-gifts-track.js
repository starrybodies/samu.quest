const { createHash, createDecipheriv } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// Serve the same player to listeners and link previews. Artwork belongs to the unlisted room.
const page = readFileSync(join(process.cwd(), 'great-gifts', 'index.html'), 'utf8');
const sealed = Buffer.from(page.match(/<script id="session-catalog"[^>]*>([^<]+)<\/script>/)[1], 'base64');

function trackFor(room, number) {
  if (typeof room !== 'string' || !/^[\w-]{24}$/.test(room) || !/^\d{1,2}$/.test(number)) return;
  const key = createHash('sha256').update('great-gifts-catalog/v1/' + room).digest();
  const decipher = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, 12));
  decipher.setAuthTag(sealed.subarray(-16));
  try {
    const plain = Buffer.concat([decipher.update(sealed.subarray(12, -16)), decipher.final()]);
    const { tracks } = JSON.parse(plain.toString('utf8'));
    return tracks[Math.min(tracks.length - 1, Math.max(0, Number(number) - 1))];
  } catch { return; }
}

function escapeHtml(value) {
  const chars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, char => chars[char]);
}

module.exports = function songPage(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const { archive, track: number } = req.query;
  const fromArchive = archive === 'jam' || archive === 'portfolio';
  const room = fromArchive ? process.env.GREAT_GIFTS_ROOM : req.query.room;
  let player = page;
  if (fromArchive) {
    if (typeof room !== 'string' || !/^[\w-]{24}$/.test(room)) {
      return res.status(503).end('The Great Gifts listening room is temporarily unavailable.');
    }
    const base = archive === 'jam' ? '' : '/jams';
    const trackNumber = typeof number === 'string' && /^\d{1,2}$/.test(number) ? number : '';
    player = player
      .replace('<script id="session-catalog"', () =>
        '<script id="session-catalog" data-room="' + room + '" data-album-path="' + base + '/great-gifts" data-track="' + trackNumber + '"')
      .replace('href="/" aria-label="samu.quest home"', 'href="' + base + '/" aria-label="Jam Sessions home"');
  }
  const track = trackFor(room, number);
  if (!track || req.method === 'HEAD') return res.status(200).end(req.method === 'HEAD' ? undefined : player);

  const title = escapeHtml(track.title + ' · Great Gifts');
  const alt = escapeHtml(track.cover.description);
  const path = '/great-gifts/audio/' + room + '/' + encodeURIComponent(track.cover.image);
  const tags = [
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="Live at the Great Gifts session, 28 November 2026.">',
    '<meta property="og:image" content="https://samu.quest' + path + '">',
    '<meta property="og:image:alt" content="' + alt + '">',
    '<meta property="og:type" content="music.song">',
    '<meta name="twitter:card" content="summary_large_image">'
  ].join('\n  ');
  const html = player
    .replace(/<meta property="og:title"[^>]*>[\s\S]*?<meta property="og:type"[^>]*>/, () => tags)
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + title + ' · samu.quest</title>')
    .replace(/<img id="art" alt=""/, () => '<img id="art" src="' + path + '" alt="' + alt + '"');
  res.status(200).end(html);
};
