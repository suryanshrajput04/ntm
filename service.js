/**
 * TizenBrew Background Service for NetMirror TV
 *
 * Lightweight, zero-dependency Node.js HTTP server:
 * 1. Serves static web UI files when running standalone from disk (PC/LAN mode).
 *    Safely skips static FS lookup when executed inside TizenBrew's VM sandbox
 *    (where __dirname is undefined and TizenBrew's built-in proxy serves web/).
 * 2. API Proxy (/proxy/api): executes GET requests with exact headers & unrestricted User-Agent
 * 3. Media & HLS Proxy (/proxy/media): attaches Referer & UA, rewrites .m3u8 playlists,
 *    sniffs disguised MPEG-TS video (.jpg) and audio (.js) segments (0x47 sync byte)
 *    and overrides Content-Type to 'video/mp2t' so TV media engines decode properly.
 * 4. Diagnostics & Debug Bridge (/proxy/debug): allows TV app to export debug logs,
 *    and allows developers/users to read/copy them from any phone/PC on the LAN.
 * 5. Multi-port listener on 8787, 8100, 8101, 8788, 8999 with dedicated loopback + LAN binding.
 */

const http = require('http');
const https = require('https');
const url = require('url');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const dns = require('dns');
const net = require('net');

const INSECURE_TLS = process.env.NM_INSECURE_TLS === '1';
const MAX_M3U8_BYTES = 8 * 1024 * 1024;
const MAX_DEBUG_BYTES = 262144;
const STATIC_CACHE_MAX_BYTES = 12 * 1024 * 1024;
const STATIC_CACHE_MAX_FILE_BYTES = 1024 * 1024;
const STATIC_GZIP_MIN_BYTES = 256;
const DNS_CACHE_TTL_MS = 60000;
const DNS_CACHE_MAX_HOSTS = 256;
const SENSITIVE_HDRS = { usertoken: 1, otp: 1, recentplay: 1, watchlist: 1, cookie: 1, authorization: 1 };
const BLOCKED_RESP_HDRS = { 'transfer-encoding': 1, 'connection': 1, 'x-frame-options': 1, 'content-security-policy': 1 };
const COMPRESSIBLE_EXT = { '.html': 1, '.js': 1, '.css': 1, '.svg': 1, '.xml': 1, '.json': 1 };
const LONG_CACHE_EXT = { '.png': 1, '.jpg': 1, '.jpeg': 1, '.gif': 1, '.svg': 1, '.ico': 1, '.webp': 1, '.woff2': 1, '.woff': 1, '.ttf': 1 };
const API_HEADER_MAP = {
  ott: 'Ott',
  usertoken: 'Usertoken',
  otp: 'Otp',
  page: 'Page',
  lastep: 'Lastep',
  videoid: 'Videoid',
  deleteid: 'Deleteid',
  recentplay: 'Recentplay',
  watchlist: 'Watchlist'
};
const API_HEADER_KEYS = Object.keys(API_HEADER_MAP);
const EMPTY_QUERY = Object.freeze(Object.create(null));
const ALLOWED_CORS_HDRS = 'content-type, range, cache-control, pragma, expires, x-requested-with, x-target-url, ott, usertoken, otp, page, lastep, videoid, deleteid, recentplay, watchlist';

// Hoisted hot-path regular expressions
var RE_LONG_MAPPED = /^(?:0{1,4}:){5}ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/;
var RE_LONG_DOTTED = /^(?:0{1,4}:){5}ffff:(\d+\.\d+\.\d+\.\d+)$/;
var RE_HEX_PAIR = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/;
var RE_IPV6_BLOCKED = /^fe[89ab]|^f[cd]|^ff/i;
var RE_LOCAL_HOST = /\.(?:local|internal)$/i;
var RE_PRIVATE_IPV4_HOST = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[0-1])\.)/;
var RE_BRACKETS = /^\[|\]$/g;
var RE_HDR_CRLF = /[\r\n\0]+/g;
var RE_HDR_CRLF_TEST = /[\r\n\0]/;
var RE_HDR_KEY_BAD = /[\r\n\0:]+/g;
var RE_HDR_KEY_BAD_TEST = /[\r\n\0:]/;
var RE_NETMIRROR_API = /\/(?:newtv\/|checknewtv\.php)/i;
var RE_REDACT_BEARER = /\b(Bearer\s+)[^\s"',}]+/gi;
var RE_REDACT_KV = /(["']?(?:usertoken|otp|recentplay|watchlist|cookie|authorization|t_hash(?:_t)?|phpsessid)["']?\s*[:=]\s*["']?)[^"',;\s&}\]]+/gi;
var RE_REDACT_IN = /([?&]in=)[^&\s"']+/gi;
var RE_SAFE_HOST = /^[a-z0-9.\-:\[\]]+$/i;
var RE_URI_ATTR = /URI=(["'])([^"']+)\1/g;
var RE_DATA_OR_BLOB = /^(?:data:|blob:)/i;
var RE_SAFE_REL_FAST = /^[A-Za-z0-9\-._~%!$&()*+,;=@\/?]+$/;
var RE_SAFE_ABS_FAST = /^https?:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z][a-z0-9-]*\/[A-Za-z0-9\-._~%!$&()*+,;=@\/?]*$/;
var RE_HASHED_ASSET = /[.-][0-9a-f]{8,}\./i;
var RE_GZIP_TOKEN = /\bgzip\b/i;
var RE_Q_PARAM = /;\s*q\s*=\s*([0-9.]+)/;
var RE_LEAD_SLASHES = /^\/+/g;

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 8787;

// Resilient WEB_DIR resolution: TizenBrew runs serviceFile via vm.runInContext without __dirname
var HAS_DIRNAME = (typeof __dirname !== 'undefined' && !!__dirname);
var WEB_DIR = '';
if (HAS_DIRNAME) {
  WEB_DIR = path.resolve(__dirname, 'web');
  if (!fs.existsSync(WEB_DIR)) {
    WEB_DIR = path.resolve(__dirname, '..', 'web');
  }
  if (!fs.existsSync(WEB_DIR)) {
    WEB_DIR = '';
  }
}

const UA_DEFAULT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:136.0) Gecko/20100101 Firefox/136.0 /OS.GatuNewTV v1.0';
const UA_OTP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:136.0) Gecko/20100101 Firefox/136.0 /OS.Gatu v1.0';
const XRW = 'NetmirrorNewTV v1.0';
const DEFAULT_REFERER = 'https://net52.cc';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.m3u8': 'application/vnd.apple.mpegurl; charset=utf-8',
  '.ts': 'video/mp2t',
  '.mp4': 'video/mp4',
  '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

const httpsAgent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 15000,
  maxSockets: 64,
  maxFreeSockets: 24,
  scheduling: 'lifo',
  timeout: 15000,
  rejectUnauthorized: !INSECURE_TLS
});
const httpAgent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 15000,
  maxSockets: 64,
  maxFreeSockets: 24,
  scheduling: 'lifo',
  timeout: 15000
});

