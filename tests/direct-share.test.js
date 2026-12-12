'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const http = require('node:http');

const { parseCidr, computeLanScope, browserAllowed } = require('../lib/network');
const { createDirectShareCore, validSdp, PRESENCE_MS } = require('../lib/core');
const { encodeQr, qrToSvg } = require('../lib/qr');
const { crc32Update, uniqueZipName } = require('../lib/zip');
const { createServer, PAGE_HEADERS } = require('../server');

const publicDir = join(__dirname, '../public');
const appSource = readFileSync(join(publicDir, 'app.js'), 'utf8');
const {
  FilePipe, channelName, creditWindow, memorySink, batchSink,
  shareCopy, safeFileName, validFileOffer, invitationPattern, maxFiles,
} = vm.runInNewContext(
  appSource + '\n({FilePipe, channelName, creditWindow, memorySink, batchSink, shareCopy, safeFileName, validFileOffer, invitationPattern, maxFiles})',
  { ArrayBuffer, Blob, performance },
);

const SAMPLE_FP = 'a=fingerprint:sha-256 ' + Array(32).fill('aa').join(':');
const SAMPLE_OFFER_SDP = [
  'v=0',
  'o=- 1 2 IN IP4 127.0.0.1',
  's=-',
  't=0 0',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
  SAMPLE_FP,
  'a=candidate:1 1 udp 2122260223 192.168.1.10 54321 typ host',
].join('\r\n');

const SAMPLE_ANSWER_SDP = [
  'v=0',
  'o=- 2 2 IN IP4 127.0.0.1',
  's=-',
  't=0 0',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
  SAMPLE_FP,
  'a=candidate:1 1 udp 2122260223 192.168.1.11 54322 typ host',
].join('\r\n');

class MockChannel extends EventTarget {
  label = channelName;
  ordered = true;
  bufferedAmount = 0;
  sentBytes = 0;
  maxChunk = 0;
  send(data) {
    if (data instanceof ArrayBuffer) {
      this.sentBytes += data.byteLength;
      this.maxChunk = Math.max(this.maxChunk, data.byteLength);
    }
    setImmediate(() => this.peer.dispatchEvent(new MessageEvent('message', { data })));
  }
  close() { this.dispatchEvent(new Event('close')); }
}

function connectPipes(onReceiverEvent) {
  const a = new MockChannel();
  const b = new MockChannel();
  a.peer = b;
  b.peer = a;
  const sender = new FilePipe(a, 32768, () => {});
  const receiver = new FilePipe(b, 32768, onReceiverEvent);
  return { sender, receiver, senderChannel: a };
}

const nextTurn = () => new Promise(resolve => setImmediate(resolve));
const namedFile = (bytes, name = 'transfer.bin') => Object.assign(new Blob([bytes]), { name });

function postJson(port, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        Origin: `http://127.0.0.1:${port}`,
        Host: `127.0.0.1:${port}`,
        'X-Homedroid-Request': '1',
        ...headers,
      },
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({ status: res.statusCode, headers: res.headers, json: text ? JSON.parse(text) : null });
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function getReq(port, path) {
  return new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
    }).on('error', reject);
  });
}

test('i18n catalogues match and HTML data-copy keys exist', () => {
  const { en, ...translations } = shareCopy;
  assert.deepEqual(Object.keys(translations).sort(), ['ar', 'pt-BR']);
  for (const copy of Object.values(translations)) {
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(en).sort());
    for (const key of Object.keys(en)) {
      assert.ok(copy[key].trim());
      assert.deepEqual(copy[key].match(/\{\w+\}/g)?.sort(), en[key].match(/\{\w+\}/g)?.sort());
    }
  }
  const html = readFileSync(join(publicDir, 'index.html'), 'utf8');
  for (const [, key] of html.matchAll(/data-copy="([^"]+)"/g)) {
    assert.ok(en[key], `Missing copy key: ${key}`);
  }
});

