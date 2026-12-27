/**
 * NM — NetMirror backend/API module
 *
 * Domain resolution, auth/token storage, and all /newtv/*.php endpoint
 * helpers for the Tizen TV WGT app. Loaded before app.js.
 *
 * Protocol reference: analysis-report.md (verified from HBC v96 decompilation)
 * All endpoints use HTTP GET — parameters via URL query params + custom headers.
 */
var NM = (function () {
  'use strict';

  /* =====================================================================
   * Base64 domain pool — fallback domains tried during resolve().
   * Source: assets/index.android.bundle bytecode scan.
   * Priority: Verified live endpoints first.
   * ===================================================================== */
  var DOMAIN_POOL = [
    'aHR0cHM6Ly9tb2JpbGVkZXRlY3QuYXBw', // https://mobiledetect.app (alive & returns token_hash)
    'aHR0cHM6Ly9tb2JpZGV0ZWN0LmNj',     // https://mobidetect.cc (alive & returns token_hash)
    'aHR0cHM6Ly90di5pbWdjZG4ua2lt',     // https://tv.imgcdn.kim (direct production endpoint)
    'aHR0cHM6Ly9tb2JpZGV0ZWN0LnNwYWNl', // https://mobidetect.space
    'aHR0cHM6Ly9tb2JpZGV0ZWN0LnRvcA=='  // https://mobidetect.top
  ];

  /* =====================================================================
   * Default OTT Providers (verified from target app / catalog)
   * ===================================================================== */
  var DEFAULT_OTT = 'nf';

  var HS_ID_RE = /^(?:126|127|177|100)\d{6,}/;
  var TEN_DIGITS_RE = /^\d{10}$/;
  var PV_ALPHA_RE = /[A-Z]/i;
  var NF_ID_RE = /^\d{6,9}$/;
  var TRAILING_SLASH_RE = /\/+$/;
  var NON_PROXY_URL_RE = /^(?:data:|blob:)/i;
  var NUMERIC_TITLE_RE = /^#?\d+$/;
  var PROFILE_SCOPED_RE = /(?:_cw_map|_recentplay|_watchlist)$|^(?:wl_|progress_)/;
  var HAS_CTRL_RE = /[\r\n\0]/;
  var STRIP_CTRL_RE = /[\r\n\0]+/g;
  var REDACT_BEARER_RE = /\b(Bearer\s+)[^\s"',}]+/gi;
  var REDACT_SECRET_RE = /(["']?(?:usertoken|otp|recentplay|watchlist|cookie|authorization|t_hash(?:_t)?|phpsessid)["']?\s*[:=]\s*["']?)[^"',;\s&}\]]+/gi;
  var REDACT_IN_PARAM_RE = /([?&]in=)[^&\s"']+/gi;
  var HTTP_URL_RE = /^https?:\/\/(?:[a-zA-Z0-9.-]+|\[[0-9a-fA-F:]+\])(?::\d{1,5})?(?:[\/?#].*)?$/;

  function sanitizeHeaderVal(v) {
    var s = String(v || '');
    return HAS_CTRL_RE.test(s) ? s.replace(STRIP_CTRL_RE, '') : s;
  }

  function detectOttFromId(id, fallbackOtt) {
    var s = String(id || '').trim();
    var fb = fallbackOtt ? normalizeOtt(fallbackOtt) : '';
    if (!s) return fb || DEFAULT_OTT || 'nf';
    if (HS_ID_RE.test(s) || TEN_DIGITS_RE.test(s)) return 'hs';
    if (s.length > 15 || (s.charAt(0) === '0' && PV_ALPHA_RE.test(s))) return 'pv';
    if (fb) return fb;
    if (NF_ID_RE.test(s)) return 'nf';
    return DEFAULT_OTT || 'nf';
  }

  function normalizeOtt(v) {
    var s = String(v || '').trim().toLowerCase();
    if (!s) return 'nf';
    if (s === 'nf' || s === 'netflix' || s.indexOf('netflix') !== -1) return 'nf';
    if (s === 'pv' || s === 'prime' || s === 'amazon' || s === 'primevideo' || s.indexOf('prime') !== -1 || s.indexOf('amazon') !== -1) return 'pv';
    if (s === 'hs' || s === 'hotstar' || s === 'disney' || s === 'dhs' || s === 'dp' || s.indexOf('hotstar') !== -1 || s.indexOf('disney') !== -1) return 'hs';
    return 'nf';
  }
  function defaultOttName(id) {
    return id === 'pv' ? 'Prime Video' : (id === 'hs' ? 'Disney+ Hotstar' : 'Netflix');
  }
  var DEFAULT_PROVIDERS = [
    { id: 'nf', name: 'Netflix', logo: 'assets/ott-nf.png' },
    { id: 'pv', name: 'Prime Video', logo: 'assets/ott-pv.png' },
    { id: 'hs', name: 'Disney+ Hotstar', logo: 'assets/ott-hs.png' }
  ];

  /* =====================================================================
   * Constants — exact header values from decompiled bytecode
   * ===================================================================== */
  var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:136.0) Gecko/20100101 Firefox/136.0 /OS.GatuNewTV v1.0';
  var UA_OTP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:136.0) Gecko/20100101 Firefox/136.0 /OS.Gatu v1.0';
  var XRW = 'NetmirrorNewTV v1.0';
  var CHECK_PATH = '/checknewtv.php';
  var CHECK_TIMEOUT = 2500;
  var API_TIMEOUT = 15000;

  function redactSensitive(str) {
    return String(str || '')
      .replace(REDACT_BEARER_RE, '$1[REDACTED]')
      .replace(REDACT_SECRET_RE, '$1[REDACTED]')
      .replace(REDACT_IN_PARAM_RE, '$1[REDACTED]');
  }

  /* =====================================================================
   * Debug & Diagnostic Logging (visible in on-screen DebugDrawer)
   * ===================================================================== */
  var debugCalls = [];
  function logCall(name, url, reqHeaders, status, resText, data, error) {
    var entry = {
      name: name,
      time: (new Date()).toTimeString().split(' ')[0],
      url: redactSensitive(url),
      status: status || 0,
      resStatus: data && data.status ? data.status : '',
      keys: data && typeof data === 'object' && !Array.isArray(data) ? Object.keys(data).slice(0, 10) : (Array.isArray(data) ? ['[Array(' + data.length + ')]'] : []),
      snippet: resText ? redactSensitive(resText.replace(/\s+/g, ' ').slice(0, 250)) : '',
      error: error ? redactSensitive(String(error.message || error)) : ''
    };
    debugCalls.unshift(entry);
    if (debugCalls.length > 25) debugCalls.pop();
    if (typeof NM !== 'undefined' && typeof NM.onDebugUpdate === 'function') {
      try { NM.onDebugUpdate(entry); } catch (e) {}
    }
  }

  /* =====================================================================
   * Local Proxy Support (TizenBrew / localhost:8787 / LAN)
   * ===================================================================== */
  var proxyUrl = '';
  var proxyProbeExhausted = false;
  var tbServiceAttempted = false;

  var DEFAULT_REFERER = 'https://net52.cc';
  var DEFAULT_REFERER_ENCODED = '&referer=' + encodeURIComponent(DEFAULT_REFERER);
  var UA_ENCODED = encodeURIComponent(UA);
  var UA_OTP_ENCODED = encodeURIComponent(UA_OTP);
  var MAX_MEDIA_SUFFIX_CACHE = 64;
  var MAX_ENC_UA_CACHE = 32;
  var encUaCache = Object.create(null);
  var encUaKeys = [];
  encUaCache[UA] = UA_ENCODED;
  encUaCache[UA_OTP] = UA_OTP_ENCODED;
  var mediaSuffixCache = Object.create(null);
  var mediaSuffixKeys = [];

  function getEncodedUa(ua) {
    var clean = sanitizeHeaderVal(ua || UA) || UA;
    if (clean in encUaCache) return encUaCache[clean];
    var enc = encodeURIComponent(clean);
    if (encUaKeys.length >= MAX_ENC_UA_CACHE) {
      delete encUaCache[encUaKeys.shift()];
    }
    encUaKeys.push(clean);
    encUaCache[clean] = enc;
    return enc;
  }

  function getMediaHeaderSuffix(referer, ua) {
    if ((!referer || referer === DEFAULT_REFERER) && !ua) return DEFAULT_REFERER_ENCODED;
    var cleanRef = sanitizeHeaderVal(referer || DEFAULT_REFERER);
    var cleanUa = ua ? sanitizeHeaderVal(ua) : '';
    if (cleanRef === DEFAULT_REFERER && !cleanUa) return DEFAULT_REFERER_ENCODED;
    var key = cleanRef + '\n' + cleanUa;
    if (key in mediaSuffixCache) return mediaSuffixCache[key];
    var suffix = '';
    if (cleanRef) suffix += '&referer=' + encodeURIComponent(cleanRef);
    if (cleanUa) suffix += '&ua=' + getEncodedUa(cleanUa);
    if (mediaSuffixKeys.length >= MAX_MEDIA_SUFFIX_CACHE) {
      delete mediaSuffixCache[mediaSuffixKeys.shift()];
    }
    mediaSuffixKeys.push(key);
    mediaSuffixCache[key] = suffix;
    return suffix;
  }

  function setProxyUrl(u, persist) {
    proxyUrl = (u || '').replace(TRAILING_SLASH_RE, '');
    if (proxyUrl) proxyProbeExhausted = false;
    else proxyProbeExhausted = true;
    if (persist !== false && typeof storage !== 'undefined' && typeof storage.set === 'function') {
      try { storage.set('proxy_url', proxyUrl); } catch (e) {}
    }
  }
  function getProxyUrl() {
    if (!proxyUrl && !proxyProbeExhausted && typeof storage !== 'undefined' && typeof storage.get === 'function') {
      var saved = storage.get('proxy_url');
      if (saved) proxyUrl = saved;
    }
    return proxyUrl;
  }

  function proxyMediaUrl(url, referer, ua) {
    if (!url) return '';
    var s = String(url);
    if (NON_PROXY_URL_RE.test(s) || s.indexOf('/proxy/media?') !== -1) return s;
    var p = getProxyUrl();
    if (!p) return s;
    return p + '/proxy/media?url=' + encodeURIComponent(s) + getMediaHeaderSuffix(referer, ua);
  }

  function ensureTizenBrewService() {
    if (tbServiceAttempted) return Promise.resolve(false);
    if (typeof WebSocket === 'undefined' || typeof location === 'undefined') return Promise.resolve(false);
    var isTizenBrewHttp = (location.hostname === '127.0.0.1' || location.hostname === 'localhost') && String(location.port) === '8081';
    if (!isTizenBrewHttp) return Promise.resolve(false);

    return new Promise(function (resolve) {
      var done = false;
      var ws = null;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        try { if (ws) ws.close(); } catch (e) {}
        resolve(false);
      }, 1400);

      function finish(ok) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { if (ws) ws.close(); } catch (e) {}
        resolve(ok);
      }

      try {
        ws = new WebSocket('ws://127.0.0.1:8081');
        ws.onopen = function () {
          try { ws.send(JSON.stringify({ type: 7 })); } catch (e) { finish(false); }
        };
        ws.onmessage = function (ev) {
          try {
            var msg = JSON.parse(ev.data || '{}');
            if (msg.type === 7 && Array.isArray(msg.payload)) {
              tbServiceAttempted = true;
              logCall('tizenbrew-svc', 'ws://127.0.0.1:8081', {}, 200, JSON.stringify(msg.payload), msg.payload, null);
              var entry = null;
              for (var i = 0; i < msg.payload.length; i++) {
                var s = msg.payload[i];
                if (s && s.name && s.name.indexOf('tizenbrew-netmirror') !== -1) {
                  entry = s;
                  break;
                }
              }
              if (!entry || entry.hasCrashed) {
                var modName = (entry && entry.name) || 'npm/@obitosouls/tizenbrew-netmirror';
                ws.send(JSON.stringify({
                  type: 6,
                  payload: {
                    fullName: modName,
                    name: 'tizenbrew-netmirror',
                    appName: 'NetMirror TV',
                    packageType: 'app',
                    serviceFile: 'service.js'
                  }
                }));
                setTimeout(function () { finish(true); }, 900);
                return;
              }
              finish(true);
              return;
            }
            // Ignore non-service-list frames (e.g. startup greeting/status) while awaiting type === 7
            return;
          } catch (e) {}
        };
        ws.onerror = function () { finish(false); };
      } catch (e2) {
        finish(false);
      }
    });
  }

  function collectSystemIps() {
    var ips = [];
    function pushIp(ip) {
      if (ip && ip !== '0.0.0.0' && ip !== '127.0.0.1' && ips.indexOf(ip) === -1) ips.push(ip);
    }
    try {
      if (typeof webapis !== 'undefined' && webapis.network && typeof webapis.network.getIp === 'function') {
        pushIp(webapis.network.getIp());
      }
    } catch (e) {}
    try {
      if (typeof tizen !== 'undefined' && tizen.systeminfo && typeof tizen.systeminfo.getPropertyValue === 'function') {
        return new Promise(function (resolve) {
          var left = 2, done = false;
          var t = setTimeout(function () { if (!done) { done = true; resolve(ips); } }, 150);
          function step() {
            if (--left <= 0 && !done) { done = true; clearTimeout(t); resolve(ips); }
          }
          try {
            tizen.systeminfo.getPropertyValue('WIFI_NETWORK', function (w) { if (w) pushIp(w.ipAddress); step(); }, step);
          } catch (e1) { step(); }
          try {
            tizen.systeminfo.getPropertyValue('ETHERNET_NETWORK', function (e) { if (e) pushIp(e.ipAddress); step(); }, step);
          } catch (e2) { step(); }
        });
      }
    } catch (e) {}
    return Promise.resolve(ips);
  }

  function detectProxy(retries, attemptNum) {
    retries = typeof retries === 'number' ? retries : 5;
    attemptNum = typeof attemptNum === 'number' ? attemptNum : 0;

    return collectSystemIps().then(function (tvIps) {
      var candidates = [];
      var seen = {};

      function addCandidate(u) {
        if (!u) return;
        var clean = String(u).trim().replace(/\/+$/, '');
        if (!clean) return;
        if (!/^https?:\/\//i.test(clean)) clean = 'http://' + clean;
        if (!seen[clean]) {
          seen[clean] = true;
          candidates.push(clean);
        }
      }

      if (typeof storage !== 'undefined' && typeof storage.get === 'function') {
        addCandidate(storage.get('proxy_url'));
      }

      if (typeof location !== 'undefined' && location.protocol && location.protocol.indexOf('http') === 0 && location.origin) {
        if (String(location.port) !== '8081') {
          addCandidate(location.origin);
        }
        if (location.hostname && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost' && tvIps.indexOf(location.hostname) === -1) {
          tvIps.push(location.hostname);
        }
      }

      var standardPorts = [8788, 8787, 8101, 8999, 8100];
      standardPorts.forEach(function (p) {
        addCandidate('http://127.0.0.1:' + p);
        addCandidate('http://127.0.0.2:' + p);
        addCandidate('http://localhost:' + p);
      });

      tvIps.forEach(function (ip) {
        standardPorts.forEach(function (p) {
          addCandidate('http://' + ip + ':' + p);
        });
      });

      function probeCandidate(c, timeoutMs) {
        return fetchWithTimeout(c + '/proxy/health', {}, timeoutMs || 1500)
          .then(function (r) {
            if (!r.ok) return null;
            return r.json().then(function (data) {
              if (data && data.service === 'tizenbrew-netmirror') {
                if (data.serverTime) syncServerTimeMs(data.serverTime);
                else if (data.serverYear) syncServerYear(data.serverYear);
                return c;
              }
              return null;
            }).catch(function () { return null; });
          })
          .catch(function () { return null; });
      }

      function firstMatch(list, timeoutMs) {
        if (!list.length) return Promise.resolve('');
        return Promise.all(list.map(function (c) { return probeCandidate(c, timeoutMs); })).then(function (results) {
          for (var i = 0; i < results.length; i++) {
            if (results[i]) return results[i];
          }
          return '';
        });
      }

      var tier1 = [];
      if (typeof location !== 'undefined' && location.protocol && location.protocol.indexOf('http') === 0 && location.origin && String(location.port) !== '8081') {
        var origClean = String(location.origin).trim().replace(/\/+$/, '');
        if (origClean && candidates.indexOf(origClean) > -1) tier1.push(origClean);
      }

      var savedRaw = (typeof storage !== 'undefined' && typeof storage.get === 'function') ? storage.get('proxy_url') : '';
      var savedClean = savedRaw ? String(savedRaw).trim().replace(TRAILING_SLASH_RE, '') : '';
      var tier2 = [];
      [savedClean, 'http://127.0.0.1:8788', 'http://127.0.0.1:8787'].forEach(function (u) {
        if (u && tier1.indexOf(u) === -1 && tier2.indexOf(u) === -1 && candidates.indexOf(u) > -1) tier2.push(u);
      });

      var tier3 = candidates.filter(function (c) {
        return tier1.indexOf(c) === -1 && tier2.indexOf(c) === -1;
      });

      return firstMatch(tier1, 600).then(function (hit1) {
        if (hit1) return hit1;
        return firstMatch(tier2, 750);
      }).then(function (hit2) {
        if (hit2) return hit2;
        return firstMatch(tier3, 1500);
      }).then(function (foundUrl) {
        if (foundUrl) {
          console.log('[NM] Connected to proxy server at:', foundUrl);
          setProxyUrl(foundUrl, true);
          return foundUrl;
        }

        if (retries > 0) {
          var nextAttempt = attemptNum + 1;
          var recoverPromise = (attemptNum === 0) ? ensureTizenBrewService() : Promise.resolve(false);
          return recoverPromise.then(function () {
            var delay = Math.min(1800, 500 + (nextAttempt * 300));
            console.log('[NM] Proxy not ready yet, retrying in ' + delay + 'ms (' + retries + ' retries left)…');
            return new Promise(function (res) { setTimeout(res, delay); });
          }).then(function () {
            return detectProxy(retries - 1, nextAttempt);
          });
        }

        proxyUrl = '';
        proxyProbeExhausted = true;
        return '';
      });
    });
  }

  /* =====================================================================
   * Storage wrapper (localStorage on Tizen TV) with Profile Scoping,
   * In-Memory Read-Through Cache, Parsed JSON Memoization & Batched LRU
   * ===================================================================== */
  var memStore = Object.create(null);
  var hasLsKey = Object.create(null);
  var lsWriteFailed = Object.create(null);
  var parsedCache = Object.create(null);
  var PARSED_INVALID = {};
  var activeProfileId = '';
  var activeProfileLoaded = false;

  var LRU_MAX_ENTRIES = 350;
  var LRU_FLUSH_THRESHOLD = 360;
  var LRU_FLUSH_DELAY_MS = 800;
  var lruList = null;
  var lruMap = null;
  var lruDirty = false;
  var lruFlushTimer = null;
  var lruFlushing = false;

  function resetLruState() {
    if (lruFlushTimer) {
      clearTimeout(lruFlushTimer);
      lruFlushTimer = null;
    }
    lruList = null;
    lruMap = null;
    lruDirty = false;
  }

  function invalidateParsedKey(pk) {
    delete parsedCache[pk];
  }

  function cloneJson(val) {
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      var arr = new Array(val.length);
      for (var i = 0; i < val.length; i++) {
        var item = val[i];
        arr[i] = (item !== null && typeof item === 'object') ? cloneJson(item) : item;
      }
      return arr;
    }
    var copy = {};
    var keys = Object.keys(val);
    for (var j = 0; j < keys.length; j++) {
      var k = keys[j];
      var v = val[k];
      copy[k] = (v !== null && typeof v === 'object') ? cloneJson(v) : v;
    }
    return copy;
  }

  function profileScopedKey(k) {
    if (!activeProfileId && !activeProfileLoaded) {
      try {
        if (typeof localStorage !== 'undefined') {
          activeProfileLoaded = true;
          var savedPid = localStorage.getItem('active_profile_id');
          if (savedPid) {
            activeProfileId = savedPid;
            memStore['active_profile_id'] = savedPid;
          }
          hasLsKey['active_profile_id'] = true;
        }
      } catch (e) {}
    }
    if (!activeProfileId) return k;
    // Profile-scoped keys: continue watching (global & per-OTT), recentplay, watchlist, progress, remembered series seasons
    if (k === 'cw_map' || k === 'ss_map' || PROFILE_SCOPED_RE.test(k)) {
      return 'p_' + activeProfileId + '_' + k;
    }
    return k;
  }

  function cacheParsedJson(k, obj, json) {
    var pk = profileScopedKey(k);
    if (memStore[pk] === json) {
      parsedCache[pk] = obj;
    }
  }

  function getCachedJsonObject(k, sanitizer) {
    var pk = profileScopedKey(k);
    if (pk in parsedCache) {
      var hit = parsedCache[pk];
      return hit === PARSED_INVALID ? null : hit;
    }
    var raw = storage.get(k);
    if (!raw) {
      parsedCache[pk] = PARSED_INVALID;
      return null;
    }
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        parsedCache[pk] = PARSED_INVALID;
        return null;
      }
      if (sanitizer) sanitizer(parsed);
      parsedCache[pk] = parsed;
      return parsed;
    } catch (e) {
      parsedCache[pk] = PARSED_INVALID;
      return null;
    }
  }

  function loadLruFromStorage() {
    lruList = [];
    lruMap = Object.create(null);
    var pk = profileScopedKey('__nm_cache_lru');
    var parsed = null;
    if (pk in parsedCache) {
      if (parsedCache[pk] !== PARSED_INVALID && Array.isArray(parsedCache[pk])) {
        parsed = parsedCache[pk];
      }
    } else {
      var raw = storage.get('__nm_cache_lru');
      if (raw) {
        try {
          var arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            parsedCache[pk] = arr;
            parsed = arr;
          } else {
            parsedCache[pk] = PARSED_INVALID;
          }
        } catch (e) {
          parsedCache[pk] = PARSED_INVALID;
        }
      } else {
        parsedCache[pk] = PARSED_INVALID;
      }
    }
    if (parsed) {
      for (var i = 0; i < parsed.length; i++) {
        var entry = parsed[i];
        if (!entry) continue;
        if (entry in lruMap) {
          var prevIdx = lruList.indexOf(entry);
          if (prevIdx !== -1) lruList.splice(prevIdx, 1);
        } else {
          lruMap[entry] = 1;
        }
        lruList.push(entry);
      }
    }
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', function (ev) {
      if (!ev) return;
      if (ev.key === null) {
        memStore = Object.create(null);
        hasLsKey = Object.create(null);
        lsWriteFailed = Object.create(null);
        parsedCache = Object.create(null);
        activeProfileId = '';
        activeProfileLoaded = false;
        resetLruState();
        return;
      }
      var ek = ev.key;
      if (ek === 'active_profile_id') {
        activeProfileId = '';
        activeProfileLoaded = false;
      }
      delete memStore[ek];
      delete hasLsKey[ek];
      delete lsWriteFailed[ek];
      invalidateParsedKey(ek);
      if (ek === '__nm_cache_lru') resetLruState();
    });
    window.addEventListener('pagehide', function () {
      try { storage.flushCacheLru(); } catch (e) {}
    });
    window.addEventListener('beforeunload', function () {
      try { storage.flushCacheLru(); } catch (e) {}
    });
  }

  var storage = {
    setActiveProfile: function (pid) {
      activeProfileId = pid ? String(pid).trim() : '';
      activeProfileLoaded = true;
      if (activeProfileId) {
        memStore['active_profile_id'] = activeProfileId;
      } else {
        delete memStore['active_profile_id'];
      }
      if (typeof localStorage !== 'undefined') {
        hasLsKey['active_profile_id'] = true;
        try {
          if (activeProfileId) localStorage.setItem('active_profile_id', activeProfileId);
          else localStorage.removeItem('active_profile_id');
          delete lsWriteFailed['active_profile_id'];
        } catch (e) {
          lsWriteFailed['active_profile_id'] = true;
        }
      }
    },
    getActiveProfile: function () {
      return activeProfileId;
    },
    clearProfile: function (pid) {
      if (!pid) return;
      var pidStr = String(pid);
      var prefix = 'p_' + pidStr + '_';
      var hasLs = (typeof localStorage !== 'undefined');
      try {
        if (hasLs && typeof localStorage.key === 'function') {
          var toRemove = [];
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k && k.indexOf(prefix) === 0) {
              toRemove.push(k);
            }
          }
          for (var r = 0; r < toRemove.length; r++) {
            localStorage.removeItem(toRemove[r]);
          }
          if (localStorage.getItem('active_profile_id') === pidStr) {
            localStorage.removeItem('active_profile_id');
            delete memStore['active_profile_id'];
            hasLsKey['active_profile_id'] = true;
            delete lsWriteFailed['active_profile_id'];
          }
        }
      } catch (e) {}
      var dicts = [memStore, hasLsKey, lsWriteFailed, parsedCache];
      for (var d = 0; d < dicts.length; d++) {
        var dict = dicts[d];
        var dKeys = Object.keys(dict);
        for (var j = 0; j < dKeys.length; j++) {
          if (dKeys[j].indexOf(prefix) === 0) delete dict[dKeys[j]];
        }
      }
      if (activeProfileId === pidStr) {
        activeProfileId = '';
        activeProfileLoaded = true;
        delete memStore['active_profile_id'];
        if (hasLs) hasLsKey['active_profile_id'] = true;
      }
    },
    get: function (k) {
      var pk = profileScopedKey(k);
      if (hasLsKey[pk]) {
        return (pk in memStore) ? (memStore[pk] || '') : '';
      }
      try {
        if (typeof localStorage === 'undefined') {
          return (pk in memStore) ? (memStore[pk] || '') : '';
        }
        var rawLs = localStorage.getItem(pk);
        if (rawLs !== null) {
          memStore[pk] = rawLs;
          hasLsKey[pk] = true;
          return rawLs || '';
        }
        // Key absent in localStorage; keep any fallback value already in memStore
        if (pk in memStore) {
          hasLsKey[pk] = true;
          return memStore[pk] || '';
        }
        // Automatic one-time migration from legacy unprefixed keys (only migrate to the very first profile)
        if (pk !== k) {
          var legacyKnownMissing = hasLsKey[k] && !(k in memStore);
          if (!legacyKnownMissing) {
            var legacy = localStorage.getItem(k);
            if (legacy != null) {
              var alreadyMigrated = hasLsKey['__migrated_legacy_data']
                ? memStore['__migrated_legacy_data']
                : localStorage.getItem('__migrated_legacy_data');
              if (!alreadyMigrated) {
                localStorage.setItem(pk, legacy);
                localStorage.removeItem(k); // Immediately wipe legacy unprefixed key so new profiles don't inherit it!
                localStorage.setItem('__migrated_legacy_data', 'true');
                memStore[pk] = legacy;
                hasLsKey[pk] = true;
                invalidateParsedKey(pk);
                delete memStore[k];
                hasLsKey[k] = true;
                invalidateParsedKey(k);
                memStore['__migrated_legacy_data'] = 'true';
                hasLsKey['__migrated_legacy_data'] = true;
                return legacy;
              } else {
                // Legacy key is stale; clean it up to prevent leak into other profiles
                localStorage.removeItem(k);
                delete memStore[k];
                hasLsKey[k] = true;
                invalidateParsedKey(k);
                memStore['__migrated_legacy_data'] = alreadyMigrated;
                hasLsKey['__migrated_legacy_data'] = true;
              }
            } else {
              delete memStore[k];
              hasLsKey[k] = true;
            }
          }
        }
        hasLsKey[pk] = true;
        return '';
      } catch (e) {
        return (pk in memStore) ? (memStore[pk] || '') : '';
      }
    },
    flushCacheLru: function () {
      if (lruFlushTimer) {
        clearTimeout(lruFlushTimer);
        lruFlushTimer = null;
      }
      if (!lruDirty || !lruList) return;
      lruFlushing = true;
      try {
        while (lruList.length > LRU_MAX_ENTRIES) {
          var victim = lruList.shift();
          if (victim) {
            delete lruMap[victim];
            if (victim !== '__nm_cache_lru') this.remove(victim);
          }
        }
        lruDirty = false;
        var json = JSON.stringify(lruList);
        this.set('__nm_cache_lru', json);
        cacheParsedJson('__nm_cache_lru', lruList.slice(0), json);
      } catch (e) {
      } finally {
        lruFlushing = false;
      }
    },
    touchCacheKey: function (fullKey) {
      if (!fullKey) return;
      try {
        if (!lruList) loadLruFromStorage();
        var len = lruList.length;
        if (len && lruList[len - 1] === fullKey) return;
        if (fullKey in lruMap) {
          var idx = lruList.indexOf(fullKey);
          if (idx !== -1) lruList.splice(idx, 1);
        } else {
          lruMap[fullKey] = 1;
        }
        lruList.push(fullKey);
        lruDirty = true;
        if (lruList.length > LRU_FLUSH_THRESHOLD) {
          this.flushCacheLru();
        } else if (!lruFlushTimer) {
          lruFlushTimer = setTimeout(function () {
            lruFlushTimer = null;
            storage.flushCacheLru();
          }, LRU_FLUSH_DELAY_MS);
          if (lruFlushTimer && typeof lruFlushTimer.unref === 'function') {
            lruFlushTimer.unref();
          }
        }
      } catch (e) {}
    },
    set: function (k, v) {
      var pk = profileScopedKey(k);
      var str = (v == null ? '' : String(v));
      var hasLs = (typeof localStorage !== 'undefined');
      var sameVal = hasLs && hasLsKey[pk] && (pk in memStore) && memStore[pk] === str && !(pk in lsWriteFailed);
      memStore[pk] = str;
      if (hasLs) hasLsKey[pk] = true;
      invalidateParsedKey(pk);
      if (pk === '__nm_cache_lru' && !lruFlushing) resetLruState();
      if (!hasLs || sameVal) return;
      try {
        localStorage.setItem(pk, str);
        delete lsWriteFailed[pk];
      } catch (e) {
        lsWriteFailed[pk] = true;
      }
    },
    remove: function (k) {
      var pk = profileScopedKey(k);
      var hasLs = (typeof localStorage !== 'undefined');
      var knownMissing = hasLs && hasLsKey[pk] && !(pk in memStore) && !(pk in lsWriteFailed);
      delete memStore[pk];
      if (hasLs) hasLsKey[pk] = true;
      invalidateParsedKey(pk);
      if (pk === '__nm_cache_lru') resetLruState();
      if (!hasLs || knownMissing) return;
      try {
        localStorage.removeItem(pk);
        delete lsWriteFailed[pk];
      } catch (e) {
        lsWriteFailed[pk] = true;
      }
    },
    apiUrl: function (v) {
      if (v !== undefined) this.set('apiUrl', v);
      return this.get('apiUrl') || '';
    },
    getUsertoken: function () { return this.get('usertoken'); },
    setUsertoken: function (v) { this.set('usertoken', v); },
    getOtt: function () {
      var raw = this.get('ott');
      var v = normalizeOtt(raw);
      if (raw !== v) this.set('ott', v);
      return v;
    },
    setOtt: function (v) {
      var val = normalizeOtt(v);
      this.set('ott', val);
    },
    getProxyUrl: function () { return getProxyUrl(); },
    setProxyUrl: function (v) { setProxyUrl(v, true); },
    getRecentplay: function (ott) {
      var o = ott ? normalizeOtt(ott) : this.getOtt();
      return o ? this.get(o + '_recentplay') : '';
    },
    setRecentplay: function (ott, v) {
      var o = ott ? normalizeOtt(ott) : this.getOtt();
      if (o) this.set(o + '_recentplay', v == null ? '' : v);
    },
    getWatchlist: function (ott) {
      var o = ott ? normalizeOtt(ott) : this.getOtt();
      return o ? this.get(o + '_watchlist') : '';
    },
    setWatchlist: function (ott, v) {
      var o = ott ? normalizeOtt(ott) : this.getOtt();
      if (o) this.set(o + '_watchlist', v == null ? '' : v);
    },
    getTitle: function (id) {
      if (!id) return '';
      return this.get('title_' + id) || '';
    },
    setTitle: function (id, title) {
      if (!id || !title) return;
      var t = String(title).trim();
      if (t && !NUMERIC_TITLE_RE.test(t)) {
        this.set('title_' + id, t);
        this.touchCacheKey('title_' + id);
      }
    },
    getMeta: function (id) {
      if (!id) return null;
      var cached = getCachedJsonObject('meta_' + id, null);
      return cached ? cloneJson(cached) : null;
    },
    setMeta: function (id, meta) {
      if (!id || !meta || typeof meta !== 'object') return;
      try {
        var existing = getCachedJsonObject('meta_' + id, null);
        var cur = existing ? cloneJson(existing) : {};
        if (meta.t && !NUMERIC_TITLE_RE.test(meta.t)) cur.t = String(meta.t).trim();
        if (meta.y) cur.y = String(meta.y).trim();
        if (meta.r && !isNaN(parseFloat(meta.r))) cur.r = parseFloat(meta.r);
        if (meta.dl) cur.dl = String(meta.dl).trim().toLowerCase();
        if (Array.isArray(meta.ls) && meta.ls.length) cur.ls = meta.ls.slice(0);
        if (meta.g && Array.isArray(meta.g) && meta.g.length) cur.g = meta.g.slice(0);
        if (meta.ty) cur.ty = meta.ty;
        var key = 'meta_' + id;
        var json = JSON.stringify(cur);
        this.set(key, json);
        cacheParsedJson(key, cur, json);
        this.touchCacheKey(key);
      } catch (e) {}
    },
    getSeriesSeason: function (seriesId, ott) {
      if (!seriesId) return null;
      var o = ott ? normalizeOtt(ott) : this.getOtt();
      var k = o + ':' + String(seriesId).trim();
      var map = getCachedJsonObject('ss_map', null);
      if (!map || !map[k]) return null;
      return cloneJson(map[k]);
    },
    setSeriesSeason: function (seriesId, seasonNum, epNum, epId, ott, source) {
      if (!seriesId || !seasonNum) return;
      var sVal = parseInt(seasonNum, 10);
      if (!isFinite(sVal) || sVal < 1) return;
      var o = ott ? normalizeOtt(ott) : this.getOtt();
      var k = o + ':' + String(seriesId).trim();
      try {
        var existing = getCachedJsonObject('ss_map', null);
        var map = existing ? cloneJson(existing) : {};
        var prev = (map[k] && typeof map[k] === 'object') ? map[k] : {};
        var eVal = parseInt(epNum, 10);
        map[k] = {
          season: sVal,
          ep: (isFinite(eVal) && eVal > 0) ? eVal : (prev.season === sVal ? (prev.ep || null) : null),
          epId: epId ? String(epId).trim() : (prev.season === sVal ? (prev.epId || null) : null),
          source: source || prev.source || 'select',
          updatedAt: Date.now()
        };
        var keys = Object.keys(map);
        if (keys.length > 150) {
          keys.sort(function (a, b) {
            return ((map[b] && map[b].updatedAt) || 0) - ((map[a] && map[a].updatedAt) || 0);
          });
          var trimmed = {};
          for (var i = 0; i < 150; i++) {
            trimmed[keys[i]] = map[keys[i]];
          }
          map = trimmed;
        }
        var json = JSON.stringify(map);
        this.set('ss_map', json);
        cacheParsedJson('ss_map', map, json);
      } catch (e) {}
    },
    isProgressFinished: function (pos, dur) {
      if (!isFinite(pos) || !isFinite(dur) || dur <= 0 || pos < 10) return false;
      var remSec = Math.max(0, dur - pos);
      if (remSec <= 15 || (pos / dur) >= 0.95) return true;
      if (dur >= 300 && pos >= 30 && Math.ceil(remSec / 60) <= 4) return true;
      return false;
    },
    getProgress: function (id) {
      function makeProg(pos, dur, pct, remainingMin, finished) {
        var obj = { pos: pos, dur: dur, pct: pct, remainingMin: remainingMin, finished: !!finished };
        obj.valueOf = function () { return this.finished ? 0 : this.pos; };
        return obj;
      }
      if (!id) return makeProg(0, 0, 0, 0, false);
      var raw = this.get('progress_' + id);
      if (!raw) {
        var cw = this.getContinueWatchingItem(id, this.getOtt());
        if (cw && cw.pos > 0) {
          var cwFin = !!cw.completed || (cw.dur > 0 && this.isProgressFinished(cw.pos, cw.dur));
          return makeProg(cw.pos || 0, cw.dur || 0, cwFin ? 100 : (cw.pct || 0), cwFin ? 0 : (cw.remainingMin || 0), cwFin);
        }
        return makeProg(0, 0, 0, 0, false);
      }
      var parts = raw.split(':');
      var pos = parseFloat(parts[0]) || 0;
      var dur = parseFloat(parts[1]) || 0;
      var finFlag = parts[2] === '1';
      var finished = finFlag || (dur > 0 && this.isProgressFinished(pos, dur));
      var pct = finished ? 100 : ((dur > 0) ? Math.min(100, Math.round((pos / dur) * 100)) : 0);
      var remainingSec = (dur > pos) ? (dur - pos) : 0;
      var remainingMin = finished ? 0 : Math.ceil(remainingSec / 60);
      return makeProg(pos, dur, pct, remainingMin, finished);
    },
    setProgress: function (id, pos, dur, forceFinished) {
      if (!id) return;
      var finished = !!forceFinished || (dur && dur > 0 && this.isProgressFinished(pos, dur));
      if (finished) {
        var finalDur = (dur && isFinite(dur) && dur > 0) ? Math.floor(dur) : Math.max(Math.floor(pos || 1), 1);
        this.set('progress_' + id, finalDur + ':' + finalDur + ':1');
      } else if (dur && dur > 0) {
        this.set('progress_' + id, Math.floor(pos) + ':' + Math.floor(dur));
      } else {
        this.set('progress_' + id, String(Math.floor(pos)));
      }
    },
    _inferCwEntryOtt: function (it, k) {
      if (!it) return 'nf';
      if (it.ott && String(it.ott).trim()) return normalizeOtt(it.ott);
      var imgStr = String(it.image || it.backdrop || '');
      if (/\/hs(?:epimg)?\//i.test(imgStr)) return 'hs';
      if (/\/pv(?:epimg)?\//i.test(imgStr)) return 'pv';
      if (/\/(?:poster|epimg)\//i.test(imgStr)) return 'nf';
      var idStr = String(it.id || k || '').replace(/^series_/, '').trim();
      if (/^(?:126|127|177|100)\d{6,}/.test(idStr) || (idStr.length === 10 && /^\d+$/.test(idStr))) return 'hs';
      if (idStr.length > 15 || (idStr.charAt(0) === '0' && /[A-Z]/i.test(idStr))) return 'pv';
      return 'nf';
    },
    _sanitizeCwMap: function (map) {
      var modified = false;
      Object.keys(map).forEach(function (k) {
        var it = map[k];
        if (!it) return;
        // Purge legacy mock defaults (e.g. 28m left / 35% without real pos > 10)
        if ((it.remainingMin === 28 && (!it.pos || it.pos <= 10)) || (it.pct === 35 && (!it.pos || it.pos <= 10))) {
          delete map[k];
          modified = true;
          return;
        }
        // Repair movies mislabeled as series (e.g. Sita Ramam) without triggering redundant writes
        var t = (it.title || it.seriesTitle || '').toLowerCase();
        var isKnownMovie = it.type === 'movie' || t.indexOf('sita ramam') !== -1 || (!it.seriesId && !it.episodeTitle && it.subTitle && it.subTitle.indexOf('MOVIE') !== -1);
        if (isKnownMovie) {
          if (it.type !== 'movie') { it.type = 'movie'; modified = true; }
          if (Object.prototype.hasOwnProperty.call(it, 'season')) { delete it.season; modified = true; }
          if (Object.prototype.hasOwnProperty.call(it, 'episode')) { delete it.episode; modified = true; }
          if (Object.prototype.hasOwnProperty.call(it, 'episodeTitle')) { delete it.episodeTitle; modified = true; }
          if (Object.prototype.hasOwnProperty.call(it, 'seriesId')) { delete it.seriesId; modified = true; }
          var expectedSub = (it.year ? String(it.year) + ' • ' : '') + 'MOVIE';
          if (it.subTitle !== expectedSub) { it.subTitle = expectedSub; modified = true; }
        }
      });
      return modified;
    },
    _getCwMapRef: function (key) {
      var self = this;
      return getCachedJsonObject(key, function (parsed) {
        self._sanitizeCwMap(parsed);
      });
    },
    _readRawCwKey: function (key) {
      var map = this._getCwMapRef(key);
      return map ? cloneJson(map) : {};
    },
    getContinueWatchingMap: function (ottFilter) {
      var self = this;
      var targetOtt = ottFilter ? normalizeOtt(ottFilter) : '';
      var legacy = this._getCwMapRef('cw_map');
      var out = {};
      var keys, i, k, it;
      if (targetOtt) {
        var scoped = this._getCwMapRef(targetOtt + '_cw_map');
        if (legacy) {
          keys = Object.keys(legacy);
          for (i = 0; i < keys.length; i++) {
            k = keys[i];
            it = legacy[k];
            if (it && self._inferCwEntryOtt(it, k) === targetOtt) out[k] = cloneJson(it);
          }
        }
        if (scoped) {
          keys = Object.keys(scoped);
          for (i = 0; i < keys.length; i++) {
            k = keys[i];
            it = scoped[k];
            if (it && self._inferCwEntryOtt(it, k) === targetOtt) out[k] = cloneJson(it);
          }
        }
        return out;
      }
      // Without filter: combine legacy + all per-provider CW buckets (canonical ordering: nf, pv, hs)
      if (legacy) {
        keys = Object.keys(legacy);
        for (i = 0; i < keys.length; i++) {
          k = keys[i];
          if (legacy[k]) out[k] = cloneJson(legacy[k]);
        }
      }
      var buckets = ['nf', 'pv', 'hs'];
      for (var b = 0; b < buckets.length; b++) {
        var bucket = self._getCwMapRef(buckets[b] + '_cw_map');
        if (!bucket) continue;
        keys = Object.keys(bucket);
        for (i = 0; i < keys.length; i++) {
          k = keys[i];
          if (bucket[k]) out[k] = cloneJson(bucket[k]);
        }
      }
      return out;
    },
    saveContinueWatchingItem: function (item) {
      if (!item || !item.id) return;
      if (!item.ott) {
        item.ott = (typeof detectOttFromId === 'function' ? detectOttFromId(item.id, this.getOtt()) : this.getOtt()) || 'nf';
      }
      var targetOtt = normalizeOtt(item.ott);
      item.ott = targetOtt;
      var scopedKey = targetOtt + '_cw_map';
      var map = this._readRawCwKey(scopedKey);
      if (item.type === 'movie') {
        if (!item.subTitle) item.subTitle = (item.year ? String(item.year) + ' • ' : '') + 'MOVIE';
        delete item.seriesId;
        delete item.season;
        delete item.episode;
        delete item.episodeTitle;
      }
      var itemCopy = cloneJson(item);
      if (itemCopy.seriesId) {
        var sId = String(itemCopy.seriesId);
        // Purge any other episodes of the SAME series inside THIS provider's CW bucket
        var mKeys = Object.keys(map);
        for (var i = 0; i < mKeys.length; i++) {
          var mk = mKeys[i];
          var entry = map[mk];
          if (entry && String(entry.seriesId) === sId && String(mk) !== String(itemCopy.id)) {
            delete map[mk];
          }
        }
        map['series_' + sId] = itemCopy;
        delete map[sId];
      }
      map[String(itemCopy.id)] = itemCopy;
      try {
        var json = JSON.stringify(map);
        this.set(scopedKey, json);
        cacheParsedJson(scopedKey, map, json);
      } catch (e) {}
      // Remove any stale legacy duplicate for the same provider from un-scoped cw_map
      try {
        var legacyRef = this._getCwMapRef('cw_map');
        if (!legacyRef) return;
        var itemIdStr = String(itemCopy.id);
        var legSKey = itemCopy.seriesId ? ('series_' + String(itemCopy.seriesId)) : '';
        var dropId = legacyRef[itemIdStr] && this._inferCwEntryOtt(legacyRef[itemIdStr], itemIdStr) === targetOtt;
        var dropSeries = legSKey && legacyRef[legSKey] && this._inferCwEntryOtt(legacyRef[legSKey], legSKey) === targetOtt;
        if (dropId || dropSeries) {
          var legacy = cloneJson(legacyRef);
          if (dropId) delete legacy[itemIdStr];
          if (dropSeries) delete legacy[legSKey];
          var legJson = JSON.stringify(legacy);
          this.set('cw_map', legJson);
          cacheParsedJson('cw_map', legacy, legJson);
        }
      } catch (e1) {}
    },
    getContinueWatchingItem: function (id, ottOverride) {
      if (!id) return null;
      var self = this;
      var targetOtt = normalizeOtt(ottOverride || this.getOtt());
      var strId = String(id);
      var seriesKey = 'series_' + strId;
      var legacy = this._getCwMapRef('cw_map');
      var scoped = this._getCwMapRef(targetOtt + '_cw_map');
      var bySeries = null;
      var byId = null;
      if (legacy) {
        if (legacy[seriesKey] && self._inferCwEntryOtt(legacy[seriesKey], seriesKey) === targetOtt) bySeries = legacy[seriesKey];
        if (legacy[strId] && self._inferCwEntryOtt(legacy[strId], strId) === targetOtt) byId = legacy[strId];
      }
      if (scoped) {
        if (scoped[seriesKey] && self._inferCwEntryOtt(scoped[seriesKey], seriesKey) === targetOtt) bySeries = scoped[seriesKey];
        if (scoped[strId] && self._inferCwEntryOtt(scoped[strId], strId) === targetOtt) byId = scoped[strId];
      }
      if (bySeries && (bySeries.episodeTitle || bySeries.subTitle || bySeries.episode || bySeries.season)) {
        return cloneJson(bySeries);
      }
      if (byId) return cloneJson(byId);
      if (bySeries) return cloneJson(bySeries);
      // Also search through entries in this provider's map if strId matches seriesId or id
      var sources = [scoped, legacy];
      for (var s = 0; s < sources.length; s++) {
        var src = sources[s];
        if (!src) continue;
        var keys = Object.keys(src);
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          var it = src[k];
          if (it && self._inferCwEntryOtt(it, k) === targetOtt && (String(it.seriesId) === strId || String(it.id) === strId)) {
            return cloneJson(it);
          }
        }
      }
      return null;
    },
    removeContinueWatchingItem: function (id, ottOverride) {
      if (!id) return;
      var selfClear = this;
      var strId = String(id);
      var targetOtt = ottOverride ? normalizeOtt(ottOverride) : '';
      var idsToClearProg = {};
      idsToClearProg[strId] = true;
      function purgeFromMap(map) {
        var changed = false;
        var item = map[strId] || map['series_' + strId];
        var sId = item && item.seriesId ? String(item.seriesId) : null;
        if (item && item.id) idsToClearProg[String(item.id)] = true;
        if (Object.prototype.hasOwnProperty.call(map, strId)) { delete map[strId]; changed = true; }
        if (Object.prototype.hasOwnProperty.call(map, 'series_' + strId)) { delete map['series_' + strId]; changed = true; }
        if (sId) {
          idsToClearProg[sId] = true;
          if (Object.prototype.hasOwnProperty.call(map, 'series_' + sId)) { delete map['series_' + sId]; changed = true; }
          if (Object.prototype.hasOwnProperty.call(map, sId)) { delete map[sId]; changed = true; }
          var mKeys = Object.keys(map);
          for (var i = 0; i < mKeys.length; i++) {
            var mk = mKeys[i];
            if (map[mk] && String(map[mk].seriesId) === sId) {
              idsToClearProg[String(mk)] = true;
              if (map[mk].id) idsToClearProg[String(map[mk].id)] = true;
              delete map[mk];
              changed = true;
            }
          }
        }
        return changed;
      }
      var buckets = targetOtt ? [targetOtt] : [this.getOtt(), 'nf', 'pv', 'hs'].filter(function (v, idx, a) { return a.indexOf(v) === idx; });
      for (var b = 0; b < buckets.length; b++) {
        var sk = buckets[b] + '_cw_map';
        var bRef = selfClear._getCwMapRef(sk);
        if (!bRef) continue;
        var bMap = cloneJson(bRef);
        if (purgeFromMap(bMap)) {
          try {
            var bJson = JSON.stringify(bMap);
            selfClear.set(sk, bJson);
            cacheParsedJson(sk, bMap, bJson);
          } catch (e0) {}
        }
      }
      var legRef = selfClear._getCwMapRef('cw_map');
      if (legRef) {
        var leg = cloneJson(legRef);
        if (purgeFromMap(leg)) {
          try {
            var legJson = JSON.stringify(leg);
            selfClear.set('cw_map', legJson);
            cacheParsedJson('cw_map', leg, legJson);
          } catch (e1) {}
        }
      }
      var pIds = Object.keys(idsToClearProg);
      for (var p = 0; p < pIds.length; p++) {
        selfClear.remove('progress_' + pIds[p]);
      }
    }
  };

  /* =====================================================================
   * Transient DB & Server Overload Detection & Sanitization
   * ===================================================================== */
  function isTransientDbError(text) {
    if (!text || typeof text !== 'string') return false;
    var low = text.toLowerCase();
    return low.indexOf('too many connections') !== -1 ||
           low.indexOf('mysqli_connect') !== -1 ||
           low.indexOf('hy000/1040') !== -1 ||
           low.indexOf('max_connections') !== -1 ||
           low.indexOf('connection refused') !== -1 ||
           low.indexOf('server has gone away') !== -1 ||
           low.indexOf('deadlock found') !== -1 ||
           low.indexOf('lock wait timeout') !== -1 ||
           low.indexOf('db.php') !== -1;
  }

  function sanitizeErrorMessage(text, status) {
    if (!text) return 'Server communication error' + (status ? ' (HTTP ' + status + ')' : '');
    if (isTransientDbError(text)) {
      return 'Server database is currently busy. Please wait a moment and try again.';
    }
    // Strip PHP Warning / Fatal errors and internal paths
    var lower = text.toLowerCase();
    if (lower.indexOf('warning') !== -1 || lower.indexOf('fatal error') !== -1 || lower.indexOf('wwwroot') !== -1 || lower.indexOf('.php') !== -1) {
      return 'Server is busy. Please wait a moment and try again.';
    }
    var clean = text
      .replace(/\/www\/wwwroot\/[^\s:]+/gi, '')
      .replace(/in\s+on line\s+\d+/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return (status && status !== 200 ? 'HTTP ' + status + ': ' : '') + (clean.slice(0, 120) || 'Unexpected server response');
  }

  /* =====================================================================
   * API Response handler: parses JSON safely, logs calls, gracefully handles
   * non-JSON (e.g. PHP error, "Missing OTT Value") instead of crashing.
   * ===================================================================== */
  function handleApiResponse(r, endpointName, reqUrl, reqHeaders) {
    return r.text().then(function (rawText) {
      var text = (rawText || '').trim();
      if (!r.ok) {
        var errSnippet = sanitizeErrorMessage(text, r.status);
        var err = new Error(errSnippet);
        logCall(endpointName || 'api', reqUrl, reqHeaders, r.status, text, null, err);
        throw err;
      }
      if (!text) {
        logCall(endpointName || 'api', reqUrl, reqHeaders, r.status, text, {}, null);
        return {};
      }
      var parsed;
      try {
        parsed = JSON.parse(text);
      } catch (parseErr) {
        var cleanMsg = sanitizeErrorMessage(text, r.status);
        var err2 = new Error(cleanMsg);
        logCall(endpointName || 'api', reqUrl, reqHeaders, r.status, text, null, err2);
        throw err2;
      }
      logCall(endpointName || 'api', reqUrl, reqHeaders, r.status, text, parsed, null);
      return parsed;
    });
  }

  /* =====================================================================
   * HTTP helpers
   * ===================================================================== */
  function fetchWithTimeout(url, opts, ms) {
    opts = opts || {};
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (ctrl) opts.signal = ctrl.signal;
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () {
        if (ctrl) ctrl.abort();
        reject(new Error('Request timed out after ' + (ms / 1000) + 's'));
      }, ms);
      fetch(url, opts).then(
        function (r) { clearTimeout(t); resolve(r); },
        function (e) { clearTimeout(t); reject(e); }
      );
    });
  }

  function commonHeaders(customUa) {
    return {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'X-Requested-With': XRW,
      'User-Agent': customUa || UA
    };
  }

  var inFlightGets = {};
  var syncedTimeOffsetMs = 0;
  var syncedYearHint = 0;

  function syncServerTimeMs(ms) {
    var n = Number(ms);
    if (isFinite(n) && n > 1700000000000) {
      syncedTimeOffsetMs = n - Date.now();
      var yr = (new Date(n)).getUTCFullYear();
      if (yr >= 2024 && yr <= 2100 && yr > syncedYearHint) syncedYearHint = yr;
    }
  }

  function syncServerYear(yr) {
    var y = parseInt(yr, 10);
    if (isFinite(y) && y >= 2024 && y <= 2100 && y > syncedYearHint) syncedYearHint = y;
  }

  function captureResponseDate(r) {
    try {
      if (r && r.headers && typeof r.headers.get === 'function') {
        var hdrDate = r.headers.get('date');
        if (hdrDate) {
          var parsedMs = Date.parse(hdrDate);
          if (isFinite(parsedMs)) syncServerTimeMs(parsedMs);
        }
      }
    } catch (e) {}
  }

  function getSyncedYear() {
    var localYr = (new Date()).getFullYear();
    if (syncedYearHint) {
      var driftedYr = (new Date(Date.now() + syncedTimeOffsetMs)).getFullYear();
      return Math.max(localYr, syncedYearHint, driftedYr);
    }
    return localYr;
  }

  // Balanced API Concurrency Limiter (Max 4 concurrent outbound requests to keep DB healthy & speed up hydration)
  var activeApiRequests = 0;
  var MAX_CONCURRENT_API = 4;
  var apiQueue = [];

  function enqueueApiCall(fn, isHighPriority) {
    return new Promise(function (resolve, reject) {
      var item = { fn: fn, resolve: resolve, reject: reject };
      if (isHighPriority) {
        apiQueue.unshift(item);
      } else {
        apiQueue.push(item);
      }
      processApiQueue();
    });
  }

  function processApiQueue() {
    if (activeApiRequests >= MAX_CONCURRENT_API || apiQueue.length === 0) {
      return;
    }
    activeApiRequests++;
    var task = apiQueue.shift();
    task.fn()
      .then(function (res) {
        activeApiRequests--;
        task.resolve(res);
        setTimeout(processApiQueue, 30); // Brief stagger for PHP connection pooling
      })
      .catch(function (err) {
        activeApiRequests--;
        task.reject(err);
        setTimeout(processApiQueue, 30);
      });
  }

  function apiGet(url, extraHeaders, timeout, customUa, endpointName, retryCount) {
    retryCount = retryCount || 0;
    var maxRetries = (endpointName === 'player' || endpointName === 'post' || endpointName === 'episodes') ? 3 : 2;

    var curProxy = getProxyUrl();
    var headers = curProxy ? commonHeaders(customUa) : {};
    var otherCount = 0;
    var otherKey1 = '';
    var otherKey2 = '';
    var otherKeys = null;
    if (extraHeaders) {
      for (var ek in extraHeaders) {
        if (!Object.prototype.hasOwnProperty.call(extraHeaders, ek)) continue;
        var ev = extraHeaders[ek];
        if (ev == null || ev === '') continue;
        headers[ek] = String(ev);
        if (ek === 'Ott') continue;
        otherCount++;
        if (otherCount === 1) {
          otherKey1 = ek;
        } else if (otherCount === 2) {
          otherKey2 = ek;
        } else {
          if (!otherKeys) otherKeys = [otherKey1, otherKey2];
          otherKeys.push(ek);
        }
      }
    }
    if (headers['Ott']) {
      headers['Ott'] = normalizeOtt(headers['Ott']);
    } else {
      headers['Ott'] = storage.getOtt();
    }

    var dispatchUrl = url;
    if (curProxy) {
      var targetUa = customUa || headers['User-Agent'] || UA;
      dispatchUrl = curProxy + '/proxy/api?url=' + encodeURIComponent(url) + '&ua=' + getEncodedUa(targetUa);
    } else {
      // DIRECT WEBKIT MODE: Strip forbidden/preflight header names in browser fetch()
      delete headers['User-Agent'];
      delete headers['X-Requested-With'];
      delete headers['Cache-Control'];
      delete headers['Pragma'];
      delete headers['Expires'];
    }

    // In-flight deduplication key covering full forwarding headers (fast path avoids Object.keys().sort())
    var dedupKey;
    var ottVal = headers['Ott'];
    if (otherCount === 0) {
      dedupKey = dispatchUrl + '|Ott=' + ottVal;
    } else if (otherCount === 1) {
      var ok1 = otherKey1;
      var ov1 = headers[ok1] || '';
      dedupKey = (ok1 < 'Ott')
        ? (dispatchUrl + '|' + ok1 + '=' + ov1 + '&Ott=' + ottVal)
        : (dispatchUrl + '|Ott=' + ottVal + '&' + ok1 + '=' + ov1);
    } else if (otherCount === 2) {
      var a = 'Ott', b = otherKey1, c = otherKey2, tmp;
      if (b < a) { tmp = a; a = b; b = tmp; }
      if (c < b) { tmp = b; b = c; c = tmp; }
      if (b < a) { tmp = a; a = b; b = tmp; }
      dedupKey = dispatchUrl + '|' + a + '=' + (headers[a] || '') + '&' + b + '=' + (headers[b] || '') + '&' + c + '=' + (headers[c] || '');
    } else {
      otherKeys.push('Ott');
      otherKeys.sort();
      var parts = '';
      for (var di = 0; di < otherKeys.length; di++) {
        var dk = otherKeys[di];
        if (di > 0) parts += '&';
        parts += dk + '=' + (headers[dk] || '');
      }
      dedupKey = dispatchUrl + '|' + parts;
    }
    if (inFlightGets[dedupKey] && retryCount === 0) {
      return inFlightGets[dedupKey];
    }

    var isHighPriority = (endpointName === 'player' || endpointName === 'post' || endpointName === 'login' || endpointName === 'main' || endpointName === 'search');
    var executeFetch = function () {
      return fetchWithTimeout(dispatchUrl, { method: 'GET', headers: headers, cache: 'no-store' }, timeout || API_TIMEOUT);
    };

    var reqPromise = enqueueApiCall(executeFetch, isHighPriority)
      .then(function (r) {
        captureResponseDate(r);
        return r.text().then(function (rawText) {
          var text = (rawText || '').trim();
          var isDbErr = isTransientDbError(text);
          var is5xx = r.status >= 500 && r.status < 600;

          // If the upstream server returned a temporary DB overload or 5xx, retry with exponential backoff
          if ((isDbErr || is5xx) && retryCount < maxRetries) {
            var backoffMs = Math.min(3000, Math.floor(600 * Math.pow(1.8, retryCount) + Math.random() * 250));
            console.warn('[NM API] Transient server overload on ' + endpointName + ', retrying in ' + backoffMs + 'ms (attempt ' + (retryCount + 1) + '/' + maxRetries + ')');
            return new Promise(function (res) { setTimeout(res, backoffMs); })
              .then(function () {
                return apiGet(url, extraHeaders, timeout, customUa, endpointName, retryCount + 1);
              });
          }

          if (!r.ok) {
            var errSnippet = sanitizeErrorMessage(text, r.status);
            var err = new Error(errSnippet);
            logCall(endpointName || 'api', url, headers, r.status, text, null, err);
            throw err;
          }
          if (!text) {
            logCall(endpointName || 'api', url, headers, r.status, text, {}, null);
            return {};
          }
          var parsed;
          try {
            parsed = JSON.parse(text);
          } catch (parseErr) {
            var cleanMsg = sanitizeErrorMessage(text, r.status);
            var err2 = new Error(cleanMsg);
            logCall(endpointName || 'api', url, headers, r.status, text, null, err2);
            throw err2;
          }
          logCall(endpointName || 'api', url, headers, r.status, text, parsed, null);
          return parsed;
        });
      })
      .catch(function (fetchErr) {
        var isNetOrDb = fetchErr && (
          isTransientDbError(fetchErr.message) ||
          fetchErr.message.indexOf('timed out') !== -1 ||
          fetchErr.message.indexOf('Failed to fetch') !== -1 ||
          fetchErr.message.indexOf('NetworkError') !== -1
        );

        // If in direct mode and fetch failed with 'Failed to fetch', probe whether background proxy just finished booting!
        if (!curProxy && retryCount < maxRetries) {
          return detectProxy(1).then(function (found) {
            if (found) {
              return apiGet(url, extraHeaders, timeout, customUa, endpointName, retryCount + 1);
            }
            if (isNetOrDb && retryCount < maxRetries) {
              var backoffMs = Math.min(3000, Math.floor(600 * Math.pow(1.8, retryCount) + Math.random() * 250));
              return new Promise(function (res) { setTimeout(res, backoffMs); })
                .then(function () {
                  return apiGet(url, extraHeaders, timeout, customUa, endpointName, retryCount + 1);
                });
            }
            throw fetchErr;
          });
        }

        if (isNetOrDb && retryCount < maxRetries) {
          var backoffMs = Math.min(3000, Math.floor(600 * Math.pow(1.8, retryCount) + Math.random() * 250));
          console.warn('[NM API] Retrying ' + endpointName + ' after error (' + fetchErr.message + ') in ' + backoffMs + 'ms');
          return new Promise(function (res) { setTimeout(res, backoffMs); })
            .then(function () {
              return apiGet(url, extraHeaders, timeout, customUa, endpointName, retryCount + 1);
            });
        }
        throw fetchErr;
      })
      .then(function (result) {
        delete inFlightGets[dedupKey];
        return result;
      }, function (err) {
        delete inFlightGets[dedupKey];
        throw err;
      });

    inFlightGets[dedupKey] = reqPromise;
    return reqPromise;
  }

  function base() {
    var u = storage.apiUrl() || 'https://tv.imgcdn.kim';
    return u.replace(/\/+$/, '');
  }

  /* =====================================================================
   * OTP redirect hook
   * ===================================================================== */
  function checkOtp(data) {
    if (data && data.status === 'otp') {
      if (data.pub_msg) storage.set('pub_msg', data.pub_msg);
      if (data.pub_msg_img) {
        var pImg = data.pub_msg_img;
        storage.set('pub_msg_img', typeof pImg === 'object' ? JSON.stringify(pImg) : pImg);
      }
      NM.otpRequired = true;
      if (typeof NM.onOtpRequired === 'function') NM.onOtpRequired(data);
    } else if (data && data.status === 'ok') {
      var wasOtp = !!NM.otpRequired;
      NM.otpRequired = false;
      if (wasOtp && typeof NM.onOtpResolved === 'function') {
        try { NM.onOtpResolved(data); } catch (e) {}
      }
    }
    return data;
  }

  function apiGetAuth(url, buildHeaders, timeout, customUa, endpointName) {
    var sentTok = storage.getUsertoken();
    return apiGet(url, buildHeaders(sentTok), timeout, customUa, endpointName)
      .then(function (data) {
        if (data && data.status === 'otp') {
          var latestTok = storage.getUsertoken();
          var recoverPromise = (latestTok && latestTok !== sentTok)
            ? Promise.resolve(latestTok)
            : autoLogin(true);
          return recoverPromise.then(function (tok) {
            if (tok) {
              return apiGet(url, buildHeaders(tok), timeout, customUa, endpointName)
                .then(checkOtp);
            }
            return checkOtp(lastAutoLoginOtpData || data);
          });
        }
        return checkOtp(data);
      });
  }

  /* =====================================================================
   * Domain Resolution — /checknewtv.php
   * ===================================================================== */
  function resolve(forceRefresh) {
    var cached = storage.apiUrl();
    var ts = parseInt(storage.get('apiUrl_ts') || '0', 10) || 0;
    var fresh = cached && (Date.now() - ts) < 21600000;
    if (!forceRefresh && fresh && typeof cached === 'string' && cached.indexOf('http') === 0) {
      cached = cached.replace(/\/+$/, '');
      if (!storage.getUsertoken()) {
        return autoLogin().catch(function () {}).then(function () { return cached; });
      }
      return Promise.resolve(cached);
    }
    return resolveFromPool().then(function (res) {
      storage.set('apiUrl_ts', String(Date.now()));
      if (!storage.getUsertoken()) {
        return autoLogin().catch(function () {}).then(function () { return res; });
      }
      return res;
    });
  }

  function isValidHttpEndpointUrl(u) {
    return HTTP_URL_RE.test(String(u || '').trim());
  }

  function resolveFromPool() {
    var i = 0;
    function tryNext() {
      if (i >= DOMAIN_POOL.length) {
        var fallbackApi = 'https://tv.imgcdn.kim';
        storage.apiUrl(fallbackApi);
        return Promise.resolve(fallbackApi);
      }
      var decoded;
      try { decoded = atob(DOMAIN_POOL[i]); } catch (e) { i++; return tryNext(); }
      i++;
      var clean = (decoded || '').replace(/\/+$/, '');
      if (!isValidHttpEndpointUrl(clean)) return tryNext();
      var url = clean + CHECK_PATH;
      return apiGet(url, {}, CHECK_TIMEOUT, UA, 'checknewtv')
        .then(function (data) {
          if (data && data.token_hash) {
            var real = '';
            try { real = atob(data.token_hash).replace(/\/+$/, ''); } catch (eDec) { real = ''; }
            if (isValidHttpEndpointUrl(real)) {
              storage.apiUrl(real);
              return real;
            }
          }
          if (clean.indexOf('tv.imgcdn.kim') !== -1) {
            storage.apiUrl(clean);
            return clean;
          }
          return tryNext();
        })
        .catch(function () {
          return tryNext();
        });
    }
    return tryNext();
  }

  /* =====================================================================
   * Endpoints
   * ===================================================================== */
  function otp(code, retryCount) {
    retryCount = retryCount || 0;
    var maxRetries = 2;
    var c = String(code || '').trim();
    var url = base() + '/newtv/otp.php';
    var headers = {
      'Otp': c,
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'User-Agent': UA_OTP
    };
    var dispatchUrl = url;
    var curProxy = getProxyUrl();
    if (curProxy) {
      dispatchUrl = curProxy + '/proxy/api?url=' + encodeURIComponent(url) + '&ua=' + UA_OTP_ENCODED;
    } else {
      delete headers['User-Agent'];
      delete headers['Cache-Control'];
      delete headers['Pragma'];
      delete headers['Expires'];
    }
    return enqueueApiCall(function () {
      return fetchWithTimeout(dispatchUrl, { method: 'GET', headers: headers, cache: 'no-store' }, API_TIMEOUT);
    }, true)
      .then(function (r) {
        captureResponseDate(r);
        if (r.status >= 500 && r.status < 600 && retryCount < maxRetries) {
          var bOff = Math.min(2500, 500 * Math.pow(1.8, retryCount));
          return new Promise(function (res) { setTimeout(res, bOff); }).then(function () {
            return otp(c, retryCount + 1);
          });
        }
        return handleApiResponse(r, 'otp', url, headers);
      })
      .then(function (data) {
        if (data && data.status === 'ok' && data.usertoken) {
          storage.setUsertoken(data.usertoken);
        }
        return data;
      })
      .catch(function (err) {
        var msg = (err && err.message) ? err.message : '';
        var isNetOrDb = isTransientDbError(msg) || msg.indexOf('timed out') !== -1 || msg.indexOf('Failed to fetch') !== -1 || msg.indexOf('NetworkError') !== -1 || msg.indexOf('HTTP 5') === 0;
        if (!curProxy && retryCount < maxRetries) {
          return detectProxy(1).then(function (found) {
            if (found || isNetOrDb) return otp(c, retryCount + 1);
            throw err;
          });
        }
        if (isNetOrDb && retryCount < maxRetries) {
          var bOff2 = Math.min(2500, 500 * Math.pow(1.8, retryCount));
          return new Promise(function (res) { setTimeout(res, bOff2); }).then(function () {
            return otp(c, retryCount + 1);
          });
        }
        throw err;
      });
  }

  var autoLoginPromise = null;
  var lastAutoLoginOtpData = null;
  function autoLogin(force) {
    if (!force) {
      var tok = storage.getUsertoken();
      if (tok && tok.length > 10) return Promise.resolve(tok);
    }
    if (autoLoginPromise) return autoLoginPromise;
    lastAutoLoginOtpData = null;
    autoLoginPromise = otp('111111').then(function (data) {
      if (data && data.usertoken) {
        lastAutoLoginOtpData = null;
        storage.setUsertoken(data.usertoken);
        return data.usertoken;
      }
      if (data && data.status === 'otp') {
        lastAutoLoginOtpData = data;
      }
      return '';
    }).catch(function () { return ''; })
      .then(function (t) { autoLoginPromise = null; return t; }, function (e) { autoLoginPromise = null; throw e; });
    return autoLoginPromise;
  }

  function exportDebugLog() {
    var info = getDebugInfo();
    var txt = '=======================================================\n' +
              ' NETMIRROR TV - LIVE ON-SCREEN DIAGNOSTICS LOG\n' +
              '=======================================================\n' +
              'Time         : ' + (new Date()).toISOString() + '\n' +
              'API Base     : ' + (info.apiUrl || 'Unresolved') + '\n' +
              'OTT Provider : ' + (info.ott || 'None') + '\n' +
              'Usertoken    : ' + (info.usertoken || 'Missing') + '\n' +
              'Proxy Server : ' + (info.proxyUrl || 'Direct WebKit') + '\n' +
              'Total Calls  : ' + debugCalls.length + '\n' +
              '=======================================================\n\n';

    if (debugCalls.length) {
      txt += debugCalls.map(function (c) {
        return '[' + c.time + '] ' + c.name.toUpperCase() + ' (HTTP ' + c.status + ')' +
               (c.resStatus ? (' status="' + c.resStatus + '"') : '') +
               (c.keys && c.keys.length ? (' keys=[' + c.keys.join(',') + ']') : '') +
               (c.error ? (' ERROR: ' + c.error) : '') +
               '\n  URL: ' + redactSensitive(c.url) +
               (c.snippet ? ('\n  Snippet: ' + redactSensitive(c.snippet)) : '');
      }).join('\n\n');
    } else {
      txt += 'No calls recorded yet.\n';
    }
    return txt;
  }

  function syncDebugToProxy() {
    var p = getProxyUrl();
    if (!p) return;
    var report = exportDebugLog();
    fetch(p + '/proxy/debug', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: report
    }).catch(function () {});
  }

  function main(ott, page) {
    var o = normalizeOtt(ott || storage.getOtt() || DEFAULT_OTT);
    var p = page;
    if (!p) p = 'all';
    else if (p === 'series') p = 'show';
    return apiGetAuth(base() + '/newtv/main.php', function (tok) {
      return {
        'Ott': o,
        'Page': String(p),
        'Recentplay': storage.getRecentplay(o),
        'Usertoken': tok,
        'Watchlist': storage.getWatchlist(o)
      };
    }, API_TIMEOUT, UA, 'main');
  }

  function navbar(ott) {
    var o = normalizeOtt(ott || storage.getOtt() || DEFAULT_OTT);
    return apiGet(base() + '/newtv/navbar.php', {
      'Ott': o
    }, API_TIMEOUT, UA, 'navbar');
  }

  function search(query, customOtt) {
    var o = normalizeOtt(customOtt || storage.getOtt() || DEFAULT_OTT);
    var url = base() + '/newtv/search.php?s=' + encodeURIComponent((query || '').trim());
    return apiGetAuth(url, function (tok) {
      return { 'Ott': o, 'Usertoken': tok };
    }, API_TIMEOUT, UA, 'search').then(function (data) {
      if (data && Array.isArray(data.searchResult)) {
        data.searchResult.forEach(function (sr) {
          if (sr && sr.id && sr.t) {
            storage.setTitle(sr.id, sr.t);
          }
        });
      }
      return data;
    });
  }

  function dedupeProviders(list) {
    var out = [];
    var seen = {};
    if (!Array.isArray(list)) return DEFAULT_PROVIDERS;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;
      var rawId = item.id || item.value || item.ott || item.code || '';
      var rawName = item.name || item.title || item.label || '';
      var canon = normalizeOtt(rawId || rawName);
      if (seen[canon]) continue;
      seen[canon] = true;
      var cleanName = rawName && rawName.toLowerCase() !== canon ? rawName : defaultOttName(canon);
      out.push({
        id: canon,
        name: cleanName,
        logo: 'assets/ott-' + canon + '.png',
        remoteLogo: item.logo || item.img || item.icon || ''
      });
    }
    return out.length ? out : DEFAULT_PROVIDERS;
  }

  function parseOttList(data) {
    if (!data) return DEFAULT_PROVIDERS;
    if (Array.isArray(data)) {
      var arr = data.map(function (p) {
        if (typeof p === 'string') {
          var norm = normalizeOtt(p);
          return { id: norm, name: defaultOttName(norm), logo: '' };
        }
        var rawId = p.value || p.id || p.ott || p.code || '';
        var rawTitle = p.name || p.title || p.label || '';
        var id = normalizeOtt(rawId || rawTitle);
        var name = rawTitle && rawTitle.toLowerCase() !== id ? rawTitle : defaultOttName(id);
        var logo = p.img || p.logo || p.icon || '';
        return { id: id, name: name, logo: logo };
      }).filter(function (p) { return p.id; });
      return dedupeProviders(arr);
    }
    if (typeof data === 'object') {
      var arrayProps = ['data', 'ott', 'providers', 'results', 'list', 'items'];
      for (var i = 0; i < arrayProps.length; i++) {
        var prop = arrayProps[i];
        if (Array.isArray(data[prop]) && data[prop].length) {
          return parseOttList(data[prop]);
        }
      }
      var keys = Object.keys(data).filter(function (k) {
        return k !== 'status' && k !== 'error' && k !== 'error_msg';
      });
      if (keys.length) {
        var dictList = keys.map(function (k) {
          var v = data[k];
          if (typeof v === 'string') return { id: k.toLowerCase(), name: v, logo: '' };
          if (v && typeof v === 'object') {
            return {
              id: String(v.id || v.ott || k).trim().toLowerCase(),
              name: v.name || v.title || k,
              logo: v.logo || v.img || v.icon || ''
            };
          }
          return { id: k.toLowerCase(), name: k, logo: '' };
        }).filter(function (p) { return p.id; });
        if (dictList.length) return dedupeProviders(dictList);
      }
    }
    return DEFAULT_PROVIDERS;
  }

  function ottList() {
    return apiGet(base() + '/newtv/ott.php', {}, API_TIMEOUT, UA, 'ott')
      .then(parseOttList)
      .catch(function () {
        return DEFAULT_PROVIDERS;
      });
  }

  function savePostMeta(id, data) {
    if (!id || !data || (!data.title && !data.title_name)) return;
    var t = data.title_name || data.title || '';
    storage.setTitle(id, t);
    var ls = Array.isArray(data.lang) ? data.lang.map(function (x) {
      return typeof x === 'string' ? x : (x && (x.s || x.l || x.name || x.label) || '');
    }).filter(Boolean) : [];
    var rVal = null;
    var genres = [];
    if (Array.isArray(data.moredetails)) {
      data.moredetails.forEach(function (md) {
        if (!md || !md.k || !md.v) return;
        var k = String(md.k).toLowerCase();
        if (k.indexOf('imdb') > -1 && !rVal) {
          var n = parseFloat(String(md.v).trim());
          if (!isNaN(n) && n > 0) rVal = n;
        } else if (k.indexOf('genre') > -1 && !genres.length) {
          genres = String(md.v).split(/[,|•·]/).map(function (g) { return g.trim(); }).filter(Boolean);
        }
      });
    }
    var hasMultEp = Array.isArray(data.episodes) && data.episodes.length > 1;
    var hasMultS = Array.isArray(data.season) && data.season.length > 1;
    storage.setMeta(id, {
      t: t,
      y: data.year || '',
      r: rVal,
      dl: data.d_lang || '',
      ls: ls,
      g: genres,
      ty: (data.type === 't' && (hasMultEp || hasMultS)) ? 'series' : 'movie'
    });
  }

  function post(id, lastep, customOtt, isBackground) {
    var o = normalizeOtt(customOtt || detectOttFromId(id, storage.getOtt()) || DEFAULT_OTT);
    var epName = isBackground ? 'post_bg' : 'post';
    return apiGetAuth(base() + '/newtv/post.php?id=' + encodeURIComponent(id), function (tok) {
      return { 'Ott': o, 'Lastep': lastep || '', 'Usertoken': tok };
    }, API_TIMEOUT, UA, epName).then(function (data) {
      savePostMeta(id, data);
      return data;
    });
  }

  function episodes(id, ott, page) {
    var o = normalizeOtt(ott || storage.getOtt() || DEFAULT_OTT);
    var url = base() + '/newtv/episodes.php?id=' + encodeURIComponent(id);
    if (page && page > 1) url += '&page=' + page;
    return apiGetAuth(url, function (tok) {
      return { 'Ott': o, 'Usertoken': tok };
    }, API_TIMEOUT, UA, 'episodes');
  }

  function loadAllEpisodes(seasonId, ott, opts) {
    opts = opts || {};
    var allEpisodes = [];
    var seenEpKeys = {};
    var page = 1;
    var keepGoing = true;
    var maxPages = 100;
    var expectedCount = parseInt(opts.expectedCount, 10) || 0;
    var optSeasonNum = parseInt(opts.seasonNum, 10) || 0;
    var pageRetries = 0;
    var probedPage2 = false;
    var curOtt = normalizeOtt(ott || storage.getOtt() || DEFAULT_OTT);

    function finish(isPartial) {
      try {
        allEpisodes._partial = !!isPartial;
        allEpisodes._pagesLoaded = page;
      } catch (e0) {}
      return allEpisodes;
    }

    function retryOrFinish(reasonErr) {
      var msg = reasonErr && reasonErr.message ? String(reasonErr.message) : '';
      var isOtp = msg.indexOf('OTP') > -1 || (reasonErr && reasonErr.status === 401);
      if (!isOtp && pageRetries < 2) {
        pageRetries++;
        var waitMs = pageRetries === 1 ? 350 : 900;
        return new Promise(function (resolve) { setTimeout(resolve, waitMs); }).then(fetchNext);
      }
      if (reasonErr) console.warn('loadAllEpisodes stopped on page ' + page + ':', reasonErr);
      var incomplete = !!reasonErr || (expectedCount > 0 && allEpisodes.length < expectedCount);
      return finish(incomplete);
    }

    function fetchNext() {
      if (!keepGoing || page > maxPages) {
        return Promise.resolve(finish(false));
      }
      return episodes(seasonId, curOtt, page).then(function (data) {
        if (!data || data.status === 'error' || data.error || !Array.isArray(data.episodes)) {
          if (probedPage2 && page === 2) return finish(false);
          return retryOrFinish(new Error((data && (data.error || data.message)) || 'Invalid episodes page payload'));
        }
        if (!data.episodes.length) {
          if (page === 1) return finish(false);
          if (probedPage2 && page === 2) return finish(false);
          return retryOrFinish(null);
        }
        pageRetries = 0;
        var imgcdn = data.imgcdn || storage.get('imgcdn') || '';
        var epPosterTpl = data.ep_poster || storage.get('ep_poster') || '';
        if (!epPosterTpl) {
          if (curOtt === 'pv') epPosterTpl = 'https://imgcdn.kim/pvepimg/341/------------------.jpg';
          else if (curOtt === 'hs') epPosterTpl = 'https://imgcdn.kim/hsepimg/------------------.jpg';
          else epPosterTpl = 'https://imgcdn.kim/epimg/341/------------------.jpg';
        }

        var prevLen = allEpisodes.length;
        data.episodes.forEach(function (e, ei) {
          if (!e) return;
          var epNum = e.ep || e.episode || (allEpisodes.length + 1);
          var epId = (e.id != null && String(e.id).trim()) ? String(e.id).trim() : '';
          var epKey = epId ? ('id_' + epId) : ('ep_' + epNum);
          if (seenEpKeys[epKey]) return;
          seenEpKeys[epKey] = true;

          var epTitle = e.t || e.ep_title || e.title || ('Episode ' + epNum);
          var desc = e.ep_desc || e.desc || e.description || '';
          var dur = (Array.isArray(e.info) ? e.info[2] : (e.runtime || e.duration || '')) || '';
          var sid = epId || (e.sid != null ? String(e.sid) : String(epNum));
          var epImg = (function () {
            var raw = e.img || e.ep_poster || '';
            if (raw && raw.indexOf('--') > -1) return raw.replace(/--+/, sid);
            if (epPosterTpl && epPosterTpl.indexOf('--') > -1) return epPosterTpl.replace(/--+/, sid);
            if (imgcdn && imgcdn.indexOf('--') > -1) return imgcdn.replace(/--+/, sid);
            if (raw) return raw;
            if (curOtt === 'pv') return 'https://imgcdn.kim/pvepimg/341/' + sid + '.jpg';
            if (curOtt === 'hs') return 'https://imgcdn.kim/hsepimg/' + sid + '.jpg';
            return 'https://imgcdn.kim/epimg/341/' + sid + '.jpg';
          })();

          allEpisodes.push({
            id: epId || undefined,
            season: e.s || e.season || optSeasonNum || 1,
            episode: epNum,
            title: epTitle,
            description: desc,
            duration: dur,
            image: epImg,
            url: '',
            _sid: e.sid || sid
          });
        });

        var np = data.nextPageShow;
        var hasMorePages = (np === true || np === 1 || String(np).trim().toLowerCase() === 'true' || String(np).trim() === '1');
        if (!hasMorePages) {
          if (!probedPage2 && page === 1 && expectedCount > allEpisodes.length && allEpisodes.length >= 10) {
            probedPage2 = true;
            page = 2;
            return fetchNext();
          }
          keepGoing = false;
          return finish(false);
        }
        if (allEpisodes.length === prevLen) {
          keepGoing = false;
          return finish(false);
        }
        var nextP = parseInt(data.nextPage, 10);
        page = (isFinite(nextP) && nextP > page) ? nextP : (page + 1);
        return fetchNext();
      }).catch(function (e) {
        return retryOrFinish(e);
      });
    }

    return fetchNext();
  }

  function player(id, customOtt) {
    var o = normalizeOtt(customOtt || detectOttFromId(id, storage.getOtt()) || DEFAULT_OTT);
    return apiGetAuth(base() + '/newtv/player.php?id=' + encodeURIComponent(id), function (tok) {
      return { 'Ott': o, 'Usertoken': tok };
    }, API_TIMEOUT, UA, 'player');
  }

  function recentplay(opts) {
    opts = opts || {};
    var o = normalizeOtt(opts.ott || storage.getOtt() || DEFAULT_OTT);
    var existingRp = storage.getRecentplay(o);
    if (opts.deleteid && !existingRp) {
      return Promise.resolve({ status: 'skipped', key: o + '_recentplay', value: '' });
    }
    var reqUrl = base() + '/newtv/recentplay.php';
    return apiGetAuth(reqUrl, function (tok) {
      var headers = { 'Ott': o, 'Usertoken': tok };
      if (existingRp) headers['Recentplay'] = existingRp;
      if (opts.deleteid) {
        headers['Deleteid'] = String(opts.deleteid);
      } else {
        var vid = opts.type === 't' ? 'SE_' + (opts.sid || opts.videoid) : String(opts.videoid || '');
        if (vid) headers['Videoid'] = vid;
      }
      return headers;
    }, API_TIMEOUT, UA, 'recentplay')
      .then(function (data) {
        if (data && data.key === o + '_recentplay') {
          var nextVal = data.value != null ? String(data.value) : '';
          if (nextVal || opts.deleteid) storage.setRecentplay(o, nextVal);
        }
        return data;
      });
  }

  function watchlist(opts) {
    opts = opts || {};
    var o = normalizeOtt(opts.ott || storage.getOtt() || DEFAULT_OTT);
    var existingWl = storage.getWatchlist(o);
    if (opts.deleteid && !existingWl) {
      return Promise.resolve({ status: 'skipped', key: o + '_watchlist', value: '' });
    }
    var reqUrl = base() + '/newtv/watchlist.php';
    return apiGetAuth(reqUrl, function (tok) {
      var headers = { 'Ott': o, 'Usertoken': tok };
      if (existingWl) headers['Watchlist'] = existingWl;
      if (opts.deleteid) {
        headers['Deleteid'] = String(opts.deleteid);
      } else {
        var vid = opts.type === 't' ? 'SE_' + (opts.sid || opts.videoid) : String(opts.videoid || '');
        if (vid) headers['Videoid'] = vid;
      }
      return headers;
    }, API_TIMEOUT, UA, 'watchlist')
      .then(function (data) {
        if (data && data.key === o + '_watchlist') {
          var nextVal = data.value != null ? String(data.value) : '';
          if (nextVal || opts.deleteid) storage.setWatchlist(o, nextVal);
        }
        return data;
      });
  }

  function streamHeaders(referer) {
    var h = { 'User-Agent': UA, 'X-Requested-With': XRW };
    if (referer) h['Referer'] = referer;
    return h;
  }

  function getDebugInfo() {
    return {
      apiUrl: storage.apiUrl() || 'Unresolved',
      ott: storage.getOtt() || 'None',
      usertoken: storage.getUsertoken() ? 'Present' : 'Missing',
      proxyUrl: getProxyUrl() || 'Direct (No Proxy)',
      calls: debugCalls.slice(0, 15)
    };
  }

  return {
    resolve: resolve,
    detectOtt: detectOttFromId,
    detectOttFromId: detectOttFromId,
    normalizeOtt: normalizeOtt,
    isTransientDbError: isTransientDbError,
    otp: otp,
    main: main,
    navbar: navbar,
    search: search,
    ott: ottList,
    parseOttList: parseOttList,
    post: post,
    episodes: episodes,
    loadAllEpisodes: loadAllEpisodes,
    player: player,
    recentplay: recentplay,
    watchlist: watchlist,
    streamHeaders: streamHeaders,
    storage: storage,
    DEFAULT_OTT: DEFAULT_OTT,
    DEFAULT_PROVIDERS: DEFAULT_PROVIDERS,
    setProxyUrl: setProxyUrl,
    getProxyUrl: getProxyUrl,
    proxyMediaUrl: proxyMediaUrl,
    detectProxy: detectProxy,
    getDebugInfo: getDebugInfo,
    debugCalls: debugCalls,
    logCall: logCall,
    autoLogin: autoLogin,
    exportDebugLog: exportDebugLog,
    syncDebugToProxy: syncDebugToProxy,
    getSyncedYear: getSyncedYear,
    onOtpRequired: null,
    onOtpResolved: null,
    onDebugUpdate: null
  };
})();

if (typeof window !== 'undefined') window.NM = NM;
if (typeof global !== 'undefined') global.NM = NM;
if (typeof module !== 'undefined' && module.exports) module.exports = NM;
