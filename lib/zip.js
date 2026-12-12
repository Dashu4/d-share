'use strict';

const fs = require('node:fs');

// Standard CRC-32 table (IEEE 802.3)
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32Update(crc, buf) {
  let c = crc ^ 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function crc32File(filePath) {
  return new Promise((resolve, reject) => {
    let crc = 0;
    const stream = fs.createReadStream(filePath);
    stream.on('data', chunk => { crc = crc32Update(crc, chunk); });
    stream.on('error', reject);
    stream.on('end', () => resolve(crc >>> 0));
  });
}

/**
 * Deduplicate filenames inside a ZIP archive (e.g., photo.jpg, photo (2).jpg).
 */
function uniqueZipName(name, used) {
  let candidate = name;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    const dot = name.lastIndexOf('.');
    if (dot > 0) {
      candidate = `${name.slice(0, dot)} (${counter})${name.slice(dot)}`;
    } else {
      candidate = `${name} (${counter})`;
    }
    counter++;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

/**
 * Stream a STORE (uncompressed, method 0) ZIP archive directly to an HTTP response.
 * Uncompressed STORE achieves maximum LAN transfer speed with near-zero CPU overhead.
 */
async function streamZip(res, files) {
  const used = new Set();
  const entries = [];
  for (const file of files) {
    const stat = fs.statSync(file.path);
    const crc = await crc32File(file.path);
    const name = uniqueZipName(file.name, used);
    entries.push({ path: file.path, nameBuf: Buffer.from(name, 'utf8'), size: stat.size, crc });
  }

  // Compute exact Content-Length up front for reliable browser progress bars
  let totalLength = 22; // End of central directory
  for (const e of entries) {
    totalLength += 30 + e.nameBuf.length + e.size; // Local header + data
    totalLength += 46 + e.nameBuf.length;          // Central directory header
  }

  res.writeHead(200, {
    'Content-Type': 'application/zip',
    'Content-Disposition': 'attachment; filename="direct-share-files.zip"',
    'Content-Length': String(totalLength),
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
  });

  const centralHeaders = [];
  let offset = 0;

  for (const e of entries) {
    const localHeader = Buffer.alloc(30 + e.nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0); // Local file header signature
    localHeader.writeUInt16LE(20, 4);         // Version needed
    localHeader.writeUInt16LE(0x0800, 6);     // UTF-8 flag
    localHeader.writeUInt16LE(0, 8);          // Compression method: STORE
    localHeader.writeUInt16LE(0, 10);         // Mod time
    localHeader.writeUInt16LE(0, 12);         // Mod date
    localHeader.writeUInt32LE(e.crc, 14);     // CRC-32
    localHeader.writeUInt32LE(e.size, 18);    // Compressed size
    localHeader.writeUInt32LE(e.size, 22);    // Uncompressed size
    localHeader.writeUInt16LE(e.nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    e.nameBuf.copy(localHeader, 30);

    res.write(localHeader);
    await new Promise((resolve, reject) => {
      const stream = fs.createReadStream(e.path);
      stream.on('error', reject);
      stream.on('end', resolve);
      stream.pipe(res, { end: false });
    });

    const central = Buffer.alloc(46 + e.nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0); // Central directory signature
    central.writeUInt16LE(20, 4);         // Version made by
    central.writeUInt16LE(20, 6);         // Version needed
    central.writeUInt16LE(0x0800, 8);     // UTF-8 flag
    central.writeUInt16LE(0, 10);         // STORE
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(e.crc, 16);
    central.writeUInt32LE(e.size, 20);
    central.writeUInt32LE(e.size, 24);
    central.writeUInt16LE(e.nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    e.nameBuf.copy(central, 46);
    centralHeaders.push(central);

    offset += localHeader.length + e.size;
  }

  let cdSize = 0;
  for (const ch of centralHeaders) {
    res.write(ch);
    cdSize += ch.length;
  }

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  res.end(eocd);
}

module.exports = { crc32Update, crc32File, uniqueZipName, streamZip };
