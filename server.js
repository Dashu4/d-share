'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { ACTIONS, LOBBY_ACTIONS, ShareProblem, createDirectShareCore } = require('./lib/core');
const { browserAllowed, computeLanScope, getLanNetworks, getLanAddresses, isLoopback, normalizeIp } = require('./lib/network');
const { createQuickShareStore, encodeContentDisposition, TOKEN_RE } = require('./lib/quick-share');
const { qrToSvg } = require('./lib/qr');
const { streamZip } = require('./lib/zip');

const API_PREFIX = '/api/direct-share';
const QUICK_PREFIX = '/api/quick-share';
const MAX_REQUEST_BYTES = 64 * 1024;

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
};

const PAGE_HEADERS = {
  ...NO_STORE_HEADERS,
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

const DOWNLOAD_PAGE_CSP = {
  ...NO_STORE_HEADERS,
  'Content-Security-Policy':
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

function sendJson(res, status, data, headers = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...NO_STORE_HEADERS,
    ...headers,
  });
  res.end(body);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);
}

function formatBytes(bytes) {
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
  let n = bytes;
  let u = 0;
  while (n >= 1024 && u < units.length - 1) { n /= 1024; u++; }
  return `${n.toFixed(u === 0 ? 0 : 1)} ${units[u]}`;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_REQUEST_BYTES) {
        reject(new ShareProblem(400, 'Expected a small JSON share request'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (total < 2) return reject(new ShareProblem(400, 'Expected a small JSON share request'));
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(new ShareProblem(400, 'Invalid share JSON'));
        }
        resolve(parsed);
      } catch {
        reject(new ShareProblem(400, 'Invalid share JSON'));
      }
    });
    req.on('error', () => reject(new ShareProblem(400, 'Invalid share body')));
  });
}

/**
 * Determine the best reachable base URL for phones scanning a QR code.
 * If the sender opened http://localhost:8800, swap in the host's LAN IP so phones can reach it.
 */
function resolveShareBaseUrl(req) {
  const hostHeader = req.headers.host || 'localhost:8800';
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  let parsed;
  try {
    parsed = new URL(`${proto}://${hostHeader}`);
  } catch {
    return `${proto}://${hostHeader}`;
  }
  const hostname = parsed.hostname;
  if (hostname === 'localhost' || isLoopback(hostname)) {
    const lan = getLanAddresses();
    if (lan.length > 0) {
      const portPart = parsed.port ? `:${parsed.port}` : '';
      return `${proto}://${lan[0].address}${portPart}`;
    }
  }
  return `${proto}://${parsed.host}`;
}

