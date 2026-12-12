'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { qrToSvg } = require('./qr');

const TOKEN_RE = /^[0-9a-f]{32}$/;
const MAX_SHARES = 64;
const MAX_FILES_PER_SHARE = 32;
const SHARE_TTL_MS = 30 * 60_000; // 30 minutes

function safeName(name) {
  const raw = String(name || 'file');
  const cleaned = raw
    .replace(/[\x00-\x1f\x7f/\\:*?"<>|\u202a-\u202e\u2066-\u2069]/g, '_')
    .trim()
    .replace(/[. ]+$/, '');
  return cleaned.slice(0, 240) || 'file';
}

function encodeContentDisposition(filename) {
  const ascii = filename.replace(/[^\x20-\x7e]|["\\]/g, '_');
  const utf8 = encodeURIComponent(filename).replace(/'/g, '%27');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

function createQuickShareStore({
  baseDir = path.join(os.tmpdir(), 'direct-share-quick'),
  ttlMs = SHARE_TTL_MS,
  clock = () => Date.now(),
} = {}) {
  fs.mkdirSync(baseDir, { recursive: true });
  const shares = new Map();

  function removeDir(dir) {
    fs.rm(dir, { recursive: true, force: true }, () => {});
  }

  function prune(now = clock()) {
    for (const [token, entry] of shares) {
      if (entry.until <= now) {
        shares.delete(token);
        removeDir(entry.dir);
      }
    }
  }

  function createShare() {
    const now = clock();
    prune(now);
    if (shares.size >= MAX_SHARES) {
      const oldest = shares.keys().next().value;
      if (oldest) removeShare(oldest);
    }
    const token = randomBytes(16).toString('hex');
    const dir = path.join(baseDir, token);
    fs.mkdirSync(dir, { recursive: true });
    const entry = {
      token,
      dir,
      files: [],
      createdAt: now,
      until: now + ttlMs,
    };
    shares.set(token, entry);
    return entry;
  }

  function getShare(token) {
    if (!TOKEN_RE.test(token)) return null;
    prune();
    const entry = shares.get(token);
    if (!entry) return null;
    return entry;
  }

  function addFileStream(token, rawName, req, maxFileBytes = 10 * 1024 * 1024 * 1024) {
    const entry = getShare(token);
    if (!entry) return Promise.reject(Object.assign(new Error('Share not found'), { status: 404 }));
    if (entry.files.length >= MAX_FILES_PER_SHARE) {
      return Promise.reject(Object.assign(new Error('Too many files (max 32)'), { status: 400 }));
    }

    const index = entry.files.length;
    const fileName = safeName(rawName);
    const filePath = path.join(entry.dir, String(index));

    return new Promise((resolve, reject) => {
      let bytes = 0;
      let failed = false;
      const out = fs.createWriteStream(filePath);

      const fail = (status, msg) => {
        if (failed) return;
        failed = true;
        out.destroy();
        fs.unlink(filePath, () => {});
        reject(Object.assign(new Error(msg), { status }));
      };

      req.on('data', chunk => {
        bytes += chunk.length;
        if (bytes > maxFileBytes) {
          req.destroy();
          fail(413, 'File too large');
        }
      });
      req.on('error', () => fail(400, 'Upload interrupted'));
      out.on('error', () => fail(500, 'Could not save file'));
      out.on('finish', () => {
        if (failed) return;
        const record = { index, name: fileName, size: bytes, path: filePath };
        entry.files.push(record);
        entry.until = clock() + ttlMs;
        resolve(record);
      });
      req.pipe(out);
    });
  }

  function summarize(entry, baseUrl) {
    const url = `${baseUrl}/d/${entry.token}`;
    const totalSize = entry.files.reduce((sum, f) => sum + f.size, 0);
    return {
      token: entry.token,
      url,
      zipUrl: entry.files.length > 1 ? `${url}/all.zip` : null,
      qrUrl: `${baseUrl}/api/quick-share/${entry.token}/qr.svg`,
      qrSvg: qrToSvg(url),
      totalSize,
      expiresInMs: Math.max(0, entry.until - clock()),
      files: entry.files.map(f => ({
        index: f.index,
        name: f.name,
        size: f.size,
        url: `${url}/${f.index}`,
      })),
    };
  }

  function removeShare(token) {
    const entry = shares.get(token);
    if (!entry) return false;
    shares.delete(token);
    removeDir(entry.dir);
    return true;
  }

  function cleanupAll() {
    for (const entry of shares.values()) {
      removeDir(entry.dir);
    }
    shares.clear();
  }

  return {
    createShare,
    getShare,
    addFileStream,
    summarize,
    removeShare,
    prune,
    cleanupAll,
  };
}

module.exports = {
  TOKEN_RE,
  MAX_FILES_PER_SHARE,
  SHARE_TTL_MS,
  safeName,
  encodeContentDisposition,
  createQuickShareStore,
};