var clientDebugLog = 'No client debug logs captured yet.';
var clientDebugTime = new Date().toISOString();

// Bounded doubly-linked LRU helpers (ES5 compatible, O(1) get/put/evict)
function createLruList() {
  return { map: Object.create(null), head: null, tail: null, count: 0 };
}

function lruMoveToHead(lru, node) {
  if (!node || !node.inList || lru.head === node) return;
  if (node.prev) node.prev.next = node.next;
  if (node.next) node.next.prev = node.prev;
  if (lru.tail === node) lru.tail = node.prev;
  node.prev = null;
  node.next = lru.head;
  if (lru.head) lru.head.prev = node;
  lru.head = node;
  if (!lru.tail) lru.tail = node;
}

function lruAddHead(lru, node) {
  node.prev = null;
  node.next = lru.head;
  if (lru.head) lru.head.prev = node;
  lru.head = node;
  if (!lru.tail) lru.tail = node;
  node.inList = true;
  lru.map[node.key] = node;
  lru.count++;
}

function lruRemove(lru, node) {
  if (!node || !node.inList) return;
  if (node.prev) node.prev.next = node.next;
  if (node.next) node.next.prev = node.prev;
  if (lru.head === node) lru.head = node.next;
  if (lru.tail === node) lru.tail = node.prev;
  node.prev = null;
  node.next = null;
  node.inList = false;
  delete lru.map[node.key];
  lru.count--;
}

var staticCache = createLruList();
var staticCacheBytes = 0;
var dnsCache = createLruList();

function evictStaticCache() {
  while (staticCacheBytes > STATIC_CACHE_MAX_BYTES && staticCache.tail) {
    var victim = staticCache.tail;
    staticCacheBytes -= victim.bytes;
    if (staticCacheBytes < 0) staticCacheBytes = 0;
    lruRemove(staticCache, victim);
  }
}

function putStaticCache(entry) {
  var existing = staticCache.map[entry.key];
  if (existing) {
    staticCacheBytes -= existing.bytes;
    if (staticCacheBytes < 0) staticCacheBytes = 0;
    lruRemove(staticCache, existing);
  }
  lruAddHead(staticCache, entry);
  staticCacheBytes += entry.bytes;
  evictStaticCache();
}

function parseMappedIpv4(low) {
  if (low.indexOf('::ffff:') !== 0) {
    var longMapped = RE_LONG_MAPPED.exec(low);
    if (longMapped) {
      var hiL = parseInt(longMapped[1], 16), loL = parseInt(longMapped[2], 16);
      return ((hiL >> 8) & 255) + '.' + (hiL & 255) + '.' + ((loL >> 8) & 255) + '.' + (loL & 255);
    }
    var longDotted = RE_LONG_DOTTED.exec(low);
    return longDotted ? longDotted[1] : null;
  }
  var rest = low.slice(7);
  if (net.isIPv4(rest)) return rest;
  var hexPair = RE_HEX_PAIR.exec(rest);
  if (hexPair) {
    var hi = parseInt(hexPair[1], 16);
    var lo = parseInt(hexPair[2], 16);
    return ((hi >> 8) & 255) + '.' + (hi & 255) + '.' + ((lo >> 8) & 255) + '.' + (lo & 255);
  }
  return null;
}

function isBlockedIp(ip) {
  if (!ip) return true;
  var low = String(ip).trim().toLowerCase();
  var mappedV4 = parseMappedIpv4(low);
  if (mappedV4) low = mappedV4;
  if (net.isIPv4(low)) {
    var d1 = low.indexOf('.');
    var d2 = low.indexOf('.', d1 + 1);
    var p0 = parseInt(low.slice(0, d1), 10);
    if (p0 === 0 || p0 === 10 || p0 === 127 || p0 >= 224) return true;
    var p1 = parseInt(low.slice(d1 + 1, d2), 10);
    if (p0 === 169 && p1 === 254) return true;
    if (p0 === 172 && p1 >= 16 && p1 <= 31) return true;
    if (p0 === 192 && p1 === 168) return true;
    if (p0 === 100 && p1 >= 64 && p1 <= 127) return true;
    return false;
  }
  if (net.isIPv6(low)) {
    return low === '::' || low === '::1' || RE_IPV6_BLOCKED.test(low);
  }
  return true;
}

function blockedErr(msg, code) {
  var e = new Error(msg);
  e.statusCode = code || 403;
  return e;
}

function isLocalReferer(rawRef, hostHeader) {
  if (!rawRef) return true;
  var low = String(rawRef).trim().toLowerCase();
  if (!low || low.indexOf('file:') === 0 || low.indexOf('app:') === 0) return true;
  try {
    var u = new URL(rawRef);
    var h = u.hostname.replace(RE_BRACKETS, '').toLowerCase();
    if (!h || h === 'localhost' || RE_LOCAL_HOST.test(h)) return true;
    if (hostHeader && u.host.toLowerCase() === String(hostHeader).toLowerCase()) return true;
    if (net.isIP(h) && isBlockedIp(h)) return true;
  } catch (e) {
    return true;
  }
  return false;
}

function cloneAddrs(addrs) {
  var out = new Array(addrs.length);
  for (var i = 0; i < addrs.length; i++) {
    out[i] = { address: String(addrs[i].address), family: addrs[i].family };
  }
  return out;
}

function validateSafeUrl(targetUrl, cb) {
  var u;
  try {
    u = new URL(String(targetUrl));
  } catch (e) {
    return cb(blockedErr('Invalid URL', 400));
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    return cb(blockedErr('Blocked scheme: ' + u.protocol, 403));
  }
  var host = u.hostname.replace(RE_BRACKETS, '').toLowerCase();
  if (!host || host === 'localhost' || RE_LOCAL_HOST.test(host)) {
    return cb(blockedErr('Blocked internal host', 403));
  }
  if (net.isIP(host)) {
    return isBlockedIp(host) ? cb(blockedErr('Blocked private IP', 403)) : cb(null, u, null, null);
  }
  var now = Date.now();
  var cached = dnsCache.map[host];
  if (cached) {
    if ((now - cached.ts) < DNS_CACHE_TTL_MS && cached.addrs.length > 0) {
      // Re-run SSRF IP policy check on every cached address on every hit
      for (var c = 0; c < cached.addrs.length; c++) {
        if (isBlockedIp(cached.addrs[c].address)) {
          lruRemove(dnsCache, cached);
          return cb(blockedErr('Blocked resolved private IP', 403));
        }
      }
      lruMoveToHead(dnsCache, cached);
      var pinnedAddrs = cloneAddrs(cached.addrs);
      return cb(null, u, pinnedAddrs[0], pinnedAddrs);
    }
    lruRemove(dnsCache, cached);
  }
  dns.lookup(host, { all: true }, function (err, addrs) {
    if (err || !addrs || !addrs.length) return cb(err || new Error('DNS lookup failed'));
    for (var i = 0; i < addrs.length; i++) {
      if (isBlockedIp(addrs[i].address)) {
        return cb(blockedErr('Blocked resolved private IP', 403));
      }
    }
    // Positive-only bounded LRU cache (max 256 hosts, 60s TTL)
    var savedAddrs = cloneAddrs(addrs);
    var prev = dnsCache.map[host];
    if (prev) lruRemove(dnsCache, prev);
    while (dnsCache.count >= DNS_CACHE_MAX_HOSTS && dnsCache.tail) {
      lruRemove(dnsCache, dnsCache.tail);
    }
    lruAddHead(dnsCache, { key: host, addrs: savedAddrs, ts: Date.now(), prev: null, next: null, inList: false });
    var outAddrs = cloneAddrs(savedAddrs);
    cb(null, u, outAddrs[0], outAddrs);
  });
}

