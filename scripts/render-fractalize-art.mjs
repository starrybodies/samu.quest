// Renders the Fractalize page's still images from the same shader the live glass uses
// (jams/fractalize/glass.js, via scripts/fractalize-art.html), so the stills always match the motion.
//
//   node scripts/render-fractalize-art.mjs            writes jams/fractalize/art/{glass.webp,sleeve.webp,og.jpg}
//   node scripts/render-fractalize-art.mjs banner.jpg also writes a README banner to the given path
//
// Needs Playwright with a Chromium or Chrome (set CHROME to an executable path to use your own) and ffmpeg.
// It draws with Chrome's software WebGL so the result is the same on any machine; a still takes a minute or two.
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = resolve(new URL('..', import.meta.url).pathname);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff': 'font/woff', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  const path = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!path.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const work = await mkdtemp(join(tmpdir(), 'fractalize-art-'));
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch(Object.assign({ args }, process.env.CHROME ? { executablePath: process.env.CHROME } : {}));
const page = await browser.newPage({ viewport: { width: 1700, height: 1000 }, deviceScaleFactor: 1 });
await page.goto(`${base}/scripts/fractalize-art.html`, { waitUntil: 'networkidle' });
const outputs = {
  glass: [join(root, 'jams/fractalize/art/glass.webp'), ['-c:v', 'libwebp', '-quality', '84']],
  sleeve: [join(root, 'jams/fractalize/art/sleeve.webp'), ['-c:v', 'libwebp', '-quality', '86']],
  og: [join(root, 'jams/fractalize/art/og.jpg'), ['-q:v', '3']],
};
if (process.argv[2]) outputs.banner = [resolve(process.argv[2]), ['-q:v', '3']];
for (const [kind, [target, codec]] of Object.entries(outputs)) {
  await page.evaluate(k => window.renderShot(k), kind);  // may take a minute in software WebGL
  const png = join(work, kind + '.png');
  await page.locator('.shot').screenshot({ path: png });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, ...codec, target]);
  console.log('wrote', target);
}
await browser.close();
server.close();
await rm(work, { recursive: true, force: true });
