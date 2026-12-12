'use strict';

const { randomBytes, timingSafeEqual } = require('node:crypto');

const LOBBY_ACTIONS = new Set(['enter', 'devices', 'connect', 'depart']);
const ROOM_ACTIONS = new Set(['create', 'join', 'signal', 'poll', 'leave']);
const ACTIONS = new Set([...ROOM_ACTIONS, ...LOBBY_ACTIONS]);
const DEVICE_KINDS = new Set(['computer', 'phone', 'tablet', 'browser']);

const MAX_VISITORS = 48;
const PRESENCE_MS = 30_000;
const MAX_ROOMS = 32;
const ROOM_MS = 5 * 60_000;
const CLOSED_MS = 15_000;
const MAX_SDP = 32 * 1024;
const ROOM_BYTES = 16;
const TOKEN_BYTES = 32;

const ROOM_ID_RE = /^[0-9a-f]{32}$/;
const TOKEN_RE = /^[0-9a-f]{64}$/;
const SDP_LINE_RE = /^[a-z]=[ -~]*$/;
const DATA_MEDIA_RE = /^m=application [0-9]+ (?:UDP|TCP)\/DTLS\/SCTP webrtc-datachannel$/;
const FINGERPRINT_RE = /^a=fingerprint:sha-256 ([0-9a-f]{2}:){31}[0-9a-f]{2}$/i;

class ShareProblem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const invalid = () => { throw new ShareProblem(400, 'Invalid share request'); };
const missing = () => { throw new ShareProblem(404, 'Share room unavailable'); };
const conflict = () => { throw new ShareProblem(409, 'Share room state changed'); };
const ok = () => ({ ok: true });

function secret(bytes) {
  return randomBytes(bytes).toString('hex');
}