function sanitizeHeaderValue(val) {
  if (typeof val === 'string') {
    var len = val.length;
    if (len === 0) return '';
    var cFirst = val.charCodeAt(0);
    var cLast = val.charCodeAt(len - 1);
    if (cFirst > 32 && cFirst < 127 && cLast > 32 && cLast < 127 && !RE_HDR_CRLF_TEST.test(val)) {
      return val;
    }
  }
  return String(val == null ? '' : val).replace(RE_HDR_CRLF, ' ').trim();
}

function sanitizeHeadersObj(hdrs) {
  var out = {};
  if (!hdrs) return out;
  for (var k in hdrs) {
    if (!Object.prototype.hasOwnProperty.call(hdrs, k)) continue;
    var kcFirst = k.charCodeAt(0);
    var kcLast = k.charCodeAt(k.length - 1);
    var cleanK = (kcFirst <= 32 || kcFirst >= 127 || kcLast <= 32 || kcLast >= 127 || RE_HDR_KEY_BAD_TEST.test(k))
      ? String(k).replace(RE_HDR_KEY_BAD, '').trim()
      : k;
    if (!cleanK) continue;
    out[cleanK] = sanitizeHeaderValue(hdrs[k]);
  }
  return out;
}

function redactSensitiveText(s) {
  return String(s || '')
    .replace(RE_REDACT_BEARER, '$1[REDACTED]')
    .replace(RE_REDACT_KV, '$1[REDACTED]')
    .replace(RE_REDACT_IN, '$1[REDACTED]');
}

function isAllowedOrigin(origin, req) {
  if (!origin || origin === 'null' || origin.indexOf('file://') === 0 || origin.indexOf('app://') === 0) return true;
  try {
    var u = new URL(origin);
    var h = u.hostname.toLowerCase();
    if (h === '127.0.0.1' || h === '127.0.0.2' || h === 'localhost' || h === '::1') return true;
    if (RE_PRIVATE_IPV4_HOST.test(h)) return true;
    if (req && req.headers && req.headers.host && u.host === req.headers.host) return true;
  } catch (e) {}
  return false;
}

function appendVary(res, token) {
  var cur = res.getHeader('Vary');
  if (!cur) {
    res.setHeader('Vary', token);
    return;
  }
  var curStr = Array.isArray(cur) ? cur.join(', ') : String(cur);
  if (curStr.toLowerCase().indexOf(token.toLowerCase()) === -1) {
    res.setHeader('Vary', curStr + ', ' + token);
  }
}

function acceptsGzip(ae) {
  if (!ae) return false;
  var low = String(ae).toLowerCase();
  if (!RE_GZIP_TOKEN.test(low)) return false;
  if (low.indexOf('q=') === -1) return true;
  var parts = low.split(',');
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].trim();
    if (p.indexOf('gzip') === 0) {
      var qm = RE_Q_PARAM.exec(p);
      if (qm && parseFloat(qm[1]) === 0) return false;
      return true;
    }
  }
  return false;
}

function etagMatches(ifNoneMatch, etag) {
  if (!ifNoneMatch || !etag) return false;
  var raw = String(ifNoneMatch).trim();
  if (raw === '*') return true;
  var normTarget = etag.indexOf('W/') === 0 ? etag.slice(2) : etag;
  var parts = raw.split(',');
  for (var i = 0; i < parts.length; i++) {
    var t = parts[i].trim();
    if (t === '*') return true;
    if (t.indexOf('W/') === 0) t = t.slice(2);
    if (t === normTarget) return true;
  }
  return false;
}

function getCacheControl(fp, ext) {
  var base = path.basename(fp).toLowerCase();
  if (base === 'hls.min.js' || RE_HASHED_ASSET.test(base)) {
    return 'public, max-age=31536000, immutable';
  }
  if (LONG_CACHE_EXT[ext]) {
    return 'public, max-age=604800';
  }
  return 'no-cache';
}

function getStatMtimeMs(st) {
  return typeof st.mtimeMs === 'number' ? st.mtimeMs : (st.mtime ? st.mtime.getTime() : 0);
}

function makeEtag(size, mtimeMs) {
  return 'W/"' + size.toString(16) + '-' + Math.floor(mtimeMs).toString(16) + '"';
}

function addCors(res, req) {
  if (!res || res.headersSent) return true;
  var origin = req && req.headers && req.headers.origin;
  if (origin && !isAllowedOrigin(origin, req)) return false;
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Origin', (!origin || origin === 'null' || origin.indexOf('file://') === 0) ? '*' : origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, HEAD');
  res.setHeader('Access-Control-Allow-Headers', ALLOWED_CORS_HDRS);
  res.setHeader('Access-Control-Expose-Headers', 'Content-Type, Content-Length, Content-Range, Accept-Ranges');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  return true;
}