function renderBatchDownloadPage(entry) {
  const rows = entry.files.map(f =>
    `<li><a href="/d/${entry.token}/${f.index}" download="${escapeHtml(f.name)}">${escapeHtml(f.name)}</a> <span>${formatBytes(f.size)}</span></li>`
  ).join('');
  const total = formatBytes(entry.files.reduce((sum, f) => sum + f.size, 0));
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>D share · ${entry.files.length} files</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <style>
    :root { color-scheme: light dark; --bg:#f4f6fb; --card:#fff; --ink:#161b2b; --muted:#515b73; --line:#d6ddec; --accent:#253ea8; --on:#fff; }
    @media (prefers-color-scheme: dark) { :root { --bg:#101322; --card:#191f32; --ink:#eef1ff; --muted:#b5bfd7; --line:#3d4762; --accent:#becbff; --on:#152760; } }
    * { box-sizing: border-box; }
    body { margin: 0; font: 1rem/1.5 system-ui, sans-serif; background: var(--bg); color: var(--ink); padding: 1.5rem 1rem 3rem; }
    main { max-width: 34rem; margin: auto; background: var(--card); border: 1px solid var(--line); border-radius: 1rem; padding: 1.5rem; box-shadow: 0 9px 32px #060a2010; }
    h1 { margin: 0 0 .3rem; font-size: 1.6rem; }
    p { margin: 0 0 1rem; color: var(--muted); }
    .btn { display: inline-block; background: var(--accent); color: var(--on); text-decoration: none; font-weight: 650; padding: .7rem 1.15rem; border-radius: .6rem; margin-bottom: 1.2rem; }
    ul { list-style: none; padding: 0; margin: 0; border-top: 1px solid var(--line); }
    li { display: flex; justify-content: space-between; gap: .75rem; padding: .6rem 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
    li a { color: var(--accent); font-weight: 600; text-decoration: none; }
    li span { color: var(--muted); white-space: nowrap; font-size: .9rem; }
  </style>
</head>
<body>
  <main>
    <h1>${entry.files.length} files ready</h1>
    <p>Total size: ${total}. Your download should start automatically.</p>
    <a class="btn" id="zip" href="/d/${entry.token}/all.zip" download="direct-share-files.zip">Download all (.zip)</a>
    <ul>${rows}</ul>
  </main>
  <script>
    window.addEventListener('DOMContentLoaded', function () {
      var a = document.getElementById('zip');
      if (a) a.click();
    });
  </script>
</body>
</html>`;
}

function createServer({
  core = createDirectShareCore(),
  quickStore = createQuickShareStore(),
  lanNetworks = getLanNetworks,
  publicDir = path.join(__dirname, 'public'),
} = {}) {
  const shareHtml = fs.readFileSync(path.join(publicDir, 'index.html'));
  const shareJs = fs.readFileSync(path.join(publicDir, 'app.js'));
  const faviconSvg = fs.readFileSync(path.join(publicDir, 'favicon.svg'));
  const manifestJson = fs.readFileSync(path.join(publicDir, 'manifest.webmanifest'));
  const swJs = fs.readFileSync(path.join(publicDir, 'sw.js'));

  const server = http.createServer(async (req, res) => {
    const rawUrl = req.url || '/';
    const queryIndex = rawUrl.indexOf('?');
    const pathname = queryIndex === -1 ? rawUrl : rawUrl.slice(0, queryIndex);
    const queryStr = queryIndex === -1 ? '' : rawUrl.slice(queryIndex + 1);
    const hasQuery = queryStr.length > 0;
    const method = req.method || 'GET';

    // Quick Share API (no password needed on LAN)
    if (pathname === QUICK_PREFIX || pathname.startsWith(`${QUICK_PREFIX}/`)) {
      const sub = pathname.slice(QUICK_PREFIX.length);
      try {
        // POST /api/quick-share -> create a new quick share session
        if (method === 'POST' && sub === '') {
          if (!browserAllowed(method, req.headers)) {
            return sendJson(res, 403, { error: 'Use the share page from its own address' });
          }
          const entry = quickStore.createShare();
          return sendJson(res, 200, { token: entry.token });
        }

        // PUT /api/quick-share/<token>/file?name=...
        const fileMatch = /^\/([0-9a-f]{32})\/file$/.exec(sub);
        if (method === 'PUT' && fileMatch) {
          if (!browserAllowed('POST', req.headers)) {
            return sendJson(res, 403, { error: 'Use the share page from its own address' });
          }
          const params = new URLSearchParams(queryStr);
          const record = await quickStore.addFileStream(fileMatch[1], params.get('name') || 'file', req);
          return sendJson(res, 200, { index: record.index, name: record.name, size: record.size });
        }

        // POST /api/quick-share/<token>/finish
        const finishMatch = /^\/([0-9a-f]{32})\/finish$/.exec(sub);
        if (method === 'POST' && finishMatch) {
          if (!browserAllowed(method, req.headers)) {
            return sendJson(res, 403, { error: 'Use the share page from its own address' });
          }
          const entry = quickStore.getShare(finishMatch[1]);
          if (!entry || entry.files.length === 0) {
            return sendJson(res, 404, { error: 'No files uploaded for this share' });
          }
          const baseUrl = resolveShareBaseUrl(req);
          return sendJson(res, 200, quickStore.summarize(entry, baseUrl));
        }

        // GET /api/quick-share/<token>/meta
        const metaMatch = /^\/([0-9a-f]{32})\/meta$/.exec(sub);
        if (method === 'GET' && metaMatch) {
          const entry = quickStore.getShare(metaMatch[1]);
          if (!entry || entry.files.length === 0) {
            return sendJson(res, 404, { error: 'Share expired or not found' });
          }
          const baseUrl = resolveShareBaseUrl(req);
          return sendJson(res, 200, quickStore.summarize(entry, baseUrl));
        }

        // GET /api/quick-share/<token>/qr.svg
        const qrMatch = /^\/([0-9a-f]{32})\/qr\.svg$/.exec(sub);
        if (method === 'GET' && qrMatch) {
          const entry = quickStore.getShare(qrMatch[1]);
          if (!entry) return sendJson(res, 404, { error: 'Share expired or not found' });
          const baseUrl = resolveShareBaseUrl(req);
          const svg = Buffer.from(qrToSvg(`${baseUrl}/d/${entry.token}`), 'utf8');
          res.writeHead(200, {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Content-Length': svg.length,
            ...NO_STORE_HEADERS,
          });
          return res.end(svg);
        }

        // DELETE /api/quick-share/<token>
        const delMatch = /^\/([0-9a-f]{32})$/.exec(sub);
        if (method === 'DELETE' && delMatch) {
          if (!browserAllowed('POST', req.headers)) {
            return sendJson(res, 403, { error: 'Use the share page from its own address' });
          }
          quickStore.removeShare(delMatch[1]);
          return sendJson(res, 200, { ok: true });
        }

        return sendJson(res, 404, { error: 'No such quick-share endpoint' });
      } catch (err) {
        return sendJson(res, err.status || 500, { error: err.message || 'Quick share error' });
      }
    }

    // Direct Download Endpoints (scanned from QR code -> instant browser download)
    if (pathname.startsWith('/d/')) {
      const rest = pathname.slice(3);
      const parts = rest.split('/').filter(Boolean);
      const token = parts[0] || '';
      if (!TOKEN_RE.test(token)) return sendJson(res, 404, { error: 'Share expired or not found' });
      const entry = quickStore.getShare(token);
      if (!entry || entry.files.length === 0) {
        return sendJson(res, 404, { error: 'Share expired or not found' });
      }

      if (method === 'GET' || method === 'HEAD') {
        // GET /d/<token>/all.zip
        if (parts.length === 2 && parts[1] === 'all.zip') {
          try {
            if (method === 'HEAD') {
              res.writeHead(200, { 'Content-Type': 'application/zip', ...NO_STORE_HEADERS });
              return res.end();
            }
            return await streamZip(res, entry.files);
          } catch {
            if (!res.headersSent) return sendJson(res, 500, { error: 'Failed to stream archive' });
            return res.end();
          }
        }

        // GET /d/<token>/<index>
        if (parts.length === 2 && /^\d+$/.test(parts[1])) {
          const idx = Number(parts[1]);
          const file = entry.files[idx];
          if (!file) return sendJson(res, 404, { error: 'File not found' });
          res.writeHead(200, {
            'Content-Type': 'application/octet-stream',
            'Content-Disposition': encodeContentDisposition(file.name),
            'Content-Length': String(file.size),
            ...NO_STORE_HEADERS,
          });
          if (method === 'HEAD') return res.end();
          return fs.createReadStream(file.path).pipe(res);
        }

        // GET /d/<token>
        if (parts.length === 1) {
          if (entry.files.length === 1) {
            const file = entry.files[0];
            res.writeHead(200, {
              'Content-Type': 'application/octet-stream',
              'Content-Disposition': encodeContentDisposition(file.name),
              'Content-Length': String(file.size),
              ...NO_STORE_HEADERS,
            });
            if (method === 'HEAD') return res.end();
            return fs.createReadStream(file.path).pipe(res);
          }
          const html = Buffer.from(renderBatchDownloadPage(entry), 'utf8');
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Length': html.length,
            ...DOWNLOAD_PAGE_CSP,
          });
          return res.end(method === 'HEAD' ? undefined : html);
        }
      }
      return sendJson(res, 404, { error: 'Not found' });
    }

    // Direct Share WebRTC Signaling API
    if (pathname === API_PREFIX || pathname.startsWith(`${API_PREFIX}/`)) {
      const action = pathname.slice(API_PREFIX.length + 1);
      if (method !== 'POST' || !ACTIONS.has(action)) {
        return sendJson(res, 404, { error: 'No such share endpoint' });
      }
      if (!browserAllowed(method, req.headers)) {
        return sendJson(res, 403, { error: 'Use the share page from its own address' });
      }
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (hasQuery || contentType !== 'application/json') {
        return sendJson(res, 400, { error: 'Expected a small JSON share request' });
      }
      const scope = LOBBY_ACTIONS.has(action)
        ? computeLanScope(req.socket.remoteAddress || '', req.headers, lanNetworks())
        : null;
      if (LOBBY_ACTIONS.has(action) && !scope) {
        return sendJson(res, 403, { error: 'The device list is available on the local network' });
      }
      try {
        const body = await readJsonBody(req);
        const result = core.handle(action, body, scope);
        return sendJson(res, 200, result);
      } catch (err) {
        if (err instanceof ShareProblem) {
          return sendJson(res, err.status, { error: err.message });
        }
        return sendJson(res, 400, { error: 'Invalid share request' });
      }
    }

    // Static routes
    if (method === 'GET' || method === 'HEAD') {
      if (pathname === '/') {
        res.writeHead(302, { Location: '/share/', ...NO_STORE_HEADERS });
        return res.end();
      }
      if (pathname === '/share' || pathname === '/share/') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': shareHtml.length,
          ...PAGE_HEADERS,
        });
        return res.end(method === 'HEAD' ? undefined : shareHtml);
      }
      if (pathname === '/share/app.js') {
        res.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Content-Length': shareJs.length,
          ...PAGE_HEADERS,
        });
        return res.end(method === 'HEAD' ? undefined : shareJs);
      }
      if (pathname === '/favicon.svg') {
        res.writeHead(200, {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Content-Length': faviconSvg.length,
          'Cache-Control': 'public, max-age=86400',
        });
        return res.end(method === 'HEAD' ? undefined : faviconSvg);
      }
      if (pathname === '/manifest.webmanifest') {
        res.writeHead(200, {
          'Content-Type': 'application/manifest+json; charset=utf-8',
          'Content-Length': manifestJson.length,
          'Cache-Control': 'no-cache',
        });
        return res.end(method === 'HEAD' ? undefined : manifestJson);
      }
      if (pathname === '/sw.js') {
        res.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Content-Length': swJs.length,
          'Service-Worker-Allowed': '/',
          'Cache-Control': 'no-cache',
        });
        return res.end(method === 'HEAD' ? undefined : swJs);
      }
    }

    sendJson(res, 404, { error: 'Not found' });
  });

  server.quickStore = quickStore;
  server.on('close', () => quickStore.cleanupAll());
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8800);
  const host = process.env.HOST || '0.0.0.0';
  const server = createServer();
  server.listen(port, host, () => {
    console.log('');
    console.log('D share (LAN · QR · Quick Connect · Battery-optimized) is running:');
    console.log(`  Local: http://localhost:${port}/share/`);
    const lan = getLanAddresses();
    if (lan.length > 0) {
      for (const entry of lan) {
        console.log(`  LAN (${entry.interface}): http://${entry.address}:${port}/share/`);
      }
    } else {
      console.log('  LAN: connect to Wi-Fi/Ethernet and open http://<this-device-ip>:' + port + '/share/');
    }
    console.log('');
    console.log('Click any file to generate a QR code & download link. No password needed.');
    console.log('');
  });
}

module.exports = { createServer, API_PREFIX, QUICK_PREFIX, PAGE_HEADERS, NO_STORE_HEADERS, resolveShareBaseUrl };
