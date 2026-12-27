/*
 * boot.js — loaded before everything else. Plain ES5 only.
 *  1. On-screen error console: any script error is shown on the TV itself,
 *     together with the browser engine version and viewport size.
 *  2. Polyfills for older Samsung Tizen engines (2016–2018 TVs).
 */
(function () {
  'use strict';

  /* ---------------- 1. On-screen error console ---------------- */
  var box = null, pending = [], errCount = 0, MAX_ERR_LINES = 25;
  function onErrorKey(ev) {
    if (box && ev && (ev.keyCode === 27 || ev.keyCode === 10009)) {
      dismissBox();
    }
  }
  function dismissBox() {
    if (box && box.parentNode) { box.parentNode.removeChild(box); }
    box = null;
    document.removeEventListener('keydown', onErrorKey);
  }
  function attach() {
    if (box || !document.body) return;
    box = document.createElement('div');
    box.id = 'boot-errors';
    box.style.cssText = 'position:fixed;left:20px;right:20px;bottom:20px;z-index:99999;max-height:45%;overflow:hidden;' +
      'background:rgba(120,0,0,0.94);color:#fff;font:20px/1.4 monospace;padding:16px 20px;border-radius:8px;white-space:pre-wrap;';
    var head = document.createElement('div');
    head.style.cssText = 'color:#ffd0d0;margin-bottom:8px;font-size:16px;display:flex;justify-content:space-between;align-items:center;';
    var titleSpan = document.createElement('span');
    titleSpan.textContent = 'App error (please photograph this)  |  ' + navigator.userAgent +
      '  |  viewport ' + window.innerWidth + 'x' + window.innerHeight;
    var dismissBtn = document.createElement('button');
    dismissBtn.textContent = 'Dismiss (ESC)';
    dismissBtn.style.cssText = 'background:#fff;color:#700;border:none;border-radius:4px;padding:4px 12px;font:bold 14px sans-serif;cursor:pointer;margin-left:16px;';
    dismissBtn.onclick = dismissBox;
    head.appendChild(titleSpan);
    head.appendChild(dismissBtn);
    box.appendChild(head);
    document.body.appendChild(box);
    document.addEventListener('keydown', onErrorKey);
    for (var i = 0; i < pending.length; i++) addLine(pending[i]);
    pending = [];
  }
  function addLine(msg) {
    if (!box) return;
    while (errCount >= MAX_ERR_LINES && box.children.length > 1) {
      box.removeChild(box.children[1]);
      errCount--;
    }
    var line = document.createElement('div');
    line.textContent = msg;
    box.appendChild(line);
    errCount++;
  }
  function show(msg) {
    try {
      attach();
      if (box) addLine(msg);
      else {
        pending.push(msg);
        if (pending.length > MAX_ERR_LINES) pending.shift();
      }
    } catch (e) { /* never let the reporter itself throw */ }
  }
  window.__showError = show;
  window.onerror = function (msg, src, line, col) {
    show(String(msg) + '  @ ' + String(src || '').split('/').pop() + ':' + line + ':' + (col || 0));
    return false;
  };
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    show('Unhandled promise rejection: ' + (r && r.message ? r.message : r));
  });
  document.addEventListener('DOMContentLoaded', attachIfPending);
  function attachIfPending() { if (pending.length) attach(); }

  /* ---------------- 2. Polyfills ---------------- */
  function define(obj, name, fn) {
    if (!obj[name]) Object.defineProperty(obj, name, { value: fn, configurable: true, writable: true });
  }

  define(Array.prototype, 'find', function (fn, thisArg) {
    for (var i = 0; i < this.length; i++) if (fn.call(thisArg, this[i], i, this)) return this[i];
    return undefined;
  });
  define(Array.prototype, 'findIndex', function (fn, thisArg) {
    for (var i = 0; i < this.length; i++) if (fn.call(thisArg, this[i], i, this)) return i;
    return -1;
  });
  define(Array.prototype, 'includes', function (search, fromIndex) {
    return this.indexOf(search, fromIndex || 0) !== -1;
  });
  define(String.prototype, 'startsWith', function (search, pos) {
    pos = !pos || pos < 0 ? 0 : +pos;
    return this.substring(pos, pos + search.length) === search;
  });
  define(String.prototype, 'endsWith', function (search, len) {
    if (len === undefined || len > this.length) len = this.length;
    return this.substring(len - search.length, len) === search;
  });
  define(String.prototype, 'includes', function (search, start) {
    return this.indexOf(search, start || 0) !== -1;
  });

  if (typeof Object.assign !== 'function') {
    Object.assign = function (target) {
      for (var i = 1; i < arguments.length; i++) {
        var s = arguments[i];
        if (s != null) for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k)) target[k] = s[k];
      }
      return target;
    };
  }

  define(String, 'fromCodePoint', function () {
    var out = '';
    for (var i = 0; i < arguments.length; i++) {
      var c = Number(arguments[i]);
      if (!(c >= 0 && c <= 0x10FFFF) || Math.floor(c) !== c) throw new RangeError('Invalid code point ' + c);
      if (c > 0xFFFF) { c -= 0x10000; out += String.fromCharCode(0xD800 + (c >> 10), 0xDC00 + (c & 0x3FF)); }
      else out += String.fromCharCode(c);
    }
    return out;
  });

  var EP = window.Element && Element.prototype;
  if (EP) {
    if (!EP.matches) EP.matches = EP.webkitMatchesSelector || EP.msMatchesSelector;
    if (!EP.closest) {
      EP.closest = function (sel) {
        var el = this;
        while (el && el.nodeType === 1) {
          if (el.matches(sel)) return el;
          el = el.parentElement || el.parentNode;
        }
        return null;
      };
    }
    if (!EP.remove) {
      EP.remove = function () {
        if (this.parentNode) this.parentNode.removeChild(this);
      };
    }
  }
  try {
    if (typeof DOMTokenList !== 'undefined' && DOMTokenList.prototype && typeof document.createElement === 'function') {
      var testEl = document.createElement('div');
      if (testEl && testEl.classList && typeof testEl.classList.toggle === 'function') {
        testEl.classList.toggle('nm_t', false);
        if (testEl.classList.contains('nm_t')) {
          var origToggle = DOMTokenList.prototype.toggle;
          DOMTokenList.prototype.toggle = function (cls, force) {
            if (arguments.length > 1) {
              if (force) { this.add(cls); return true; }
              this.remove(cls); return false;
            }
            return origToggle.call(this, cls);
          };
        }
      }
    }
  } catch (eCls) {}

  if (!window.URL && window.webkitURL) window.URL = window.webkitURL;

  /* Minimal Promise (only if the engine has none) */
  if (typeof window.Promise !== 'function') {
    var P = function (fn) {
      var self = this, done = false;
      self._s = 0; self._v = undefined; self._q = [];
      function finish(state, value) {
        self._s = state; self._v = value;
        var q = self._q; self._q = null;
        setTimeout(function () { for (var i = 0; i < q.length; i++) q[i](); }, 0);
      }
      function adopt(v) {
        if (v === self) return finish(2, new TypeError('Promise cycle'));
        if (v && (typeof v === 'object' || typeof v === 'function')) {
          var then;
          try { then = v.then; } catch (e) { return finish(2, e); }
          if (typeof then === 'function') {
            var called = false;
            try {
              then.call(v, function (x) { if (!called) { called = true; adopt(x); } },
                           function (e) { if (!called) { called = true; finish(2, e); } });
            } catch (e) { if (!called) { called = true; finish(2, e); } }
            return;
          }
        }
        finish(1, v);
      }
      try {
        fn(function (v) { if (!done) { done = true; adopt(v); } },
           function (e) { if (!done) { done = true; finish(2, e); } });
      } catch (e) { if (!done) { done = true; finish(2, e); } }
    };
    P.prototype.then = function (onFul, onRej) {
      var self = this;
      return new P(function (resolve, reject) {
        function run() {
          var cb = self._s === 1 ? onFul : onRej;
          if (typeof cb !== 'function') { (self._s === 1 ? resolve : reject)(self._v); return; }
          try { resolve(cb(self._v)); } catch (e) { reject(e); }
        }
        if (self._q) self._q.push(run); else setTimeout(run, 0);
      });
    };
    P.prototype['catch'] = function (onRej) { return this.then(null, onRej); };
    P.resolve = function (v) { return new P(function (r) { r(v); }); };
    P.reject = function (e) { return new P(function (_, r) { r(e); }); };
    P.all = function (list) {
      return new P(function (resolve, reject) {
        var out = [], left = list.length;
        if (!left) return resolve(out);
        list.forEach(function (p, i) {
          P.resolve(p).then(function (v) { out[i] = v; if (--left === 0) resolve(out); }, reject);
        });
      });
    };
    window.Promise = P;
  }

  /* Minimal TextDecoder: utf-8 (with fatal), utf-16le/be, windows-1252 */
  if (typeof window.TextDecoder === 'undefined') {
    var CP1252 = [0x20AC, 0x81, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0x8D, 0x017D, 0x8F,
      0x90, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0x9D, 0x017E, 0x0178];
    var TD = function (label, opts) {
      this.encoding = String(label || 'utf-8').toLowerCase().replace(/^utf8$/, 'utf-8');
      this.fatal = !!(opts && opts.fatal);
    };
    TD.prototype.decode = function (input) {
      var b = !input ? new Uint8Array(0)
        : (input instanceof Uint8Array ? input
        : (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView && ArrayBuffer.isView(input)
          ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
          : new Uint8Array(input)));
      var enc = this.encoding, out = '', i;
      if (enc === 'utf-16le' || enc === 'utf-16be') {
        for (i = 0; i + 1 < b.length; i += 2) out += String.fromCharCode(enc === 'utf-16le' ? (b[i] | (b[i + 1] << 8)) : ((b[i] << 8) | b[i + 1]));
        if (b.length & 1) out += '\uFFFD';
        return out;
      }
      if (enc === 'windows-1252' || enc === 'latin1' || enc === 'iso-8859-1') {
        for (i = 0; i < b.length; i++) out += String.fromCharCode(b[i] >= 0x80 && b[i] <= 0x9F ? CP1252[b[i] - 0x80] : b[i]);
        return out;
      }
      for (i = 0; i < b.length;) {
        var c = b[i++], cp, need = 0, ok = true;
        if (c < 0x80) cp = c;
        else if (c >= 0xC2 && c < 0xE0) { cp = c & 0x1F; need = 1; }
        else if (c >= 0xE0 && c < 0xF0) { cp = c & 0x0F; need = 2; }
        else if (c >= 0xF0 && c < 0xF5) { cp = c & 0x07; need = 3; }
        else ok = false;
        for (var k = 0; ok && k < need; k++) {
          var d = b[i];
          if (d === undefined || (d & 0xC0) !== 0x80) { ok = false; break; }
          cp = (cp << 6) | (d & 0x3F); i++;
        }
        if (ok && ((need === 2 && cp < 0x800) || (need === 3 && (cp < 0x10000 || cp > 0x10FFFF)) || (cp >= 0xD800 && cp <= 0xDFFF))) ok = false;
        if (!ok) {
          if (this.fatal) throw new TypeError('The encoded data was not valid utf-8');
          out += '�';
          continue;
        }
        out += String.fromCodePoint(cp);
      }
      return out;
    };
    window.TextDecoder = TD;
  }

  /* Minimal fetch over XMLHttpRequest (supports ok/status/headers/clone/json/text/arrayBuffer) */
  if (typeof window.fetch !== 'function') {
    window.fetch = function (url, opts) {
      opts = opts || {};
      return new Promise(function (resolve, reject) {
        var x = new XMLHttpRequest();
        x.open(opts.method || 'GET', url, true);
        x.responseType = 'arraybuffer';
        var hd = opts.headers || {};
        for (var k in hd) if (Object.prototype.hasOwnProperty.call(hd, k)) x.setRequestHeader(k, hd[k]);
        function buildHeaders(raw) {
          var map = {};
          String(raw || '').split(/\r?\n/).forEach(function (line) {
            var idx = line.indexOf(':');
            if (idx > 0) map[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
          });
          return {
            get: function (name) {
              var key = String(name || '').toLowerCase();
              return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
            },
            has: function (name) {
              return Object.prototype.hasOwnProperty.call(map, String(name || '').toLowerCase());
            }
          };
        }
        function makeRes(buf, hdrs) {
          var isFile = String(url).indexOf('file:') === 0;
          var res = {
            ok: (x.status >= 200 && x.status < 300) || (isFile && x.status === 0 && buf.byteLength > 0),
            status: x.status,
            statusText: x.statusText || '',
            headers: hdrs,
            clone: function () { return makeRes(buf.slice(0), hdrs); },
            arrayBuffer: function () { return Promise.resolve(buf); },
            text: function () { return Promise.resolve(new TextDecoder('utf-8').decode(new Uint8Array(buf))); },
            json: function () { return res.text().then(JSON.parse); }
          };
          return res;
        }
        x.onload = function () {
          var buf = x.response || new ArrayBuffer(0);
          var hdrs = buildHeaders(x.getAllResponseHeaders ? x.getAllResponseHeaders() : '');
          resolve(makeRes(buf, hdrs));
        };
        x.onabort = function () { reject(new Error('Request aborted')); };
        x.onerror = x.ontimeout = function () { reject(new TypeError('Network request failed')); };
        if (opts.signal && opts.signal.addEventListener) opts.signal.addEventListener('abort', function () { try { x.abort(); } catch (e) {} });
        x.send(opts.body || null);
      });
    };
  }
})();