function rejectForbiddenOrigin(res) {
  if (res.headersSent) return;
  res.writeHead(403, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Origin not allowed' }));
}

function handleOptions(req, res) {
  if (!addCors(res, req)) return rejectForbiddenOrigin(res);
  res.writeHead(204);
  res.end();
}

function serveStatic(req, res, pathname) {
  if (!addCors(res, req)) return rejectForbiddenOrigin(res);
  if (!WEB_DIR) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('NetMirror TV Proxy Service Active (static files served by TizenBrew)');
    return;
  }

  var decoded;
  try {
    decoded = decodeURIComponent(pathname || '/');
  } catch (e0) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request Path');
    return;
  }
  if (decoded.indexOf('\0') !== -1) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request Path');
    return;
  }

  var clean = decoded.replace(RE_LEAD_SLASHES, '') || 'index.html';
  var rootPrefix = WEB_DIR.endsWith(path.sep) ? WEB_DIR : (WEB_DIR + path.sep);
  var filePath = path.resolve(WEB_DIR, clean);

  // Security check: strict containment inside WEB_DIR
  if (filePath !== WEB_DIR && filePath.indexOf(rootPrefix) !== 0) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  function sendCachedEntry(entry) {
    if (res.headersSent || res.writableEnded) return;
    res.setHeader('Content-Type', entry.mime);
    res.setHeader('Cache-Control', entry.cacheControl);
    res.setHeader('ETag', entry.etag);
    appendVary(res, 'Accept-Encoding');

    if (etagMatches(req.headers['if-none-match'], entry.etag)) {
      res.writeHead(304);
      res.end();
      return;
    }

    var wantGzip = entry.isCompressible && entry.buf.length >= STATIC_GZIP_MIN_BYTES && acceptsGzip(req.headers['accept-encoding']);
    function writeEntryResponse() {
      if (res.headersSent || res.writableEnded || res.destroyed) return;
      var bodyBuf = (wantGzip && entry.gzBuf) ? entry.gzBuf : entry.buf;
      if (wantGzip && entry.gzBuf) {
        res.setHeader('Content-Encoding', 'gzip');
      }
      res.setHeader('Content-Length', bodyBuf.length);
      res.writeHead(200);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(bodyBuf);
    }

    if (wantGzip && !entry.gzDone) {
      if (entry.gzWaiters) {
        entry.gzWaiters.push(writeEntryResponse);
        return;
      }
      entry.gzWaiters = [writeEntryResponse];
      zlib.gzip(entry.buf, { level: 6 }, function (zErr, zBuf) {
        if (!zErr && zBuf && zBuf.length < entry.buf.length) {
          entry.gzBuf = zBuf;
          if (entry.inList) {
            entry.bytes += zBuf.length;
            staticCacheBytes += zBuf.length;
            evictStaticCache();
          }
        } else {
          entry.gzBuf = null;
        }
        entry.gzDone = true;
        var waiters = entry.gzWaiters;
        entry.gzWaiters = null;
        for (var i = 0; i < waiters.length; i++) {
          waiters[i]();
        }
      });
      return;
    }
    writeEntryResponse();
  }

  function serveFile(fp, st) {
    if (!st.isFile()) {
      res.writeHead(404);
      res.end('File Not Found');
      return;
    }
    var mtimeMs = getStatMtimeMs(st);
    var cached = staticCache.map[fp];
    if (cached && cached.size === st.size && cached.mtimeMs === mtimeMs) {
      lruMoveToHead(staticCache, cached);
      sendCachedEntry(cached);
      return;
    }

    var ext = path.extname(fp).toLowerCase();
    var mime = MIME[ext] || 'application/octet-stream';
    var cacheControl = getCacheControl(fp, ext);
    var etag = makeEtag(st.size, mtimeMs);

    if (st.size <= STATIC_CACHE_MAX_FILE_BYTES) {
      // Fast 304 before reading file from disk if ETag matches
      if (etagMatches(req.headers['if-none-match'], etag)) {
        res.setHeader('Content-Type', mime);
        res.setHeader('Cache-Control', cacheControl);
        res.setHeader('ETag', etag);
        appendVary(res, 'Accept-Encoding');
        res.writeHead(304);
        res.end();
        return;
      }
      fs.readFile(fp, function (rErr, data) {
        if (res.headersSent || res.writableEnded) return;
        if (rErr) {
          res.writeHead(rErr.code === 'ENOENT' ? 404 : 500);
          res.end(rErr.code === 'ENOENT' ? 'File Not Found' : 'Internal Server Error');
          return;
        }
        var entry = {
          key: fp,
          buf: data,
          gzBuf: null,
          gzDone: !(COMPRESSIBLE_EXT[ext] && data.length >= STATIC_GZIP_MIN_BYTES),
          gzWaiters: null,
          mtimeMs: mtimeMs,
          size: st.size,
          etag: etag,
          mime: mime,
          cacheControl: cacheControl,
          isCompressible: !!COMPRESSIBLE_EXT[ext],
          bytes: data.length,
          prev: null,
          next: null,
          inList: false
        };
        putStaticCache(entry);
        sendCachedEntry(entry);
      });
      return;
    }

    // Large files (>1MB) stream from disk with ETag/Cache-Control/304 support
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', cacheControl);
    res.setHeader('ETag', etag);
    appendVary(res, 'Accept-Encoding');
    if (etagMatches(req.headers['if-none-match'], etag)) {
      res.writeHead(304);
      res.end();
      return;
    }
    res.setHeader('Content-Length', st.size);
    if (req.method === 'HEAD') {
      res.writeHead(200);
      res.end();
      return;
    }
    res.writeHead(200);
    var rs = fs.createReadStream(fp);
    rs.on('error', function () {
      if (!res.headersSent) res.writeHead(500);
      try { res.destroy(); } catch (e1) {}
    });
    res.on('close', function () {
      try { rs.destroy(); } catch (e2) {}
    });
    rs.pipe(res);
  }

  fs.stat(filePath, function (err, stat) {
    if (err) {
      res.writeHead(404);
      res.end('File Not Found');
      return;
    }
    if (stat.isDirectory()) {
      var idxPath = path.join(filePath, 'index.html');
      fs.stat(idxPath, function (err2, stat2) {
        if (err2 || !stat2.isFile()) {
          res.writeHead(404);
          res.end('File Not Found');
          return;
        }
        serveFile(idxPath, stat2);
      });
      return;
    }
    serveFile(filePath, stat);
  });
}