function constantEqual(expected, given) {
  if (!expected || typeof given !== 'string') return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(given, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function hasExactKeys(obj, keys) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const actual = Object.keys(obj);
  return actual.length === keys.length && keys.every(k => Object.hasOwn(obj, k));
}

/**
 * Validate WebRTC SDP for direct host-only DTLS/SCTP data channels.
 * Mirrors Homedroid's DirectShareCore.validSdp().
 */
function validSdp(sdp) {
  if (typeof sdp !== 'string' || sdp.length > MAX_SDP) return false;
  const lines = sdp.replace(/(?:\r?\n)+$/, '').split(/\r?\n/);
  if (lines[0] !== 'v=0' || !lines.every(line => SDP_LINE_RE.test(line))) return false;
  const media = lines.filter(line => line.startsWith('m='));
  if (media.length !== 1 || !DATA_MEDIA_RE.test(media[0])) return false;
  if (!lines.some(line => FINGERPRINT_RE.test(line))) return false;
  return lines
    .filter(line => line.startsWith('a=candidate:'))
    .every(line => {
      const fields = line.split(' ', 9);
      return fields[6] === 'typ' && fields[7] === 'host';
    });
}

/**
 * In-memory signaling & LAN lobby core. Holds only setup SDP descriptions
 * for one direct browser-to-browser WebRTC DataChannel per room.
 */
function createDirectShareCore(clock = () => Date.now()) {
  const rooms = new Map();
  const visitors = new Map();

  function newId(map) {
    let id = secret(ROOM_BYTES);
    while (map.has(id)) id = secret(ROOM_BYTES);
    return id;
  }

  function newRoom(now, invite) {
    if (rooms.size >= MAX_ROOMS) throw new ShareProblem(429, 'Too many share rooms');
    const id = newId(rooms);
    const room = {
      host: secret(TOKEN_BYTES),
      invite,
      guest: null,
      offer: null,
      answer: null,
      closed: false,
      until: now + ROOM_MS,
    };
    rooms.set(id, room);
    return [id, room];
  }

  function closeRoom(id, now) {
    for (const visitor of visitors.values()) {
      if (visitor.seat && visitor.seat.room === id) visitor.seat = null;
    }
    const room = rooms.get(id);
    if (room && !room.closed) {
      room.closed = true;
      room.until = Math.min(room.until, now + CLOSED_MS);
      room.invite = null;
      room.offer = null;
      room.answer = null;
    }
  }

  function seatJson(seat) {
    const peer = { id: seat.peerId, kind: seat.peerKind };
    if (seat.peerName) peer.name = seat.peerName;
    return {
      room: seat.room,
      token: seat.token,
      host: seat.host,
      peer,
    };
  }

  function cleanDeviceName(raw) {
    if (typeof raw !== 'string') return '';
    return raw.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 48);
  }

  function connectPeer(id, visitor, peerId, now) {
    if (typeof peerId !== 'string' || !ROOM_ID_RE.test(peerId) || id === peerId) invalid();
    if (visitor.seat) {
      if (visitor.seat.peerId === peerId) return seatJson(visitor.seat);
      conflict();
    }
    const peer = visitors.get(peerId);
    if (!peer || peer.scope !== visitor.scope) missing();
    if (peer.seat) conflict();

    const [roomId, room] = newRoom(now, null);
    const guest = secret(TOKEN_BYTES);
    room.guest = guest;
    peer.seat = { room: roomId, token: guest, host: false, peerId: id, peerKind: visitor.kind, peerName: visitor.name };
    visitor.seat = { room: roomId, token: room.host, host: true, peerId, peerKind: peer.kind, peerName: peer.name };
    return seatJson(visitor.seat);
  }

  function handleLobby(action, body, scope, now) {
    if (!scope) throw new ShareProblem(403, 'LAN required');

    if (action === 'enter') {
      const validEnter = hasExactKeys(body, ['kind']) || hasExactKeys(body, ['kind', 'name']);
      if (!validEnter || !DEVICE_KINDS.has(body.kind)) invalid();
      if (visitors.size >= MAX_VISITORS) throw new ShareProblem(429, 'Too many devices');
      const id = newId(visitors);
      const token = secret(TOKEN_BYTES);
      const name = cleanDeviceName(body.name);
      visitors.set(id, { scope, kind: body.kind, name, token, until: now + PRESENCE_MS, seat: null });
      return { device: id, key: token };
    }

    const keys = action === 'connect' ? ['device', 'key', 'peer'] : ['device', 'key'];
    if (!hasExactKeys(body, keys)) invalid();
    const { device: id, key } = body;
    if (typeof id !== 'string' || !ROOM_ID_RE.test(id) || typeof key !== 'string' || !TOKEN_RE.test(key)) {
      invalid();
    }
    const visitor = visitors.get(id);
    if (!visitor || visitor.scope !== scope || !constantEqual(visitor.token, key)) missing();
    visitor.until = now + PRESENCE_MS;

    if (action === 'devices') {
      const peers = [];
      for (const [peerId, peer] of visitors) {
        if (peerId !== id && peer.scope === scope) {
          const item = { id: peerId, kind: peer.kind, busy: peer.seat !== null };
          if (peer.name) item.name = peer.name;
          peers.push(item);
        }
      }
      return { peers, connection: visitor.seat ? seatJson(visitor.seat) : null };
    }
    if (action === 'connect') {
      return connectPeer(id, visitor, body.peer, now);
    }
    if (action === 'depart') {
      if (visitor.seat) closeRoom(visitor.seat.room, now);
      visitors.delete(id);
      return ok();
    }
    missing();
  }

  function handleSignal(room, isHost, data) {
    if (!hasExactKeys(data, ['type', 'sdp'])) invalid();
    const { type, sdp } = data;
    if ((type !== 'offer' && type !== 'answer') || !validSdp(sdp)) invalid();
    const expectedType = isHost ? 'offer' : 'answer';
    if (room.closed || type !== expectedType || (!isHost && !room.offer)) conflict();
    const previous = isHost ? room.offer : room.answer;
    if (previous && (previous.type !== type || previous.sdp !== sdp)) conflict();
    const description = { type, sdp };
    if (isHost) room.offer = description;
    else room.answer = description;
    return ok();
  }

  function handle(action, body, scope = null) {
    const now = clock();
    for (const [id, room] of rooms) if (room.until <= now) rooms.delete(id);
    for (const [id, visitor] of visitors) if (visitor.until <= now) visitors.delete(id);

    if (LOBBY_ACTIONS.has(action)) return handleLobby(action, body, scope, now);
    if (action === 'create') {
      if (!hasExactKeys(body, [])) invalid();
      const [id, room] = newRoom(now, secret(TOKEN_BYTES));
      return { room: id, token: room.host, invite: room.invite };
    }

    const keys = action === 'signal' ? ['room', 'token', 'description'] : ['room', 'token'];
    if (!hasExactKeys(body, keys)) invalid();
    const { room: id, token } = body;
    if (typeof id !== 'string' || !ROOM_ID_RE.test(id) || typeof token !== 'string' || !TOKEN_RE.test(token)) {
      invalid();
    }

    const room = rooms.get(id);
    if (!room) {
      if (action === 'leave') {
        for (const visitor of visitors.values()) {
          if (visitor.seat && visitor.seat.room === id && constantEqual(visitor.seat.token, token)) {
            closeRoom(id, now);
            return ok();
          }
        }
      }
      missing();
    }

    if (action === 'join') {
      if (!constantEqual(room.invite, token)) missing();
      const guest = secret(TOKEN_BYTES);
      room.guest = guest;
      room.invite = null;
      return { token: guest };
    }

    const isHost = constantEqual(room.host, token);
    if (!isHost && !constantEqual(room.guest, token)) missing();

    if (action === 'poll') {
      return {
        joined: room.guest !== null,
        closed: room.closed,
        description: isHost ? room.answer : room.offer,
      };
    }
    if (action === 'signal') return handleSignal(room, isHost, body.description);
    if (action === 'leave') {
      closeRoom(id, now);
      return ok();
    }
    missing();
  }

  return { handle, _rooms: rooms, _visitors: visitors };
}

module.exports = {
  LOBBY_ACTIONS,
  ROOM_ACTIONS,
  ACTIONS,
  MAX_VISITORS,
  PRESENCE_MS,
  MAX_ROOMS,
  ROOM_MS,
  CLOSED_MS,
  MAX_SDP,
  ShareProblem,
  validSdp,
  createDirectShareCore,
};
