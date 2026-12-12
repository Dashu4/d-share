'use strict';

const os = require('node:os');

/**
 * Parse an IPv4 address into a 32-bit unsigned integer, or null if invalid.
 */
function parseIpv4(value) {
  if (typeof value !== 'string') return null;
  const parts = value.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^(?:0|[1-9][0-9]{0,2})$/.test(part)) return null;
    const octet = Number(part);
    if (octet < 0 || octet > 255) return null;
    num = ((num << 8) | octet) >>> 0;
  }
  return num;
}

/**
 * Normalize an IP address string (strips IPv4-mapped IPv6 prefix `::ffff:` and zone IDs).
 */
function normalizeIp(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().replace(/^\[|\]$/g, '').split('%')[0];
  if (!trimmed) return null;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(trimmed);
  if (mapped) return mapped[1];
  return trimmed;
}

/**
 * Check if an IP address is loopback (127.0.0.0/8 or ::1).
 */
function isLoopback(ip) {
  const norm = normalizeIp(ip);
  if (!norm) return false;
  if (norm === '::1') return true;
  const v4 = parseIpv4(norm);
  return v4 !== null && ((v4 >>> 24) === 127);
}

/**
 * Parse an IPv6 address into a BigInt (128-bit), or null if invalid.
 */
function parseIpv6(value) {
  const norm = normalizeIp(value);
  if (!norm || !norm.includes(':')) return null;
  const sides = norm.split('::');
  if (sides.length > 2) return null;
  const parseGroup = g => (g ? g.split(':').filter(Boolean) : []);
  const left = parseGroup(sides[0]);
  const right = sides.length === 2 ? parseGroup(sides[1]) : [];
  if (sides.length === 1 && left.length !== 8) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;
  const groups = sides.length === 2
    ? [...left, ...Array(missing).fill('0'), ...right]
    : left;
  if (groups.length !== 8) return null;
  let result = 0n;
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    result = (result << 16n) | BigInt(parseInt(group, 16));
  }
  return result;
}

/**
 * Parse a CIDR string (IPv4 or IPv6) into a matcher object.
 */
function parseCidr(cidr) {
  if (typeof cidr !== 'string') return null;
  const [addr, prefixStr, extra] = cidr.trim().split('/');
  if (extra !== undefined || prefixStr === undefined) return null;
  if (!/^(?:0|[1-9][0-9]*)$/.test(prefixStr)) return null;
  const prefix = Number(prefixStr);

  const v4 = parseIpv4(addr);
  if (v4 !== null) {
    if (prefix < 0 || prefix > 32) return null;
    const mask = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
    const network = (v4 & mask) >>> 0;
    return {
      family: 4,
      prefix,
      raw: cidr.trim(),
      contains(ip) {
        const target = parseIpv4(normalizeIp(ip));
        if (target === null) return false;
        return ((target & mask) >>> 0) === network;
      },
    };
  }

  const v6 = parseIpv6(addr);
  if (v6 !== null) {
    if (prefix < 0 || prefix > 128) return null;
    const shift = BigInt(128 - prefix);
    const mask = prefix === 0 ? 0n : (((1n << 128n) - 1n) >> shift) << shift;
    const network = v6 & mask;
    return {
      family: 6,
      prefix,
      raw: cidr.trim(),
      contains(ip) {
        const target = parseIpv6(normalizeIp(ip));
        if (target === null) return false;
        return (target & mask) === network;
      },
    };
  }
  return null;
}

const PRIVATE_NETWORKS = [
  '10.0.0.0/8',
  '172.16.0.0/12',
  '192.168.0.0/16',
  'fc00::/7',
].map(parseCidr);

/**
 * List private LAN subnets currently attached to this host.
 */
function getLanNetworks() {
  const interfaces = os.networkInterfaces();
  const seen = new Set();
  const cidrs = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.internal) continue;
      if (info.cidr) {
        const parsed = parseCidr(info.cidr);
        if (parsed && PRIVATE_NETWORKS.some(net => net.contains(info.address))) {
          if (!seen.has(parsed.raw)) {
            seen.add(parsed.raw);
            cidrs.push(parsed);
          }
        }
      }
    }
  }
  return cidrs;
}

/**
 * List non-internal private IPv4 addresses for printing convenient LAN URLs.
 */
function getLanAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.internal || info.family !== 'IPv4') continue;
      if (PRIVATE_NETWORKS.some(net => net.contains(info.address))) {
        addresses.push({ interface: name, address: info.address });
      }
    }
  }
  return addresses;
}

/**
 * Validate same-origin browser request headers (mirrors AuthSecurity.browserAllowed).
 */
function browserAllowed(method, headers) {
  if (headers['sec-fetch-site'] === 'cross-site') return false;
  if (headers.origin) {
    let originUrl;
    try {
      originUrl = new URL(headers.origin);
    } catch {
      return false;
    }
    const host = (headers.host || '').toLowerCase();
    if (!host || originUrl.host.toLowerCase() !== host) return false;
  }
  if (method === 'GET' || method === 'HEAD') return true;
  return headers['x-homedroid-request'] === '1';
}

/**
 * Scope LAN discovery to a browser origin on a directly attached private network.
 * Mirrors Homedroid's DirectShareNetworkCore.scope().
 */
function computeLanScope(remote, headers, networks) {
  const originHeader = headers.origin;
  if (!originHeader) return null;
  let originUrl;
  try {
    originUrl = new URL(originHeader);
  } catch {
    return null;
  }
  if (!originUrl.hostname || !browserAllowed('POST', headers)) return null;

  const remoteIp = normalizeIp(remote);
  if (!remoteIp) return null;

  const originText = originUrl.origin.toLowerCase();
  let peerIp = remoteIp;

  if (isLoopback(remoteIp)) {
    if ('cf-connecting-ip' in headers) return null;
    const xff = headers['x-forwarded-for'];
    if (!xff) {
      const localOrigin = originUrl.hostname === 'localhost' || isLoopback(originUrl.hostname);
      return localOrigin ? originText : null;
    }
    if (originUrl.protocol !== 'https:' || headers['x-forwarded-proto'] !== 'https') return null;
    const lastHop = normalizeIp(xff.split(',').pop());
    if (!lastHop) return null;
    peerIp = lastHop;
  }

  if (!PRIVATE_NETWORKS.some(net => net.contains(peerIp))) return null;

  const matching = networks.filter(net => net.contains(peerIp));
  if (matching.length === 0) return null;
  matching.sort((a, b) => b.prefix - a.prefix);
  const network = matching[0];

  if (originUrl.protocol === 'http:') {
    const destIp = normalizeIp(originUrl.hostname);
    if (!destIp || !network.contains(destIp)) return null;
  }

  return `${originText}@${network.raw}`;
}

module.exports = {
  parseIpv4,
  parseIpv6,
  normalizeIp,
  isLoopback,
  parseCidr,
  getLanNetworks,
  getLanAddresses,
  browserAllowed,
  computeLanScope,
};