function httpFetch(targetUrl, headers, maxRedirects, callback, reqMethod, abortSource, retryAttempt, idleTimeoutMs, headersSanitized) {
  if (maxRedirects === undefined) maxRedirects = 5;
  retryAttempt = retryAttempt || 0;
  var streamIdleMs = (typeof idleTimeoutMs === 'number' && idleTimeoutMs > 0) ? idleTimeoutMs : 15000;
  var called = false;
  var activeReq = null;
  var onClientClose = null;
  function cleanupClientWatch() {
    if (abortSource && onClientClose && typeof abortSource.removeListener === 'function') {
      try { abortSource.removeListener('close', onClientClose); } catch (e0) {}
    }
    onClientClose = null;
  }
  function done(err, upstream, finalUrl) {
    if (called) return;
    called = true;
    cleanupClientWatch();
    callback(err, upstream, finalUrl || targetUrl);
  }
  if (abortSource && typeof abortSource.on === 'function') {
    if (abortSource.destroyed || abortSource.writableEnded) {
      return done(new Error('Client disconnected'), null, targetUrl);
    }
    onClientClose = function () {
      if (abortSource.writableEnded || abortSource.writableFinished) return;
      if (activeReq) try { activeReq.destroy(new Error('Client aborted request')); } catch (e1) {}
      done(new Error('Client disconnected'), null, targetUrl);
    };
    abortSource.on('close', onClientClose);
  }

  validateSafeUrl(targetUrl, function (vErr, u, resolved, addrs) {
    if (called) return;
    if (vErr) return done(vErr, null, targetUrl);
    var lib = u.protocol === 'https:' ? https : http;
    var cleanHeaders = headersSanitized ? headers : sanitizeHeadersObj(headers);

    var opts = {
      protocol: u.protocol,
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + (u.search || ''),
      method: reqMethod === 'HEAD' ? 'HEAD' : 'GET',
      headers: cleanHeaders,
      lookup: resolved ? function (_, lopts, lcb) {
        if (typeof lopts === 'function') { lcb = lopts; lopts = {}; }
        if (lopts && lopts.all) return lcb(null, addrs);
        return lcb(null, resolved.address, resolved.family);
      } : undefined,
      agent: retryAttempt > 0 ? false : (u.protocol === 'https:' ? httpsAgent : httpAgent)
    };

    var req;
    try {
      req = lib.request(opts, function (upstream) {
        req.setTimeout(0);
        var sc = upstream.statusCode;
        if ((sc === 301 || sc === 302 || sc === 303 || sc === 307 || sc === 308) && upstream.headers.location) {
          try { upstream.resume(); } catch (e0) {}
          if (maxRedirects <= 0) {
            done(new Error('Too many redirects'), null, u.href);
            return;
          }
          var nextU;
          try {
            nextU = new URL(upstream.headers.location, u.href);
          } catch (e2) {
            return done(e2, null, u.href);
          }
          var redirectUrl = nextU.href;
          var nextHeaders = cleanHeaders;
          if (nextU.origin !== u.origin || (u.protocol === 'https:' && nextU.protocol === 'http:')) {
            nextHeaders = {};
            for (var hk in cleanHeaders) {
              if (!Object.prototype.hasOwnProperty.call(cleanHeaders, hk)) continue;
              if (!SENSITIVE_HDRS[hk.toLowerCase()]) nextHeaders[hk] = cleanHeaders[hk];
            }
          }
          cleanupClientWatch();
          called = true;
          httpFetch(redirectUrl, nextHeaders, maxRedirects - 1, callback, reqMethod, abortSource, retryAttempt, streamIdleMs, true);
          return;
        }
        // Attach idle body read timeout once response headers arrive
        var clearIdle = function () {
          try { upstream.setTimeout(0); } catch (e0) {}
        };
        try {
          upstream.setTimeout(streamIdleMs, function () {
            try { upstream.destroy(new Error('Upstream stream idle timeout')); } catch (e1) {}
          });
          upstream.on('end', clearIdle);
          upstream.on('close', clearIdle);
          upstream.on('error', clearIdle);
        } catch (e2) {}
        done(null, upstream, u.href);
      });
      activeReq = req;
    } catch (syncErr) {
      return done(syncErr, null, u.href);
    }

    req.on('error', function (err) {
      if (!called && retryAttempt < 1 && req.reusedSocket && (req.method === 'GET' || req.method === 'HEAD')) {
        var code = err && err.code;
        if (code === 'ECONNRESET' || code === 'EPIPE' || code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
          cleanupClientWatch();
          called = true;
          httpFetch(targetUrl, cleanHeaders, maxRedirects, callback, reqMethod, abortSource, retryAttempt + 1, streamIdleMs, true);
          return;
        }
      }
      done(err, null, u.href);
    });
    req.setTimeout(12000, function () { req.destroy(new Error('Upstream timeout')); });
    req.end();
  });
}

