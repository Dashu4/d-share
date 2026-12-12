'use strict';

/**
 * Zero-dependency QR Code generator (Byte mode, EC Level L, Versions 1-10)
 * Produces a crisp, standards-compliant SVG string ready to scan by any phone camera.
 */

// GF(256) log/exp tables with primitive polynomial 0x11d (285)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const msg = new Uint8Array(data.length + ecCount);
  msg.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const factor = msg[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return msg.slice(data.length);
}

// Version specs for EC Level L (ISO/IEC 18004 Table 9):
// [version, totalDataCodewords, ecPerBlock, [[numBlocks, dataPerBlock], ...], alignmentCenters]
const VERSION_SPECS_L = [
  null,
  [1, 19, 7, [[1, 19]], []],
  [2, 34, 10, [[1, 34]], [6, 18]],
  [3, 55, 15, [[1, 55]], [6, 22]],
  [4, 80, 20, [[1, 80]], [6, 26]],
  [5, 108, 26, [[1, 108]], [6, 30]],
  [6, 136, 18, [[2, 68]], [6, 34]],
  [7, 156, 20, [[2, 78]], [6, 22, 38]],
  [8, 194, 24, [[2, 97]], [6, 24, 42]],
  [9, 232, 30, [[2, 116]], [6, 26, 46]],
  [10, 274, 18, [[2, 68], [2, 69]], [6, 28, 50]],
];

function selectVersion(byteLength) {
  for (let v = 1; v < VERSION_SPECS_L.length; v++) {
    const spec = VERSION_SPECS_L[v];
    const countBits = v <= 9 ? 8 : 16;
    const headerBits = 4 + countBits;
    const capacityBytes = Math.floor((spec[1] * 8 - headerBits) / 8);
    if (byteLength <= capacityBytes) return spec;
  }
  throw new Error('QR payload too large');
}

function buildCodewords(bytes, spec) {
  const [version, totalData, ecPerBlock, blockGroups] = spec;
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  // Mode: Byte (0100)
  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const totalBits = totalData * 8;
  const termLen = Math.min(4, totalBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    data.push(byte);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (data.length < totalData) {
    data.push(padBytes[padIdx & 1]);
    padIdx++;
  }

  // Split into RS blocks
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (const [numBlocks, dataPerBlock] of blockGroups) {
    for (let i = 0; i < numBlocks; i++) {
      const block = Uint8Array.from(data.slice(offset, offset + dataPerBlock));
      offset += dataPerBlock;
      dataBlocks.push(block);
      ecBlocks.push(rsEncode(block, ecPerBlock));
    }
  }

  // Interleave data codewords then EC codewords
  const out = [];
  const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) out.push(block[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const block of ecBlocks) {
      out.push(block[i]);
    }
  }
  return out;
}

function makeMatrix(size) {
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));
  return { size, modules, reserved };
}

function setModule(mat, r, c, dark, isReserved = true) {
  if (r < 0 || c < 0 || r >= mat.size || c >= mat.size) return;
  mat.modules[r][c] = dark ? 1 : 0;
  if (isReserved) mat.reserved[r][c] = 1;
}

function placeFinder(mat, top, left) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = top + r;
      const cc = left + c;
      if (rr < 0 || cc < 0 || rr >= mat.size || cc >= mat.size) continue;
      const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
      const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      setModule(mat, rr, cc, inOuter && (isBorder || isCenter), true);
    }
  }
}

function placeAlignment(mat, row, col) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const dist = Math.max(Math.abs(r), Math.abs(c));
      setModule(mat, row + r, col + c, dist !== 1, true);
    }
  }
}

function placeFunctionPatterns(mat, spec) {
  const [version, , , , align] = spec;
  const s = mat.size;

  placeFinder(mat, 0, 0);
  placeFinder(mat, 0, s - 7);
  placeFinder(mat, s - 7, 0);

  // Timing patterns
  for (let i = 8; i < s - 8; i++) {
    const dark = (i & 1) === 0;
    setModule(mat, 6, i, dark, true);
    setModule(mat, i, 6, dark, true);
  }

  // Alignment patterns (skip corners overlapping finder patterns)
  for (const r of align) {
    for (const c of align) {
      if ((r <= 8 && c <= 8) || (r <= 8 && c >= s - 9) || (r >= s - 9 && c <= 8)) continue;
      placeAlignment(mat, r, c);
    }
  }

  // Dark module
  setModule(mat, 4 * version + 9, 8, true, true);

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      mat.reserved[8][i] = 1;
      mat.reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    mat.reserved[8][s - 1 - i] = 1;
    mat.reserved[s - 1 - i][8] = 1;
  }

  // Reserve version info areas (v7+)
  if (version >= 7) {
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3; c++) {
        mat.reserved[r][s - 11 + c] = 1;
        mat.reserved[s - 11 + c][r] = 1;
      }
    }
  }
}