test('LAN scoping groups devices by origin and private subnet', () => {
  const nets = [parseCidr('192.168.1.0/24'), parseCidr('10.0.0.0/8')];
  const baseHeaders = {
    origin: 'http://192.168.1.50:8800',
    host: '192.168.1.50:8800',
    'x-homedroid-request': '1',
  };
  const s1 = computeLanScope('192.168.1.10', baseHeaders, nets);
  const s2 = computeLanScope('192.168.1.25', baseHeaders, nets);
  assert.equal(s1, 'http://192.168.1.50:8800@192.168.1.0/24');
  assert.equal(s1, s2);

  // Public IP rejected
  assert.equal(computeLanScope('8.8.8.8', baseHeaders, nets), null);
  // Different subnet rejected
  assert.equal(computeLanScope('10.0.0.5', baseHeaders, nets), null);
  // Cross-site rejected
  assert.equal(browserAllowed('POST', { ...baseHeaders, 'sec-fetch-site': 'cross-site' }), false);
  // Missing X-Homedroid-Request header rejected
  assert.equal(browserAllowed('POST', { origin: baseHeaders.origin, host: baseHeaders.host }), false);
  // Loopback localhost allowed
  assert.equal(
    computeLanScope('::ffff:127.0.0.1', {
      origin: 'http://localhost:8800',
      host: 'localhost:8800',
      'x-homedroid-request': '1',
    }, nets),
    'http://localhost:8800',
  );
});

test('validSdp accepts host-only DTLS/SCTP datachannel and rejects relay/srflx', () => {
  assert.equal(validSdp(SAMPLE_OFFER_SDP), true);
  assert.equal(validSdp(SAMPLE_OFFER_SDP.replace('typ host', 'typ srflx')), false);
  assert.equal(validSdp(SAMPLE_OFFER_SDP.replace('typ host', 'typ relay')), false);
  assert.equal(validSdp('v=0\r\nm=audio 9 RTP/AVP 0\r\n' + SAMPLE_FP), false);
});

test('core lobby discovery, pairing, SDP relay, and presence expiry', () => {
  let now = 1000;
  const core = createDirectShareCore(() => now);
  const scope = 'http://192.168.1.50:8800@192.168.1.0/24';

  const a = core.handle('enter', { kind: 'phone' }, scope);
  const b = core.handle('enter', { kind: 'computer' }, scope);
  const otherLan = core.handle('enter', { kind: 'phone' }, 'http://10.0.0.5:8800@10.0.0.0/8');

  const listA = core.handle('devices', { device: a.device, key: a.key }, scope);
  assert.equal(listA.peers.length, 1);
  assert.equal(listA.peers[0].id, b.device);
  assert.equal(listA.peers[0].kind, 'computer');
  assert.equal(listA.peers[0].busy, false);

  // Cannot connect across scopes
  assert.throws(() => core.handle('connect', { device: a.device, key: a.key, peer: otherLan.device }, scope), { status: 404 });

  // Connect A -> B
  const seatA = core.handle('connect', { device: a.device, key: a.key, peer: b.device }, scope);
  assert.equal(seatA.host, true);
  assert.equal(seatA.peer.id, b.device);

  const listB = core.handle('devices', { device: b.device, key: b.key }, scope);
  assert.equal(listB.connection.room, seatA.room);
  assert.equal(listB.connection.host, false);

  // Signal offer -> answer
  core.handle('signal', { room: seatA.room, token: seatA.token, description: { type: 'offer', sdp: SAMPLE_OFFER_SDP } });
  const pollB = core.handle('poll', { room: listB.connection.room, token: listB.connection.token });
  assert.equal(pollB.description.type, 'offer');
  core.handle('signal', { room: listB.connection.room, token: listB.connection.token, description: { type: 'answer', sdp: SAMPLE_ANSWER_SDP } });
  const pollA = core.handle('poll', { room: seatA.room, token: seatA.token });
  assert.equal(pollA.description.type, 'answer');

  // Leave clears room and busy flags
  core.handle('leave', { room: seatA.room, token: seatA.token });
  assert.equal(core.handle('devices', { device: a.device, key: a.key }, scope).connection, null);

  // Presence expires after PRESENCE_MS
  now += PRESENCE_MS + 1;
  assert.throws(() => core.handle('devices', { device: b.device, key: b.key }, scope), { status: 404 });
});