function handleApiProxy(req, res, query) {
  if (!addCors(res, req)) return rejectForbiddenOrigin(res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }
  var targetUrl = query.url || req.headers['x-target-url'];
  if (!targetUrl) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Missing target url parameter' }));
    return;
  }

  var isOtp = String(targetUrl).indexOf('/newtv/otp.php') !== -1 || query.ua === 'otp';
  var isNetMirrorApi = RE_NETMIRROR_API.test(String(targetUrl));
  var ua = sanitizeHeaderValue((query.ua && query.ua !== 'otp') ? query.ua : (isOtp ? UA_OTP : UA_DEFAULT));

  var fwdHeaders = {
    'User-Agent': ua,
    'Accept': '*/*',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
  };

  if (isNetMirrorApi && !isOtp) {
    fwdHeaders['X-Requested-With'] = XRW;
  } else if (req.headers['x-requested-with'] && !isOtp) {
    fwdHeaders['X-Requested-With'] = sanitizeHeaderValue(req.headers['x-requested-with']);
  }

  // Forward specific custom NetMirror headers (and query param overrides)
  for (var hi = 0; hi < API_HEADER_KEYS.length; hi++) {
    var hk = API_HEADER_KEYS[hi];
    var headerName = API_HEADER_MAP[hk];
    if (req.headers[hk] !== undefined && req.headers[hk] !== '') {
      fwdHeaders[headerName] = sanitizeHeaderValue(req.headers[hk]);
    }
    if (query[hk] !== undefined && query[hk] !== '') {
      fwdHeaders[headerName] = sanitizeHeaderValue(query[hk]);
    }
  }

  // Normalize Ott value when explicitly supplied OR targeting NetMirror API endpoints
  if (fwdHeaders['Ott'] !== undefined || isNetMirrorApi) {
    var ottVal = String(fwdHeaders['Ott'] || '').trim().toLowerCase();
    if (ottVal === 'netflix') ottVal = 'nf';
    else if (ottVal === 'prime' || ottVal === 'amazon') ottVal = 'pv';
    else if (ottVal === 'hotstar' || ottVal === 'disney') ottVal = 'hs';
    else if (!ottVal || ottVal === 'undefined' || ottVal === 'null') ottVal = 'nf';
    fwdHeaders['Ott'] = ottVal;
  }

  httpFetch(targetUrl, fwdHeaders, 5, function (err, upstream) {
    if (res.headersSent || res.writableEnded) return;
    if (err) {
      try {
        res.writeHead(err.statusCode || 502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Proxy request failed: ' + err.message }));
      } catch (e) {}
      return;
    }

    try {
      res.setHeader('Content-Type', upstream.headers['content-type'] || 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      if (upstream.headers['content-encoding']) {
        res.setHeader('Content-Encoding', upstream.headers['content-encoding']);
      }
      var statusCode = (upstream.statusCode >= 100 && upstream.statusCode <= 599) ? upstream.statusCode : 502;
      res.writeHead(statusCode);
      if (req.method === 'HEAD') {
        try { upstream.destroy(); } catch (e0) {}
        res.end();
        return;
      }
      var apiEnded = false;
      var onApiAbort = function () {
        if (!res.writableEnded) {
          try { res.destroy(); } catch (e3) {}
        }
      };
      upstream.pipe(res);
      upstream.on('end', function () { apiEnded = true; });
      upstream.on('aborted', onApiAbort);
      upstream.on('close', function () {
        if (!apiEnded && !upstream.complete) onApiAbort();
      });
      upstream.on('error', onApiAbort);
      res.on('close', function () {
        if (!res.writableFinished && !res.writableEnded) try { upstream.destroy(); } catch (e4) {}
      });
    } catch (e2) {}
  }, req.method, res, 0, 15000, true);
}

function makeProxyMediaUrl(target, referer, ua, proxyOrigin) {
  if (!target || target.indexOf('/proxy/media?') !== -1) return target;
  return proxyOrigin + '/proxy/media?url=' + encodeURIComponent(target) +
    '&referer=' + encodeURIComponent(referer) +
    '&ua=' + encodeURIComponent(ua);
}

function resolveM3u8Uri(playlistUrl, rel) {
  try {
    return new URL(rel, playlistUrl).href;
  } catch (e) {
    return url.resolve(playlistUrl, rel);
  }
}

function createM3u8BaseResolver(playlistUrl) {
  var baseUrlObj = null;
  var baseOrigin = '';
  var baseDir = '/';
  var basePath = '/';
  var baseOriginDir = '';
  var canFast = false;
  try {
    baseUrlObj = new URL(playlistUrl);
    if ((baseUrlObj.protocol === 'http:' || baseUrlObj.protocol === 'https:') && baseUrlObj.origin !== 'null') {
      baseOrigin = baseUrlObj.origin;
      basePath = baseUrlObj.pathname || '/';
      var lastSlash = basePath.lastIndexOf('/');
      baseDir = lastSlash >= 0 ? basePath.slice(0, lastSlash + 1) : '/';
      baseOriginDir = baseOrigin + baseDir;
      canFast = true;
    }
  } catch (e) {
    baseUrlObj = null;
  }

  return function resolveFast(rel) {
    if (!rel) return playlistUrl;
    var c0 = rel.charCodeAt(0);
    if (canFast) {
      // Fast absolute HTTP(S) path without port/fragment/dot-segments/unsafe chars
      if ((c0 === 104 || c0 === 72) && RE_SAFE_ABS_FAST.test(rel) && rel.indexOf('/.') === -1) {
        return rel;
      }
      if (RE_SAFE_REL_FAST.test(rel) && rel.indexOf('/.') === -1) {
        if (c0 === 47) { // '/'
          if (rel.charCodeAt(1) !== 47) return baseOrigin + rel;
        } else if (c0 === 63) { // '?'
          return baseOrigin + basePath + rel;
        } else if (c0 !== 46) { // not starting with '.'
          var colonIdx = rel.indexOf(':');
          if (colonIdx === -1) return baseOriginDir + rel;
          var qIdx = rel.indexOf('?');
          if (qIdx !== -1 && colonIdx > qIdx) return baseOriginDir + rel;
        }
      }
    }
    try {
      return (baseUrlObj ? new URL(rel, baseUrlObj) : new URL(rel, playlistUrl)).href;
    } catch (e) {
      return url.resolve(playlistUrl, rel);
    }
  };
}

function startsWithExtm3u(bodyStr) {
  var len = bodyStr.length;
  var i = 0;
  if (i < len && bodyStr.charCodeAt(i) === 0xFEFF) i++;
  while (i < len) {
    var c = bodyStr.charCodeAt(i);
    if (c === 32 || c === 9 || c === 10 || c === 13 || c === 11 || c === 12 || c === 0xA0) {
      i++;
    } else {
      break;
    }
  }
  return bodyStr.indexOf('#EXTM3U', i) === i;
}

/**
 * Rewrite master and child HLS playlists so that all keys, audio tracks, subtitle tracks,
 * LL-HLS parts, init maps, and media segments route through /proxy/media with referer preserved.
 */
function rewriteM3u8(body, playlistUrl, referer, ua, hostHeader) {
  var safeHost = RE_SAFE_HOST.test(hostHeader || '') ? hostHeader : '127.0.0.1:8787';
  var proxyPrefix = 'http://' + safeHost + '/proxy/media?url=';
  var querySuffix = '&referer=' + encodeURIComponent(referer) + '&ua=' + encodeURIComponent(ua);
  var resolveFast = createM3u8BaseResolver(playlistUrl);

  function wrapUri(absUri) {
    if (!absUri || absUri.indexOf('/proxy/media?') !== -1) return absUri;
    return proxyPrefix + encodeURIComponent(absUri) + querySuffix;
  }

  function proxyUriAttrs(line) {
    return line.replace(RE_URI_ATTR, function (match, quote, uri) {
      var absUri = resolveFast(uri);
      if (RE_DATA_OR_BLOB.test(absUri)) return match;
      return 'URI=' + quote + wrapUri(absUri) + quote;
    });
  }

  var len = body.length;
  var pos = 0;
  var out = [];

  while (pos <= len) {
    var nl = body.indexOf('\n', pos);
    var lineEnd = nl === -1 ? len : nl;
    var contentEnd = (lineEnd > pos && body.charCodeAt(lineEnd - 1) === 13) ? lineEnd - 1 : lineEnd;

    var start = pos;
    var end = contentEnd;
    while (start < end) {
      var cs = body.charCodeAt(start);
      if (cs <= 32 || cs === 0xFEFF || cs === 0xA0) start++;
      else break;
    }
    while (end > start) {
      var ce = body.charCodeAt(end - 1);
      if (ce <= 32 || ce === 0xFEFF || ce === 0xA0) end--;
      else break;
    }

    if (start === end) {
      out.push(body.slice(pos, contentEnd));
    } else if (body.charCodeAt(start) === 35) { // '#'
      var tagLine = body.slice(pos, contentEnd);
      out.push(tagLine.indexOf('URI=') !== -1 ? proxyUriAttrs(tagLine) : tagLine);
    } else {
      var segUri = body.slice(start, end);
      out.push(wrapUri(resolveFast(segUri)));
    }

    if (nl === -1) break;
    pos = nl + 1;
  }

  return out.join('\n');
}

function handleMediaProxy(req, res, query) {
  if (!addCors(res, req)) return rejectForbiddenOrigin(res);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }
  var targetUrl = query.url || req.headers['x-target-url'];
  if (!targetUrl) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Missing target url parameter' }));
    return;
  }

  var hostHeader = sanitizeHeaderValue(req.headers['host'] || '127.0.0.1:8787');
  var rawReqRef = sanitizeHeaderValue(req.headers['referer']);
  var safeReqRef = (rawReqRef && !isLocalReferer(rawReqRef, hostHeader)) ? rawReqRef : '';
  var referer = sanitizeHeaderValue(query.referer || safeReqRef || DEFAULT_REFERER);
  var ua = sanitizeHeaderValue(query.ua || UA_DEFAULT);

  var fwdHeaders = {
    'User-Agent': ua,
    'Referer': referer,
    'Accept': '*/*'
  };
  if (req.headers['range']) {
    fwdHeaders['Range'] = sanitizeHeaderValue(req.headers['range']);
  }

  httpFetch(targetUrl, fwdHeaders, 5, function (err, upstream, finalUrl) {
    if (res.headersSent || res.writableEnded) return;
    if (err) {
      try {
        res.writeHead(err.statusCode || 502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Media proxy failed: ' + err.message }));
      } catch (e) {}
      return;
    }

    var effectiveUrl = finalUrl || targetUrl;
    var statusCode = (upstream.statusCode >= 100 && upstream.statusCode <= 599) ? upstream.statusCode : 502;
    var uHdrs = upstream.headers;
    var contentType = (uHdrs['content-type'] || '').toLowerCase();
    var isM3u8 = contentType.indexOf('mpegurl') !== -1 ||
                 String(effectiveUrl).toLowerCase().indexOf('.m3u8') !== -1;

    if (isM3u8 && req.method !== 'HEAD' && statusCode >= 200 && statusCode < 300) {
      var chunks = [];
      var totalBytes = 0;
      var aborted = false;
      var m3u8Ended = false;
      function onM3u8Abort() {
        if (aborted || m3u8Ended) return;
        aborted = true;
        chunks = [];
        try { upstream.destroy(); } catch (eAb) {}
        if (!res.headersSent && !res.writableEnded) {
          try {
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Upstream playlist aborted prematurely' }));
          } catch (e5) {}
        } else {
          try { res.destroy(); } catch (e6) {}
        }
      }
      res.on('close', function () {
        if (!res.writableFinished && !res.writableEnded) try { upstream.destroy(); } catch (e1) {}
      });
      upstream.on('data', function (c) {
        if (aborted) return;
        totalBytes += c.length;
        if (totalBytes > MAX_M3U8_BYTES) {
          aborted = true;
          chunks = [];
          try { upstream.destroy(); } catch (e2) {}
          if (!res.headersSent) {
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Playlist exceeds maximum allowed size' }));
          }
          return;
        }
        chunks.push(c);
      });
      upstream.on('end', function () {
        m3u8Ended = true;
        if (aborted) return;
        var rawBuf = Buffer.concat(chunks);
        var enc = (uHdrs['content-encoding'] || '').toLowerCase();
        var decompFn = enc === 'gzip' ? zlib.gunzip
          : (enc === 'deflate' ? zlib.inflate
          : (enc === 'br' && typeof zlib.brotliDecompress === 'function' ? zlib.brotliDecompress : null));

        function sendOriginal() {
          if (res.headersSent) return;
          if (enc) res.setHeader('Content-Encoding', enc);
          if (uHdrs['content-type']) res.setHeader('Content-Type', uHdrs['content-type']);
          res.setHeader('Content-Length', rawBuf.length);
          res.writeHead(statusCode);
          res.end(rawBuf);
        }

        function processBody(bodyBuf) {
          var bodyStr = bodyBuf.toString('utf8');
          if (!startsWithExtm3u(bodyStr)) {
            sendOriginal();
            return;
          }
          var rewritten = rewriteM3u8(bodyStr, effectiveUrl, referer, ua, hostHeader);
          var outBuf = Buffer.from(rewritten, 'utf8');
          res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
          res.setHeader('Content-Length', outBuf.length);
          res.setHeader('Cache-Control', 'no-cache');
          res.writeHead(statusCode);
          res.end(outBuf);
        }

        if (decompFn) {
          decompFn(rawBuf, function (dErr, decomp) {
            if (dErr) return sendOriginal();
            try { processBody(decomp); } catch (e3) { sendOriginal(); }
          });
        } else {
          try { processBody(rawBuf); } catch (e4) { sendOriginal(); }
        }
      });
      upstream.on('aborted', onM3u8Abort);
      upstream.on('close', function () {
        if (!m3u8Ended && !upstream.complete) onM3u8Abort();
      });
      upstream.on('error', onM3u8Abort);
      return;
    }

    for (var rh in uHdrs) {
      if (!Object.prototype.hasOwnProperty.call(uHdrs, rh)) continue;
      if (BLOCKED_RESP_HDRS[rh] || rh.indexOf('access-control-') === 0) continue;
      res.setHeader(rh, uHdrs[rh]);
    }

    if (req.method === 'HEAD') {
      res.writeHead(statusCode);
      try { upstream.destroy(); } catch (e0) {}
      res.end();
      return;
    }

    var firstChunk = true;
    var streamEnded = false;
    var streamAborted = false;
    function onMediaAbort() {
      if (streamAborted || streamEnded) return;
      streamAborted = true;
      if (!res.headersSent && !res.writableEnded) {
        try {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Upstream media stream aborted' }));
        } catch (e5) {}
      } else {
        try { res.destroy(); } catch (e3) {}
      }
    }
    upstream.on('data', function (chunk) {
      if (streamAborted) return;
      if (firstChunk) {
        firstChunk = false;
        // MPEG-TS sync byte sniffing: 0x47 is the TS packet sync byte.
        // Disguised .jpg or .js segments containing MPEG-TS stream must be video/mp2t
        if (chunk.length > 0 && chunk[0] === 0x47) {
          res.setHeader('Content-Type', 'video/mp2t');
        }
        res.writeHead(statusCode);
      }
      if (!res.write(chunk)) {
        try { upstream.pause(); } catch (e1) {}
      }
    });

    res.on('drain', function () {
      try { upstream.resume(); } catch (e2) {}
    });

    upstream.on('end', function () {
      streamEnded = true;
      if (streamAborted) return;
      if (firstChunk) {
        res.writeHead(statusCode);
      }
      res.end();
    });

    upstream.on('aborted', onMediaAbort);
    upstream.on('close', function () {
      if (!streamEnded && !upstream.complete) onMediaAbort();
    });
    upstream.on('error', onMediaAbort);

    res.on('close', function () {
      if (!res.writableFinished && !res.writableEnded) try { upstream.destroy(); } catch (e4) {}
    });
  }, req.method, res, 0, 45000, true);
}