function bchEncode(value, dataBits, poly, polyDegree) {
  let rem = value << polyDegree;
  const totalBits = dataBits + polyDegree;
  for (let i = totalBits - 1; i >= polyDegree; i--) {
    if ((rem >>> i) & 1) rem ^= poly << (i - polyDegree);
  }
  return (value << polyDegree) | rem;
}

function placeFormatInfo(mat, ecLevelBits, mask) {
  // EC Level L = 01 (1)
  const formatData = (ecLevelBits << 3) | mask;
  const formatBits = bchEncode(formatData, 5, 0x537, 10) ^ 0x5412;
  const s = mat.size;

  for (let i = 0; i < 15; i++) {
    const bit = (formatBits >>> i) & 1;
    // Copy 1 (around top-left)
    if (i < 6) mat.modules[i][8] = bit;
    else if (i < 8) mat.modules[i + 1][8] = bit;
    else mat.modules[s - 15 + i][8] = bit;

    // Copy 2 (top-right and bottom-left)
    if (i < 8) mat.modules[8][s - 1 - i] = bit;
    else if (i < 9) mat.modules[8][15 - i] = bit;
    else mat.modules[8][14 - i] = bit;
  }
}

function placeVersionInfo(mat, version) {
  if (version < 7) return;
  const bits = bchEncode(version, 6, 0x1f25, 12);
  const s = mat.size;
  for (let i = 0; i < 18; i++) {
    const bit = (bits >>> i) & 1;
    const a = Math.floor(i / 3);
    const b = i % 3;
    mat.modules[a][s - 11 + b] = bit;
    mat.modules[s - 11 + b][a] = bit;
  }
}

function placeData(mat, codewords) {
  const s = mat.size;
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let col = s - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < s; i++) {
      const r = upward ? s - 1 - i : i;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (mat.reserved[r][c]) continue;
        let bit = 0;
        if (bitIndex < totalBits) {
          bit = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
          bitIndex++;
        }
        mat.modules[r][c] = bit;
      }
    }
    upward = !upward;
  }
}

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function penaltyScore(mat) {
  const s = mat.size;
  let score = 0;

  // Rule 1: runs of 5+ same color
  for (let r = 0; r < s; r++) {
    let run = 1;
    for (let c = 1; c < s; c++) {
      if (mat.modules[r][c] === mat.modules[r][c - 1]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < s; c++) {
    let run = 1;
    for (let r = 1; r < s; r++) {
      if (mat.modules[r][c] === mat.modules[r - 1][c]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < s - 1; r++) {
    for (let c = 0; c < s - 1; c++) {
      const v = mat.modules[r][c];
      if (v === mat.modules[r][c + 1] && v === mat.modules[r + 1][c] && v === mat.modules[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 4: dark ratio balance
  let dark = 0;
  for (let r = 0; r < s; r++) {
    for (let c = 0; c < s; c++) dark += mat.modules[r][c];
  }
  const pct = (dark * 100) / (s * s);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

function encodeQr(text) {
  const bytes = Buffer.from(String(text), 'utf8');
  const spec = selectVersion(bytes.length);
  const version = spec[0];
  const size = 17 + version * 4;
  const codewords = buildCodewords(bytes, spec);

  const base = makeMatrix(size);
  placeFunctionPatterns(base, spec);
  placeData(base, codewords);

  let bestMat = null;
  let bestScore = Infinity;
  let bestMask = 0;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = makeMatrix(size);
    const fn = MASK_FNS[mask];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        candidate.reserved[r][c] = base.reserved[r][c];
        candidate.modules[r][c] = base.reserved[r][c]
          ? base.modules[r][c]
          : (base.modules[r][c] ^ (fn(r, c) ? 1 : 0));
      }
    }
    placeFormatInfo(candidate, 0b01, mask);
    placeVersionInfo(candidate, version);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMat = candidate;
      bestMask = mask;
    }
  }

  return { version, size, mask: bestMask, modules: bestMat.modules };
}

function qrToSvg(text, { margin = 4, darkColor = '#111827', lightColor = '#ffffff' } = {}) {
  const qr = encodeQr(text);
  const viewSize = qr.size + margin * 2;
  let path = '';
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r][c]) {
        path += `M${c + margin},${r + margin}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewSize} ${viewSize}" shape-rendering="crispEdges" role="img" aria-label="QR code">` +
    `<rect width="${viewSize}" height="${viewSize}" fill="${lightColor}"/>` +
    `<path d="${path}" fill="${darkColor}"/>` +
    `</svg>`;
}

module.exports = { encodeQr, qrToSvg };