test('batch transfer supports up to 32 files with single acceptance', { timeout: 5000 }, async () => {
  let offer;
  let result;
  let offerCount = 0;
  const { sender, receiver } = connectPipes((event, file, value) => {
    if (event === 'offer') { offer = file; offerCount++; }
    if (event === 'received') result = value;
  });

  assert.equal(maxFiles, 32);
  const files = Array.from({ length: 32 }, (_, i) => namedFile(i % 4 === 0 ? '' : `file-${i}`, `f${i}.txt`));
  const transfer = sender.send(files);
  await nextTurn();

  assert.equal(offerCount, 1);
  assert.equal(offer.entries.length, 32);
  receiver.accept(offer, batchSink(offer.entries, memorySink));
  assert.equal(await transfer, 'sent');
  assert.equal(result.files.length, 32);
  assert.equal(await result.files[0].text(), '');
  assert.equal(await result.files[1].text(), 'file-1');
  assert.equal(await result.files[31].text(), 'file-31');

  // 33 files rejected
  assert.equal(await sender.send([...files, namedFile('extra', 'extra.txt')]), 'protocol');
});

test('filename sanitization and invitation validation', () => {
  assert.equal(safeFileName('../\\bad\x00\u202e.txt'), '..__bad__.txt');
  assert.equal(safeFileName('..'), 'file');
  assert.equal(validFileOffer({ name: 'ok.txt', size: 0 }), true);
  assert.equal(validFileOffer({ name: 'bad', size: -1 }), false);
  assert.ok(invitationPattern.test(`#join=${'a'.repeat(32)}.${'b'.repeat(64)}`));
  assert.ok(!invitationPattern.test(`#join=${'a'.repeat(32)}.${'b'.repeat(63)}`));
});

test('HTTP server serves /share/ with security headers and passwordless LAN lobby', async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    // Root redirects to /share/
    const root = await getReq(port, '/');
    assert.equal(root.status, 302);
    assert.equal(root.headers.location, '/share/');

    // /share/ serves HTML with CSP & no-store
    const page = await getReq(port, '/share/');
    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /text\/html/);
    assert.equal(page.headers['cache-control'], 'no-store');
    assert.equal(page.headers['x-frame-options'], 'DENY');
    assert.equal(page.headers['content-security-policy'], PAGE_HEADERS['Content-Security-Policy']);

    // /share/app.js serves JS
    const js = await getReq(port, '/share/app.js');
    assert.equal(js.status, 200);
    assert.match(js.headers['content-type'], /javascript/);

    // No password needed for lobby enter + devices
    const enter1 = await postJson(port, '/api/direct-share/enter', { kind: 'computer' });
    const enter2 = await postJson(port, '/api/direct-share/enter', { kind: 'phone' });
    assert.equal(enter1.status, 200);
    assert.equal(enter2.status, 200);

    const devices = await postJson(port, '/api/direct-share/devices', {
      device: enter1.json.device,
      key: enter1.json.key,
    });
    assert.equal(devices.status, 200);
    assert.equal(devices.json.peers.length, 1);
    assert.equal(devices.json.peers[0].id, enter2.json.device);

    // Cross-site request blocked
    const blocked = await postJson(port, '/api/direct-share/enter', { kind: 'phone' }, { 'Sec-Fetch-Site': 'cross-site' });
    assert.equal(blocked.status, 403);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