function isLocalClient(req) {
  var ra = (req && req.socket && req.socket.remoteAddress) ? String(req.socket.remoteAddress) : '';
  if (!ra) return true;
  if (ra.indexOf('::ffff:') === 0) ra = ra.slice(7);
  return ra === '127.0.0.1' || ra === '127.0.0.2' || ra === '::1' || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(ra);
}

function handleDebug(req, res) {
  if (!addCors(res, req)) return rejectForbiddenOrigin(res);
  if (!isLocalClient(req)) {
    res.writeHead(403, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Diagnostics restricted to local LAN clients' }));
    return;
  }
  if (req.method === 'POST') {
    var chunks = [];
    var total = 0;
    var tooBig = false;
    req.on('error', function () {
      if (!res.headersSent) { res.writeHead(400); res.end('Bad Request'); }
    });
    req.on('data', function (c) {
      if (tooBig) return;
      total += c.length;
      if (total > MAX_DEBUG_BYTES) {
        tooBig = true;
        chunks = [];
        req.pause();
        if (!res.headersSent) {
          res.writeHead(413, { 'Content-Type': 'application/json', 'Connection': 'close' });
          res.end(JSON.stringify({ error: 'Debug log exceeds 256KB limit' }), function () {
            try { req.destroy(); } catch (e) {}
          });
        } else {
          try { req.destroy(); } catch (e) {}
        }
        return;
      }
      chunks.push(c);
    });
    req.on('end', function () {
      if (tooBig) return;
      clientDebugLog = redactSensitiveText(Buffer.concat(chunks).toString('utf8'));
      clientDebugTime = new Date().toISOString();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', size: clientDebugLog.length, timestamp: clientDebugTime }));
    });
    return;
  }

  // GET: return full text logs
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('=======================================================\n' +
          ' NETMIRROR TV - LIVE ON-SCREEN DIAGNOSTICS LOG\n' +
          '=======================================================\n' +
          'Server Timestamp : ' + clientDebugTime + '\n' +
          'Proxy Uptime     : ' + Math.floor(process.uptime()) + 's\n' +
          'Node Version     : ' + process.version + '\n' +
          '=======================================================\n\n' +
          clientDebugLog + '\n');
}

function requestHandler(req, res) {
  var pathname;
  var query;
  var rawUrl = String(req.url || '/');
  if (rawUrl.charCodeAt(0) === 47 && rawUrl.charCodeAt(1) !== 47 && rawUrl.indexOf('?') === -1 && rawUrl.indexOf('#') === -1 && rawUrl.indexOf('\\') === -1) {
    pathname = rawUrl;
    query = EMPTY_QUERY;
  } else {
    try {
      var parsedUrl = new URL(rawUrl, 'http://127.0.0.1');
      var q = Object.create(null);
      parsedUrl.searchParams.forEach(function (v, k) {
        if (!Object.prototype.hasOwnProperty.call(q, k)) q[k] = v;
      });
      pathname = parsedUrl.pathname || '/';
      query = q;
    } catch (e0) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Malformed URL' }));
      return;
    }
  }

  if (req.method === 'OPTIONS') {
    handleOptions(req, res);
    return;
  }

  if (pathname === '/proxy/health' || pathname === '/proxy/status' || pathname === '/health' || pathname === '/ping') {
    if (!addCors(res, req)) return rejectForbiddenOrigin(res);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      service: 'tizenbrew-netmirror',
      port: (req.socket && req.socket.localPort) || DEFAULT_PORT,
      node: process.version,
      uptime: process.uptime(),
      serverTime: Date.now(),
      serverYear: new Date().getUTCFullYear(),
      debugSize: clientDebugLog.length
    }));
    return;
  }

  if (pathname === '/proxy/debug' || pathname === '/proxy/debug.txt') {
    handleDebug(req, res);
    return;
  }

  if (pathname === '/proxy/api') {
    handleApiProxy(req, res, query);
    return;
  }

  if (pathname === '/proxy/media') {
    handleMediaProxy(req, res, query);
    return;
  }

  serveStatic(req, res, pathname);
}

