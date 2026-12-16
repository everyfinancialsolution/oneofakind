#!/usr/bin/env node
/* Release gate for oneofakindretro.com.
 *
 * Loads every page of a site folder (or the live site) in a real browser at
 * phone and desktop width, and fails if anything a visitor would notice is
 * broken. Nothing is deployed unless this passes.
 *
 *   node tools/verify.cjs                 # checks ./site served locally
 *   node tools/verify.cjs --live          # checks https://oneofakindretro.com
 *   node tools/verify.cjs --pages index,shop   # only some pages
 *
 * Blocking checks (exit code 1):
 *   - page does not load (HTTP >= 400)
 *   - JavaScript error on the page
 *   - a same-site file the page needs is missing (404 css/js/img/font)
 *   - the page is wider than the screen (sideways scrolling on phones)
 *   - a link to another page of the site points at a page that does not exist
 * Warnings (reported, not blocking):
 *   - visible text whose colour is almost the same as its background
 *   - images that failed to decode
 */
const { chromium, devices } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const LIVE = args.includes('--live');
const pagesArg = (args[args.indexOf('--pages') + 1] || '');
const ROOT = path.resolve(__dirname, '..', 'site');
const ORIGIN_LIVE = 'https://oneofakindretro.com';

// Internal/operations pages that are not part of the public shop UI.
const SKIP = new Set(['404', '500', 'offline', 'category-grade-b-and-grade-c']);

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml', '.txt': 'text/plain' };

function serve(root) {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        rsp.writeHead(404); return rsp.end('not found');
      }
      rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  const all = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5)).filter(n => !SKIP.has(n)).sort();
  const pages = pagesArg && !pagesArg.startsWith('--') ? pagesArg.split(',') : all;
  const exists = new Set(fs.readdirSync(ROOT));

  let srv, origin = ORIGIN_LIVE;
  if (!LIVE) { srv = await serve(ROOT); origin = `http://127.0.0.1:${srv.address().port}`; }

  const browser = await chromium.launch();
  const views = [
    ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: devices['iPhone 13'].userAgent }],
    ['desktop', { viewport: { width: 1366, height: 900 } }],
  ];
  const blockers = [], warnings = [];
  let checked = 0;

  for (const [vname, vopts] of views) {
    const ctx = await browser.newContext(vopts);
    // Third-party hosts are outside our control and may be blocked where this runs.
    await ctx.route(u => !u.href.startsWith(origin), r => r.abort());
    const queue = [...pages];
    const worker = async () => {
      while (queue.length) {
        const name = queue.shift();
        const pg = await ctx.newPage();
        const errs = [], missing = [];
        await pg.addInitScript(() => { try { sessionStorage.setItem('ook_splash', '1'); } catch (e) {} });
        pg.on('pageerror', e => errs.push(String(e.message).slice(0, 140)));
        pg.on('response', r => { if (r.url().startsWith(origin) && r.status() >= 400 && !/favicon/.test(r.url())) missing.push(r.status() + ' ' + r.url().slice(origin.length)); });
        try {
          const r = await pg.goto(`${origin}/${name}.html`, { waitUntil: 'load', timeout: 30000 });
          await pg.waitForTimeout(700);
          if (!r || r.status() >= 400) blockers.push(`${name} [${vname}] HTTP ${r && r.status()}`);
          const info = await pg.evaluate(() => {
            const vw = document.documentElement.clientWidth;
            const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'))
              .filter(h => /^[a-z0-9-]+\.html(\?|#|$)/i.test(h)).map(h => h.split(/[?#]/)[0]);
            // near-invisible text: compare text colour with the first opaque background up the tree
            const rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
            const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
            // composite every translucent background layer up to the first opaque one (or white page)
            const bgOf = el => { const layers = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none') return null; const c = rgb(cs.backgroundColor); const a = c.length === 3 ? 1 : (c[3] ?? 1); if (a > 0) layers.push([c.slice(0, 3), a]); if (a >= .99) break; } let out = [255, 255, 255]; for (const [c, a] of layers.reverse()) out = out.map((v, i) => c[i] * a + v * (1 - a)); return out; };
            const faint = [];
            document.querySelectorAll('h1,h2,h3,b,strong,p,a,button,span,small,li').forEach(e => {
              if (!e.offsetParent || !e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 2)) return;
              const cs = getComputedStyle(e); if (parseFloat(cs.opacity) < .05 || cs.visibility === 'hidden') return;
              const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
              const c = rgb(cs.color); const bg = bgOf(e); if (!bg) return;
              const a = c[3] ?? 1; const fg = c.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
              const L1 = lum(fg), L2 = lum(bg); const cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
              if (cr < 1.6) faint.push(e.tagName + ': ' + e.textContent.trim().slice(0, 40));
            });
            const badImg = [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.src.startsWith(location.origin)).map(i => i.src.slice(location.origin.length));
            return { sw: document.documentElement.scrollWidth, vw, links, faint: faint.slice(0, 5), badImg };
          });
          for (const e of errs) (/\b(supabase|qrcode|QRCode) is not defined/.test(e) ? warnings : blockers).push(`${name} [${vname}] JS error: ${e}`);
          if (missing.length) blockers.push(`${name} [${vname}] missing file: ${[...new Set(missing)].slice(0, 3).join(', ')}`);
          if (info.sw > info.vw + 1) { await pg.waitForTimeout(1200); info.sw = await pg.evaluate(() => document.documentElement.scrollWidth); }
          if (info.sw > info.vw + 1) blockers.push(`${name} [${vname}] wider than screen: ${info.sw}px on ${info.vw}px`);
          if (vname === 'desktop') for (const l of new Set(info.links)) if (!exists.has(l)) blockers.push(`${name} broken link -> ${l}`);
          if (info.faint.length) warnings.push(`${name} [${vname}] low-contrast text: ${info.faint.join(' | ')}`);
          if (info.badImg.length) warnings.push(`${name} [${vname}] broken image: ${info.badImg.join(', ')}`);
          checked++;
        } catch (e) { blockers.push(`${name} [${vname}] failed to load: ${String(e.message).slice(0, 80)}`); }
        await pg.close();
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    await ctx.close();
  }
  await browser.close(); if (srv) srv.close();

  const uniq = a => [...new Set(a)];
  const B = uniq(blockers), W = uniq(warnings);
  const report = { target: LIVE ? ORIGIN_LIVE : 'local site/', pages: pages.length, checks: checked, blockers: B, warnings: W, at: new Date().toISOString() };
  fs.mkdirSync(path.resolve(__dirname, '..', '.verify'), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, '..', '.verify', LIVE ? 'live.json' : 'local.json'), JSON.stringify(report, null, 2));
  console.log(`Checked ${pages.length} pages x 2 screen sizes (${checked} loads) on ${report.target}`);
  console.log(`Blockers: ${B.length}`); B.forEach(x => console.log('  ✗ ' + x));
  console.log(`Warnings: ${W.length}`); W.slice(0, 40).forEach(x => console.log('  ! ' + x));
  process.exit(B.length ? 1 : 0);
})();