function rawRequest(port, method, path, bodyBuf = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const reqHeaders = {
      Origin: `http://127.0.0.1:${port}`,
      Host: `127.0.0.1:${port}`,
      'X-Homedroid-Request': '1',
      ...headers,
    };
    if (bodyBuf) reqHeaders['Content-Length'] = bodyBuf.length;
    const req = http.request({ hostname: '127.0.0.1', port, path, method, headers: reqHeaders }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        buffer: Buffer.concat(chunks),
      }));
    });
    req.on('error', reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

test('QR generator builds valid matrix with finder patterns and SVG output', () => {
  const url = 'http://192.168.1.50:8800/d/0123456789abcdef0123456789abcdef';
  const qr = encodeQr(url);
  assert.ok(qr.version >= 1 && qr.version <= 10);
  assert.equal(qr.size, 17 + qr.version * 4);
  // Top-left finder pattern corners must be dark
  assert.equal(qr.modules[0][0], 1);
  assert.equal(qr.modules[0][6], 1);
  assert.equal(qr.modules[6][0], 1);
  assert.equal(qr.modules[3][3], 1);
  // Dark module
  assert.equal(qr.modules[4 * qr.version + 9][8], 1);
  // Timing pattern alternation
  assert.equal(qr.modules[6][8], 1);
  assert.equal(qr.modules[6][9], 0);
  const svg = qrToSvg(url);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /<path d="M/);
});

test('CRC-32 and ZIP filename deduplication are accurate', () => {
  assert.equal(crc32Update(0, Buffer.from('123456789')), 0xcbf43926);
  const used = new Set();
  assert.equal(uniqueZipName('photo.jpg', used), 'photo.jpg');
  assert.equal(uniqueZipName('photo.jpg', used), 'photo (2).jpg');
  assert.equal(uniqueZipName('README', used), 'README');
  assert.equal(uniqueZipName('README', used), 'README (2)');
});

test('Quick Share API: single-file instant download, multi-file ZIP, QR SVG, and delete', async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    // PWA manifest and service worker
    const manifest = await getReq(port, '/manifest.webmanifest');
    assert.equal(manifest.status, 200);
    assert.match(manifest.headers['content-type'], /manifest\+json/);
    const sw = await getReq(port, '/sw.js');
    assert.equal(sw.status, 200);
    assert.match(sw.headers['content-type'], /javascript/);

    // 1. Single-file quick share
    const created = await rawRequest(port, 'POST', '/api/quick-share');
    assert.equal(created.status, 200);
    const { token } = JSON.parse(created.buffer.toString('utf8'));
    assert.match(token, /^[0-9a-f]{32}$/);

    const payload = Buffer.from('hello-quick-share-lan');
    const up = await rawRequest(port, 'PUT', `/api/quick-share/${token}/file?name=hello.txt`, payload, {
      'Content-Type': 'application/octet-stream',
    });
    assert.equal(up.status, 200);

    const fin = await rawRequest(port, 'POST', `/api/quick-share/${token}/finish`);
    assert.equal(fin.status, 200);
    const summary = JSON.parse(fin.buffer.toString('utf8'));
    assert.match(summary.url, new RegExp(`/d/${token}$`));
    assert.match(summary.qrSvg, /^<svg /);

    // Direct GET /d/<token> triggers immediate file download
    const dl = await rawRequest(port, 'GET', `/d/${token}`);
    assert.equal(dl.status, 200);
    assert.match(dl.headers['content-disposition'], /attachment; filename="hello\.txt"/);
    assert.deepEqual(dl.buffer, payload);

    // QR SVG endpoint
    const qrSvg = await rawRequest(port, 'GET', `/api/quick-share/${token}/qr.svg`);
    assert.equal(qrSvg.status, 200);
    assert.match(qrSvg.headers['content-type'], /image\/svg\+xml/);

    // Delete removes share immediately
    const del = await rawRequest(port, 'DELETE', `/api/quick-share/${token}`);
    assert.equal(del.status, 200);
    const gone = await rawRequest(port, 'GET', `/d/${token}`);
    assert.equal(gone.status, 404);

    // 2. Multi-file quick share with streaming STORE ZIP
    const c2 = JSON.parse((await rawRequest(port, 'POST', '/api/quick-share')).buffer.toString('utf8'));
    await rawRequest(port, 'PUT', `/api/quick-share/${c2.token}/file?name=a.txt`, Buffer.from('alpha'));
    await rawRequest(port, 'PUT', `/api/quick-share/${c2.token}/file?name=b.txt`, Buffer.from('beta'));
    const f2 = JSON.parse((await rawRequest(port, 'POST', `/api/quick-share/${c2.token}/finish`)).buffer.toString('utf8'));
    assert.ok(f2.zipUrl);

    const batchPage = await rawRequest(port, 'GET', `/d/${c2.token}`);
    assert.equal(batchPage.status, 200);
    assert.match(batchPage.headers['content-type'], /text\/html/);
    assert.match(batchPage.buffer.toString('utf8'), /2 files ready/);

    const file1 = await rawRequest(port, 'GET', `/d/${c2.token}/1`);
    assert.equal(file1.status, 200);
    assert.equal(file1.buffer.toString('utf8'), 'beta');

    const zip = await rawRequest(port, 'GET', `/d/${c2.token}/all.zip`);
    assert.equal(zip.status, 200);
    assert.equal(zip.headers['content-type'], 'application/zip');
    assert.equal(zip.buffer.readUInt32LE(0), 0x04034b50); // Local file header signature
    assert.equal(zip.buffer.readUInt32LE(zip.buffer.length - 22), 0x06054b50); // EOCD signature
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