// Multi-port listener with explicit loopback + wildcard binding.
// Respect explicit PORT env (single isolated port unless NETMIRROR_MULTI_PORT=1).
var activeServers = [];
var EXPLICIT_PORT = !!process.env.PORT && process.env.NETMIRROR_MULTI_PORT !== '1';
var rawPorts = EXPLICIT_PORT ? [DEFAULT_PORT] : [DEFAULT_PORT, 8100, 8101, 8788, 8999];
var PORTS_TO_LISTEN = [];
rawPorts.forEach(function (p) {
  if (PORTS_TO_LISTEN.indexOf(p) === -1) PORTS_TO_LISTEN.push(p);
});

var resolveReady;
var readyPromise = new Promise(function (resolve) { resolveReady = resolve; });

function startMultiPortServers() {
  var pending = PORTS_TO_LISTEN.length;
  function markPortSettled() {
    if (--pending <= 0 && resolveReady) {
      var fn = resolveReady;
      resolveReady = null;
      fn(activeServers);
    }
  }
  if (!pending) {
    markPortSettled();
    return;
  }

  PORTS_TO_LISTEN.forEach(function (port) {
    var portDone = false;
    function settlePort() {
      if (!portDone) { portDone = true; markPortSettled(); }
    }
    function tryBind(host, onFail) {
      var s = http.createServer(requestHandler);
      s.keepAliveTimeout = 15000;
      s.headersTimeout = 20000;
      var running = false;
      s.on('error', function (err) {
        if (!running && onFail) onFail(err);
        else {
          if (err && err.message) console.error('[TizenBrew NetMirror] Socket error on ' + host + ':' + port + ':', err.message);
          settlePort();
        }
      });
      try {
        s.listen(port, host, function () {
          running = true;
          console.log('[TizenBrew NetMirror] Service listening on port ' + port + ' (' + host + ')');
          activeServers.push(s);
          settlePort();
        });
      } catch (e) {
        if (onFail) onFail(e);
        else settlePort();
      }
    }

    if (port === 8788) {
      // Dedicated explicit loopback socket in case OS firewall/policy restricts 0.0.0.0 loopback routing
      tryBind('127.0.0.1', function (err1) {
        if (!err1 || err1.code !== 'EADDRINUSE') {
          tryBind('127.0.0.2', function () { settlePort(); });
        } else {
          settlePort();
        }
      });
    } else {
      // Attempt 0.0.0.0 (all interfaces for TV LAN IP). If fails, try 127.0.0.1, then 127.0.0.2
      tryBind('0.0.0.0', function (err0) {
        if (!err0 || err0.code !== 'EADDRINUSE') {
          tryBind('127.0.0.1', function (err1) {
            if (!err1 || err1.code !== 'EADDRINUSE') {
              tryBind('127.0.0.2', function () { settlePort(); });
            } else {
              settlePort();
            }
          });
        } else {
          settlePort();
        }
      });
    }
  });
}

startMultiPortServers();

process.on('uncaughtException', function (err) {
  console.error('[TizenBrew NetMirror Service] Safe uncaught exception:', err && err.message ? err.message : err);
});
process.on('unhandledRejection', function (reason) {
  console.error('[TizenBrew NetMirror Service] Safe unhandled rejection:', reason);
});

activeServers.ready = readyPromise;
if (typeof module !== 'undefined' && module.exports) module.exports = activeServers;
