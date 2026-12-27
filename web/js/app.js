var __read = (this && this.__read) || function (o, n) {
    var m = typeof Symbol === "function" && o[Symbol.iterator];
    if (!m) return o;
    var i = m.call(o), r, ar = [], e;
    try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
    }
    catch (error) { e = { error: error }; }
    finally {
        try {
            if (r && !r.done && (m = i["return"])) m.call(i);
        }
        finally { if (e) throw e.error; }
    }
    return ar;
};
var __values = (this && this.__values) || function(o) {
    var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
    if (m) return m.call(o);
    if (o && typeof o.length === "number") return {
        next: function () {
            if (o && i >= o.length) o = void 0;
            return { value: o && o[i++], done: !o };
        }
    };
    throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
};
(function () {
    'use strict';
    /* =====================================================================
     * CONFIG — point SERVERS at your own backend.
     * With SERVERS empty the app runs in DEMO mode on public test streams.
     *
     * Each ENDPOINTS entry:
     *   path   — URL path appended to the active server base
     *   method — 'GET' (params become ?key=val) or 'POST' (form-encoded body)
     * ===================================================================== */
    var CONFIG = {
        APP_NAME: 'NetMirror TV',
        STORE_KEY: 'tvplayer.v2',
        MAX_PROFILES: 5,
        OSD_HIDE_MS: 5000,
        SEARCH_DEBOUNCE_MS: 300,
        REQUEST_TIMEOUT_MS: 15000
    };
    var DEFAULT_SETTINGS = {
        audioLang: 'hi',
        subLang: 'off',
        quality: 'auto', // auto | high | saver
        aspect: 'contain', // contain | cover | fill
        speed: 1,
        seekStep: 10,
        sub: { size: 'medium', color: 'white', bg: true, bgOpacity: 0.75 }
    };
    var ASPECT_MODES = [
        { v: 'contain', l: 'Fit (Original)', short: '' },
        { v: 'cover', l: 'Fill (Zoom)', short: 'Fill' },
        { v: 'fill', l: 'Stretch 16:9', short: '16:9 Stretch' }
    ];
    var SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
    var SUB_SIZES = { small: 38, medium: 50, large: 66 };
    var SUB_COLORS = { white: '#ffffff', yellow: '#ffe14d', cyan: '#5ef1ff', green: '#6dff7a' };
    var AVATAR_COLORS = [['#e50914', 'Red'], ['#f5a623', 'Amber'], ['#2bb673', 'Green'], ['#2d9cdb', 'Blue'], ['#9b51e0', 'Purple'], ['#00a8a0', 'Teal'], ['#eb5aa8', 'Pink']];
    var BRAND_MARK_SRC = 'assets/brand-mark.png';
    var PROVIDER_META = {
        nf: { id: 'nf', name: 'Netflix', short: 'Netflix', icon: 'assets/ott-nf.png', theme: 'ott-nf' },
        pv: { id: 'pv', name: 'Prime Video', short: 'Prime Video', icon: 'assets/ott-pv.png', theme: 'ott-pv' },
        hs: { id: 'hs', name: 'Disney+ Hotstar', short: 'Hotstar', icon: 'assets/ott-hs.png', theme: 'ott-hs' }
    };
    var PROFILE_AVATARS = [
        { id: 'kitsune', label: 'Kitsune', src: 'assets/avatars/kitsune.png' },
        { id: 'shinobi-fox', label: 'Shinobi Fox', src: 'assets/avatars/shinobi-fox.jpg' },
        { id: 'obsidian-panther', label: 'Obsidian Panther', src: 'assets/avatars/obsidian-panther.jpg' },
        { id: 'emerald-owl', label: 'Emerald Owl', src: 'assets/avatars/emerald-owl.svg' },
        { id: 'neon-samurai', label: 'Neon Samurai', src: 'assets/avatars/neon-samurai.svg' },
        { id: 'cyber-neko', label: 'Cyber Neko', src: 'assets/avatars/cyber-neko.svg' },
        { id: 'astro-hero', label: 'Explorer', src: 'assets/avatars/astro-hero.svg' },
        { id: 'crown-lion', label: 'Guardian', src: 'assets/avatars/crown-lion.svg' },
        { id: 'cinema-bot', label: 'Cinema Bot', src: 'assets/avatars/cinema-bot.svg' },
        { id: 'sapphire-dragon', label: 'Dragon', src: 'assets/avatars/sapphire-dragon.svg' },
        { id: 'shonen-flame', label: 'Phoenix', src: 'assets/avatars/shonen-flame.svg' },
        { id: 'cosmic-star', label: 'Cosmic Star', src: 'assets/avatars/cosmic-star.svg' },
        { id: 'initial', label: 'Initial', src: '' }
    ];
    var DEFAULT_AVATAR_BY_INDEX = [
        'kitsune', 'shinobi-fox', 'obsidian-panther', 'emerald-owl',
        'neon-samurai', 'cyber-neko', 'astro-hero', 'crown-lion',
        'cinema-bot', 'sapphire-dragon', 'shonen-flame', 'cosmic-star'
    ];
    function canonicalOttId(v) {
        var s = String(v || '').trim().toLowerCase();
        if (!s)
            return 'nf';
        if (s === 'pv' || s.indexOf('prime') !== -1 || s.indexOf('amazon') !== -1)
            return 'pv';
        if (s === 'hs' || s === 'dhs' || s === 'dp' || s.indexOf('hotstar') !== -1 || s.indexOf('disney') !== -1)
            return 'hs';
        return 'nf';
    }
    function getProviderMeta(v) {
        return PROVIDER_META[canonicalOttId(v)] || PROVIDER_META.nf;
    }
    function dedupeProviderList(list) {
        var out = [];
        var seen = {};
        (Array.isArray(list) ? list : []).forEach(function (p) {
            if (!p)
                return;
            var rawId = p.id || p.value || p.ott || p.code || '';
            var rawName = p.name || p.title || p.label || '';
            var id = canonicalOttId(rawId || rawName);
            if (seen[id])
                return;
            seen[id] = true;
            var pm = getProviderMeta(id);
            var label = rawName && rawName.toLowerCase() !== id ? rawName : pm.name;
            out.push({ id: id, name: label, logo: pm.icon, remoteLogo: p.remoteLogo || p.logo || p.img || '' });
        });
        if (!out.length) {
            return ['nf', 'pv', 'hs'].map(function (id) {
                var pm = PROVIDER_META[id];
                return { id: id, name: pm.name, logo: pm.icon, remoteLogo: '' };
            });
        }
        return out;
    }
    function capitalizeFirstLetter(s) {
        var str = String(s == null ? '' : s);
        if (!str)
            return '';
        return str.replace(/^(\s*)(\S)/, function (_, sp, ch) { return sp + ch.toUpperCase(); });
    }
    function findAvatarDef(id) {
        var target = String(id || '').trim();
        for (var i = 0; i < PROFILE_AVATARS.length; i++) {
            if (PROFILE_AVATARS[i].id === target)
                return PROFILE_AVATARS[i];
        }
        return PROFILE_AVATARS[PROFILE_AVATARS.length - 1];
    }
    function renderBrandLogo(el) {
        if (!el)
            return;
        el.textContent = '';
        el.appendChild(h('img', { class: 'brand-mark', src: BRAND_MARK_SRC, alt: CONFIG.APP_NAME }));
    }
    function fillAvatarEl(el, profile, extraChild) {
        if (!el)
            return;
        var p = profile || {};
        var avDef = findAvatarDef(p.avatar);
        el.textContent = '';
        if (avDef && avDef.src) {
            el.style.background = '#121826';
            el.style.borderColor = '';
            el.appendChild(h('img', { class: 'avatar-img', src: avDef.src, alt: p.name || 'Profile avatar' }));
        }
        else {
            el.style.background = safeColor(p.color);
            el.style.borderColor = '';
            el.textContent = p.name ? firstGrapheme(capitalizeFirstLetter(p.name)) : '?';
        }
        if (extraChild)
            el.appendChild(extraChild);
    }
    function afterTwoFrames(fn) {
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(function () { return requestAnimationFrame(fn); });
        }
        else {
            setTimeout(fn, 0);
        }
    }
    function isTv4kWired() {
        return !!(typeof document !== 'undefined' && document.body && document.body.classList && document.body.classList.contains('tv-4k-wired'));
    }
    function scheduleAnimRaf(owner, key, fn) {
        if (!owner)
            return;
        if (owner[key] && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(owner[key]);
            owner[key] = null;
        }
        else if (owner[key] && typeof clearTimeout === 'function') {
            clearTimeout(owner[key]);
            owner[key] = null;
        }
        if (typeof requestAnimationFrame === 'function') {
            owner[key] = requestAnimationFrame(function () {
                owner[key] = null;
                fn();
            });
        }
        else {
            owner[key] = setTimeout(function () {
                owner[key] = null;
                fn();
            }, 0);
        }
    }
    function cancelAnimRaf(owner, key) {
        if (!owner || !owner[key])
            return;
        if (typeof cancelAnimationFrame === 'function')
            cancelAnimationFrame(owner[key]);
        else
            clearTimeout(owner[key]);
        owner[key] = null;
    }
    function animateClassOnce(el, cls, ms) {
        if (!el || !el.classList)
            return;
        var dur = ms || 260;
        clearTimeout(el.__animT);
        cancelAnimRaf(el, '__animRaf');
        if (el.classList.contains(cls)) {
            el.classList.remove(cls);
            scheduleAnimRaf(el, '__animRaf', function () {
                if (!el || !el.classList)
                    return;
                el.classList.add(cls);
                el.__animT = setTimeout(function () {
                    if (el && el.classList)
                        el.classList.remove(cls);
                }, dur);
            });
            return;
        }
        el.classList.add(cls);
        el.__animT = setTimeout(function () {
            if (el && el.classList)
                el.classList.remove(cls);
        }, dur);
    }
    function staggerMenuList(container, selector, maxItems, stepMs, baseDelayMs) {
        if (!container || !container.querySelectorAll)
            return;
        var cap = maxItems || 10;
        var step = Math.max(16, Math.round((stepMs || 52) * 0.6));
        var baseDelay = Math.round((baseDelayMs || 0) * 0.6);
        var items = selector ? container.querySelectorAll(selector) : container.children;
        var vscroll = container.closest ? container.closest('.vscroll') : null;
        clearTimeout(container.__staggerT);
        cancelAnimRaf(container, '__staggerRaf');
        if (vscroll && vscroll.classList && vscroll.scrollTop === 0) {
            vscroll.classList.add('stagger-locking');
        }
        var resetAny = false;
        for (var i = 0; i < items.length; i++) {
            var node = items[i];
            if (!node || !node.classList || !node.style)
                continue;
            if (node.classList.contains('menu-item-anim')) {
                resetAny = true;
                node.classList.remove('menu-item-anim');
            }
            if (node.style.webkitAnimationDelay)
                node.style.webkitAnimationDelay = '';
            if (node.style.animationDelay)
                node.style.animationDelay = '';
        }
        var applyStagger = function () {
            var animated = [];
            for (var j = 0; j < items.length && j < cap; j++) {
                var itemEl = items[j];
                if (!itemEl || !itemEl.classList || !itemEl.style)
                    continue;
                var d = (baseDelay + j * step) + 'ms';
                itemEl.style.webkitAnimationDelay = d;
                itemEl.style.animationDelay = d;
                itemEl.classList.add('menu-item-anim');
                animated.push(itemEl);
            }
            container.__staggerT = setTimeout(function () {
                if (vscroll && vscroll.classList)
                    vscroll.classList.remove('stagger-locking');
                for (var k = 0; k < animated.length; k++) {
                    var n = animated[k];
                    if (n && n.classList)
                        n.classList.remove('menu-item-anim');
                    if (n && n.style) {
                        n.style.webkitAnimationDelay = '';
                        n.style.animationDelay = '';
                    }
                }
            }, baseDelay + cap * step + 380);
        };
        if (resetAny) {
            scheduleAnimRaf(container, '__staggerRaf', applyStagger);
            return;
        }
        applyStagger();
    }
    function pulsePress(el) {
        if (!el || !el.classList)
            return;
        clearTimeout(el.__pressT);
        cancelAnimRaf(el, '__pressRaf');
        el.classList.remove('is-pressed');
        scheduleAnimRaf(el, '__pressRaf', function () {
            if (!el || !el.classList)
                return;
            el.classList.add('is-pressed');
            el.__pressT = setTimeout(function () {
                if (el && el.classList)
                    el.classList.remove('is-pressed');
            }, 100);
        });
    }
    function ensureLayerInit(layer) {
        if (!layer || layer._inited || typeof layer.init !== 'function')
            return;
        layer._inited = true;
        layer.init();
    }
    function moveLinearVertical(dir, root, selector, onFocusItem) {
        if (dir !== 'UP' && dir !== 'DOWN')
            return false;
        if (!root || typeof Nav === 'undefined')
            return false;
        var nodes = root.querySelectorAll(selector || '.focusable');
        var list = [];
        for (var i = 0; i < nodes.length; i++) {
            if (Nav.canFocus(nodes[i]))
                list.push(nodes[i]);
        }
        if (!list.length)
            return false;
        var idx = list.indexOf(Nav.focused);
        if (idx < 0) {
            Nav.focus(list[0]);
            if (onFocusItem)
                onFocusItem(list[0]);
            return true;
        }
        var nextIdx = dir === 'DOWN' ? idx + 1 : idx - 1;
        if (nextIdx < 0 || nextIdx >= list.length)
            return true;
        Nav.focus(list[nextIdx]);
        if (onFocusItem)
            onFocusItem(list[nextIdx]);
        return true;
    }
    var _preloadedAvatarUrls = {};
    var _preloadedAvatarImgs = [];
    function preloadProfileAvatars(profiles) {
        if (typeof Image === 'undefined' || !Array.isArray(profiles))
            return;
        profiles.forEach(function (p) {
            var def = p ? findAvatarDef(p.avatar) : null;
            if (!def || !def.src || _preloadedAvatarUrls[def.src])
                return;
            _preloadedAvatarUrls[def.src] = true;
            try {
                var im = new Image();
                try {
                    im.decoding = 'async';
                }
                catch (e0) { }
                _preloadedAvatarImgs.push(im);
                im.src = def.src;
            }
            catch (e) { }
        });
    }
    var _providerIconsPreloaded = false;
    function preloadProviderIcons() {
        if (_providerIconsPreloaded || typeof Image === 'undefined')
            return;
        _providerIconsPreloaded = true;
        ['nf', 'pv', 'hs'].forEach(function (id) {
            var pm = PROVIDER_META && PROVIDER_META[id];
            if (!pm || !pm.icon)
                return;
            try {
                var im = new Image();
                im.src = pm.icon;
            }
            catch (e) { }
        });
    }
    /* =====================================================================
     * Utilities
     * ===================================================================== */
    var $ = function (id) { return document.getElementById(id); };
    function h(tag, props, kids) {
        var el = document.createElement(tag);
        if (props)
            Object.keys(props).forEach(function (k) {
                var v = props[k];
                if (v == null || v === false)
                    return;
                if (k === 'class')
                    el.className = v;
                else if (k === 'text')
                    el.textContent = v;
                else if (k === 'html')
                    el.innerHTML = v; // static markup only
                else if (k === 'style')
                    el.style.cssText = v;
                else if (k.indexOf('on') === 0)
                    el.addEventListener(k.slice(2), v);
                else
                    el.setAttribute(k, v === true ? '' : v);
            });
        if (kids)
            kids.forEach(function (c) {
                if (c == null || c === false)
                    return;
                el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
            });
        return el;
    }
    var ICON_PATHS = {
        play: 'M8 5v14l11-7z',
        pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
        rew: 'M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z',
        fwd: 'M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z',
        back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
        check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
        plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
        info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
        warn: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
        edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
        search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
        bksp: 'M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-3 12.59L17.59 17 14 13.41 10.41 17 9 15.59 12.59 12 9 8.41 10.41 7 14 10.59 17.59 7 19 8.41 15.41 12 19 15.59z',
        trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
        cc: 'M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z',
        gear: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z'
    };
    var icon = function (name) { return '<svg viewBox="0 0 24 24"><path d="' + ICON_PATHS[name] + '"/></svg>'; };
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    function fmtTime(s) {
        if (!isFinite(s) || s < 0)
            s = 0;
        s = Math.floor(s);
        var hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
        return (hh ? hh + ':' + pad2(mm) : mm) + ':' + pad2(ss);
    }
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var cssUrl = function (u) { return 'url("' + String(u).replace(/["\\\n\r]/g, function (c) { return encodeURIComponent(c); }) + '")'; };
    var safeColor = function (c) { return (/^#[0-9a-f]{3,8}$/i.test(c) ? c : '#555'); };
    function parseDurationToSeconds(dur) {
        if (dur == null || dur === '')
            return 0;
        if (typeof dur === 'number')
            return isFinite(dur) ? Math.max(0, dur) : 0;
        var s = String(dur).trim();
        if (!s)
            return 0;
        if (/^\d+$/.test(s))
            return parseInt(s, 10);
        var total = 0;
        var matched = false;
        var hMatch = s.match(/(\d+)\s*(?:h|hr|hours?)/i);
        if (hMatch) {
            total += parseInt(hMatch[1], 10) * 3600;
            matched = true;
        }
        var mMatch = s.match(/(\d+)\s*(?:m|min|minutes?)/i);
        if (mMatch) {
            total += parseInt(mMatch[1], 10) * 60;
            matched = true;
        }
        var sMatch = s.match(/(\d+)\s*(?:s|sec|seconds?)/i);
        if (sMatch) {
            total += parseInt(sMatch[1], 10);
            matched = true;
        }
        if (matched && total > 0)
            return total;
        if (s.indexOf(':') > -1) {
            var parts = s.split(':').map(function (p) { return parseFloat(p) || 0; });
            if (parts.length === 3)
                return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
            if (parts.length === 2)
                return (parts[0] * 60) + parts[1];
        }
        var num = parseFloat(s);
        return (!isNaN(num) && isFinite(num)) ? Math.max(0, num) : 0;
    }
    function toSec(dur) { return parseDurationToSeconds(dur); }
    function extractNumber(val, defaultVal) {
        if (val == null)
            return defaultVal || 0;
        if (typeof val === 'number')
            return isFinite(val) ? val : (defaultVal || 0);
        var s = String(val).trim();
        var match = s.match(/\d+/);
        if (match) {
            var n = parseInt(match[0], 10);
            return isNaN(n) ? (defaultVal || 0) : n;
        }
        return defaultVal || 0;
    }
    if (typeof window !== 'undefined') {
        window.toSec = toSec;
        window.parseDurationToSeconds = parseDurationToSeconds;
        window.extractNumber = extractNumber;
    }
    function debounce(fn, ms) {
        var t = null;
        return function () { var a = arguments; clearTimeout(t); t = setTimeout(function () { return fn.apply(null, a); }, ms); };
    }
    function hashHue(s) {
        var x = 0;
        for (var i = 0; i < s.length; i++)
            x = (x * 31 + s.charCodeAt(i)) % 360;
        return x;
    }
    function fallbackGradient(item) {
        var hue = hashHue(item.title || item.id || '');
        return 'linear-gradient(135deg, hsl(' + hue + ',55%,30%), hsl(' + ((hue + 50) % 360) + ',60%,12%))';
    }
    function detectProvider(id, defaultOtt) {
        var s = String(id || '').trim();
        var fb = (defaultOtt || '').toLowerCase().trim();
        if (!s)
            return fb || 'nf';
        if (/^(?:126|127|177|100)\d{6,}/.test(s) || (s.length === 10 && /^\d+$/.test(s)))
            return 'hs';
        if (s.length > 15 || (s.charAt(0) === '0' && /[A-Z]/i.test(s)))
            return 'pv';
        if (fb)
            return fb;
        if (/^\d{6,9}$/.test(s))
            return 'nf';
        return 'nf';
    }
    function getEffectiveYear() {
        if (typeof NM !== 'undefined' && typeof NM.getSyncedYear === 'function') {
            var sy = NM.getSyncedYear();
            if (isFinite(sy) && sy >= 2020)
                return sy;
        }
        return (new Date()).getFullYear();
    }
    function isValidHttpTemplate(u) {
        return !!(u && typeof u === 'string' && /^https?:\/\//i.test(u.trim()));
    }
    function resolutionLabel(w, h) {
        w = Number(w) || 0;
        h = Number(h) || 0;
        if (!w && !h)
            return '';
        if (w >= 3800 || h >= 2100)
            return '2160p';
        if (w >= 2500 || h >= 1400)
            return '1440p';
        if (w >= 1900 || h >= 1060)
            return '1080p';
        if (h >= 800 && h <= 1059)
            return h + 'p';
        if (w >= 1260 || h >= 700)
            return '720p';
        if (w >= 840 || h >= 470)
            return '480p';
        if (w >= 630 || h >= 350)
            return '360p';
        return (h || w) + 'p';
    }
    function resolutionScore(w, h) {
        w = Number(w) || 0;
        h = Number(h) || 0;
        if (w >= 3800 || h >= 2100)
            return 2160;
        if (w >= 2500 || h >= 1400)
            return 1440;
        if (w >= 1900 || h >= 1060)
            return 1080;
        if (h >= 800 && h <= 1059)
            return h;
        if (w >= 1260 || h >= 700)
            return 720;
        if (w >= 840 || h >= 470)
            return 480;
        if (w >= 630 || h >= 350)
            return 360;
        return h || Math.round(w * 9 / 16);
    }
    var LANG_VARIANT_ORDER = { hi: 0, en: 1, pa: 2, ta: 3, te: 4, ml: 5, kn: 6 };
    function parseTitleLangVariant(rawTitle) {
        var t = String(rawTitle || '').trim();
        if (!t)
            return { baseTitle: '', langCode: '', langLabel: '', langTag: '' };
        var m = t.match(/^(.*?)\s*[\(\[]\s*(Tamil|Hindi|Telugu|Malayalam|Kannada|English|Bengali|Marathi|Punjabi|Gujarati|Spanish|Korean|Japanese|Tam|Hin|Tel|Mal|Kan|Eng)(?:\s*(?:Dubbed|Audio|Version|Cut|Extended(?:\s+Cut)?))?\s*[\)\]]\s*$/i);
        if (!m) {
            m = t.match(/^(.*?)\s*(?::|\-|–)\s*(Tamil|Hindi|Telugu|Malayalam|Kannada|English)(?:\s+(?:Extended\s+Cut|Cut|Dubbed|Version|Audio))?\s*$/i);
        }
        if (!m || !m[1] || !m[2]) {
            return { baseTitle: t, langCode: '', langLabel: '', langTag: '' };
        }
        var base = m[1].replace(/[:\-–\s]+$/, '').trim();
        var tag = m[2].trim();
        var code = typeof Lang !== 'undefined' && Lang.norm ? Lang.norm(tag) : tag.toLowerCase().slice(0, 2);
        var label = typeof Lang !== 'undefined' && Lang.label ? Lang.label(code) : tag;
        return { baseTitle: base || t, langCode: code, langLabel: label, langTag: tag };
    }
    function baseTitleKey(rawTitle) {
        var p = parseTitleLangVariant(rawTitle);
        return String(p.baseTitle || '').toLowerCase().replace(/[^a-z0-9\u0B80-\u0BFF]+/g, ' ').trim();
    }
    function isTamilAvailableData(d) {
        if (!d)
            return false;
        var title = String(d.title_name || d.title || d.t || d._rawTitle || '').trim();
        var langInfo = parseTitleLangVariant(title);
        var hasTamTrack = false;
        if (d.d_lang && Lang.norm(d.d_lang) === 'ta')
            hasTamTrack = true;
        var langArr = Array.isArray(d.lang) ? d.lang : (Array.isArray(d.languages) ? d.languages : []);
        for (var i = 0; i < langArr.length; i++) {
            var entry = langArr[i];
            var s = typeof entry === 'string' ? entry : (entry && (entry.l || entry.s || entry.name || entry.label || entry.title) || '');
            if (s && (Lang.norm(s) === 'ta' || /\btam\b|tamil/i.test(s))) {
                hasTamTrack = true;
                break;
            }
        }
        if (hasTamTrack)
            return true;
        if (langInfo.langCode)
            return langInfo.langCode === 'ta';
        if (d._isTamil)
            return true;
        if (/\btamil\b/i.test(title) || /\btamil\b/i.test(String(d.genre || d.category || '')))
            return true;
        return false;
    }
    function consolidateLanguageVariants(items) {
        if (!Array.isArray(items) || !items.length)
            return [];
        var groups = {};
        var out = [];
        items.forEach(function (it) {
            if (!it)
                return;
            var rawTitle = String(it._rawTitle || it.title || '').trim();
            var info = parseTitleLangVariant(rawTitle);
            if (!info.langCode || !info.baseTitle) {
                out.push({ kind: 'single', item: it });
                return;
            }
            var gKey = info.baseTitle.toLowerCase().replace(/\s+/g, ' ') + '|' + (it.type === 'series' ? 's' : 'm');
            if (!groups[gKey]) {
                groups[gKey] = { baseTitle: info.baseTitle, variants: [] };
                out.push({ kind: 'group', group: groups[gKey] });
            }
            groups[gKey].variants.push({
                item: it,
                rawTitle: rawTitle,
                langCode: info.langCode,
                langLabel: info.langLabel
            });
        });
        return out.map(function (entry) {
            if (entry.kind === 'single')
                return entry.item;
            var g = entry.group;
            var variants = g.variants.slice().sort(function (a, b) {
                var oA = LANG_VARIANT_ORDER[a.langCode] !== undefined ? LANG_VARIANT_ORDER[a.langCode] : 99;
                var oB = LANG_VARIANT_ORDER[b.langCode] !== undefined ? LANG_VARIANT_ORDER[b.langCode] : 99;
                return oA - oB;
            });
            var seenLang = {};
            var uniqueVariants = [];
            variants.forEach(function (v) {
                if (!v.item || !v.item.id || seenLang[v.langCode])
                    return;
                seenLang[v.langCode] = true;
                uniqueVariants.push(v);
            });
            if (!uniqueVariants.length)
                return g.variants[0].item;
            var best = uniqueVariants[0];
            var primary = Object.assign({}, best.item);
            primary._rawTitle = best.rawTitle;
            primary._activeLangCode = best.langCode;
            primary._activeLangLabel = best.langLabel;
            primary._isTamil = uniqueVariants.some(function (v) { return v.langCode === 'ta'; });
            if (uniqueVariants.length > 1) {
                primary.title = g.baseTitle;
                primary.languages = uniqueVariants.map(function (v) { return v.langLabel; });
                primary._langVariants = uniqueVariants.map(function (v) {
                    return {
                        id: v.item.id,
                        _ott: v.item._ott || primary._ott,
                        langCode: v.langCode,
                        langLabel: v.langLabel,
                        rawTitle: v.rawTitle,
                        title: g.baseTitle,
                        image: v.item.image,
                        backdrop: v.item.backdrop
                    };
                });
            }
            else if (best.langCode === 'ta' && (!Array.isArray(primary.languages) || !primary.languages.length)) {
                primary.languages = ['Tamil'];
            }
            return primary;
        });
    }
    function imageCandidates(item, useBackdrop) {
        if (!item)
            return [];
        var prov = detectProvider(item.id, (item && item._ott) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
        var rawPrimary = useBackdrop ? (item.backdrop || item.image) : (item.image || item.backdrop);
        var rawAlt = useBackdrop ? item.image : item.backdrop;
        var out = [];
        function pushUrl(u) {
            if (!u || typeof u !== 'string')
                return;
            u = u.trim();
            if (/^http:\/\//i.test(u) && !/^http:\/\/(?:localhost|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[0-1])\.)/i.test(u)) {
                u = u.replace(/^http:\/\//i, 'https://');
            }
            if (prov === 'pv')
                u = u.replace(/\/pv\/h\/341\//g, '/pv/341/');
            if (prov === 'nf')
                u = u.replace(/\/poster\/v\/341\//g, '/poster/v/');
            if (u && out.indexOf(u) === -1)
                out.push(u);
        }
        function normalizeCardUrl(u) {
            if (!u)
                return '';
            if (useBackdrop) {
                return u.replace(/\/hs\/[hv]\/(?:166|341)\//, '/hs/h/').replace(/\/pv\/h?\/341\//, '/pv/h/').replace(/\/poster\/341\//, '/poster/h/');
            }
            return u;
        }
        if (rawPrimary)
            pushUrl(normalizeCardUrl(rawPrimary));
        var sId = item.seriesId || (item._seriesObj && item._seriesObj.id) || item._series;
        var epId = item.id;
        if (epId) {
            if (item.type === 'series' || item.season || sId) {
                if (prov === 'hs') {
                    pushUrl('https://imgcdn.kim/hsepimg/' + epId + '.jpg');
                    if (sId)
                        pushUrl(useBackdrop ? ('https://imgcdn.kim/hs/h/' + sId + '.jpg') : ('https://imgcdn.kim/hs/h/341/' + sId + '.jpg'));
                }
                else if (prov === 'pv') {
                    pushUrl('https://imgcdn.kim/pvepimg/341/' + epId + '.jpg');
                    if (sId)
                        pushUrl(useBackdrop ? ('https://imgcdn.kim/pv/h/' + sId + '.jpg') : ('https://imgcdn.kim/pv/341/' + sId + '.jpg'));
                }
                else {
                    pushUrl('https://imgcdn.kim/epimg/341/' + epId + '.jpg');
                    if (sId)
                        pushUrl(useBackdrop ? ('https://imgcdn.kim/poster/h/' + sId + '.jpg') : ('https://imgcdn.kim/poster/341/' + sId + '.jpg'));
                }
            }
            if (prov === 'hs') {
                if (useBackdrop) {
                    pushUrl('https://imgcdn.kim/hs/h/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/hs/h/341/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/hs/v/341/' + epId + '.jpg');
                }
                else {
                    pushUrl('https://imgcdn.kim/hs/h/341/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/hs/v/341/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/hs/h/' + epId + '.jpg');
                }
            }
            else if (prov === 'pv') {
                if (useBackdrop) {
                    pushUrl('https://imgcdn.kim/pv/h/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/pv/341/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/pv/v/341/' + epId + '.jpg');
                }
                else {
                    pushUrl('https://imgcdn.kim/pv/341/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/pv/v/341/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/pv/h/' + epId + '.jpg');
                }
            }
            else {
                if (useBackdrop) {
                    pushUrl('https://imgcdn.kim/poster/h/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/poster/341/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/poster/v/' + epId + '.jpg');
                }
                else {
                    pushUrl('https://imgcdn.kim/poster/341/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/poster/h/' + epId + '.jpg');
                    pushUrl('https://imgcdn.kim/poster/v/' + epId + '.jpg');
                }
            }
        }
        if (rawAlt)
            pushUrl(rawAlt);
        if (out.length && typeof NM !== 'undefined' && typeof NM.proxyMediaUrl === 'function') {
            var px1 = NM.proxyMediaUrl(out[0], item._imgRef);
            if (px1 && out.indexOf(px1) === -1)
                out.push(px1);
            if (out.length > 1) {
                var px2 = NM.proxyMediaUrl(out[1], item._imgRef);
                if (px2 && out.indexOf(px2) === -1)
                    out.push(px2);
            }
        }
        return out;
    }
    var HERO_LOADED_CACHE = Object.create(null);
    var HERO_LOADED_KEYS = [];
    var RowMediaLoader = {
        rows: [],
        idleTimer: null,
        reset: function () {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
            this.rows = [];
        },
        pause: function () {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
        },
        registerRow: function (rowEl) {
            if (!rowEl)
                return;
            if (this.rows.indexOf(rowEl) === -1)
                this.rows.push(rowEl);
        },
        activateRow: function (rowEl) {
            if (!rowEl || rowEl._mediaActivated)
                return;
            rowEl._mediaActivated = true;
            var pending = rowEl._pendingMedia;
            if (Array.isArray(pending)) {
                pending.forEach(function (fn) { try {
                    fn();
                }
                catch (e) { } });
                rowEl._pendingMedia = null;
            }
        },
        activateAround: function (activeIdx) {
            var self = this;
            var preload = (typeof TvDevice !== 'undefined' && typeof TvDevice.getUiProfile === 'function')
                ? TvDevice.getUiProfile().activePreloadRows
                : 1;
            var start = Math.max(0, (activeIdx || 0) - 1);
            var end = Math.min(this.rows.length - 1, (activeIdx || 0) + preload);
            for (var i = start; i <= end; i++) {
                self.activateRow(self.rows[i]);
            }
        },
        scheduleIdleSweep: function (delayMs) {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
            var self = this;
            var idx = 0;
            var maxIdleRows = Math.min(this.rows.length, 8);
            var stepMs = (typeof TvDevice !== 'undefined' && typeof TvDevice.getUiProfile === 'function')
                ? TvDevice.getUiProfile().idleSweepMs
                : 950;
            function step() {
                if ((typeof Nav !== 'undefined' && ((typeof Nav.isBusy === 'function' && Nav.isBusy(650)) ||
                    (typeof Player !== 'undefined' && Nav.has(Player)) ||
                    (typeof Home !== 'undefined' && (Home._entering || Home._bgPaused || Nav.top() !== Home))))) {
                    self.idleTimer = setTimeout(step, 900);
                    return;
                }
                while (idx < maxIdleRows && self.rows[idx]._mediaActivated)
                    idx++;
                if (idx >= maxIdleRows)
                    return;
                self.activateRow(self.rows[idx++]);
                self.idleTimer = setTimeout(step, stepMs);
            }
            this.idleTimer = setTimeout(step, delayMs || 700);
        }
    };
    function attachCardMedia(containerEl, item, useBackdrop, opts) {
        if (!containerEl || !item)
            return;
        var ownerEl = (opts && opts.ownerCard) ? opts.ownerCard : containerEl;
        containerEl.style.backgroundImage = fallbackGradient(item);
        containerEl._loadedImgSrc = '';
        if (ownerEl && ownerEl !== containerEl)
            ownerEl._loadedImgSrc = '';
        var prev = containerEl.querySelector('.card-img');
        if (prev && prev.parentNode)
            prev.parentNode.removeChild(prev);
        var urls = imageCandidates(item, useBackdrop);
        if (!urls.length)
            return;
        var idx = 0;
        var started = false;
        var img = document.createElement('img');
        img.className = 'card-img';
        img.alt = '';
        try {
            img.loading = 'eager';
        }
        catch (e0) { }
        try {
            img.decoding = 'async';
        }
        catch (e1) { }
        try {
            img.referrerPolicy = 'no-referrer';
        }
        catch (e2) { }
        img.addEventListener('load', function () {
            var loadedSrc = img.currentSrc || img.src || urls[idx] || '';
            containerEl._loadedImgSrc = loadedSrc;
            if (ownerEl && ownerEl !== containerEl)
                ownerEl._loadedImgSrc = loadedSrc;
            img.classList.add('loaded');
            if (typeof Home !== 'undefined' && Home.hero && Home.hero.id === item.id && ownerEl && ownerEl.classList && ownerEl.classList.contains('focused')) {
                var bg = $('hero-bg');
                var bgImg = bg && bg._bgImgEl;
                if (bg && !bg._hasHiRes && (!bgImg || !bgImg.getAttribute('src') || bgImg.style.opacity !== '1')) {
                    bg.style.backgroundImage = cssUrl(loadedSrc) + ', ' + fallbackGradient(item);
                }
            }
        });
        img.addEventListener('error', function () {
            idx++;
            if (idx < urls.length) {
                img.src = urls[idx];
            }
            else if (img.parentNode) {
                img.parentNode.removeChild(img);
            }
        });
        containerEl.insertBefore(img, containerEl.firstChild);
        function startLoad() {
            if (started)
                return;
            started = true;
            img.src = urls[0];
            if (img.complete && img.naturalWidth > 0) {
                var doneSrc = img.currentSrc || img.src || urls[0];
                containerEl._loadedImgSrc = doneSrc;
                if (ownerEl && ownerEl !== containerEl)
                    ownerEl._loadedImgSrc = doneSrc;
                img.classList.add('loaded');
            }
        }
        containerEl._activateMedia = startLoad;
        if (opts && opts.defer && opts.rowEl) {
            opts.rowEl._pendingMedia = opts.rowEl._pendingMedia || [];
            opts.rowEl._pendingMedia.push(startLoad);
        }
        else {
            startLoad();
        }
    }
    function ensureBackdropImgEl(el) {
        var img = el._bgImgEl;
        if (!img || img.parentNode !== el) {
            img = el.querySelector ? el.querySelector('.hero-bg-img') : null;
            if (!img) {
                img = document.createElement('img');
                img.className = 'hero-bg-img';
                img.alt = '';
                try {
                    img.setAttribute('aria-hidden', 'true');
                }
                catch (e) { }
                try {
                    img.decoding = 'async';
                }
                catch (e2) { }
                el.insertBefore(img, el.firstChild || null);
            }
            el._bgImgEl = img;
        }
        return img;
    }
    function setBackdropImage(el, item, instantUrl) {
        if (!el)
            return;
        var urls = imageCandidates(item, true);
        if (instantUrl && urls.indexOf(instantUrl) === -1)
            urls.unshift(instantUrl);
        var itemKey = (item && item.id != null) ? String(item.id) : '';
        var primaryUrl = urls[0] || '';
        if (itemKey && el._bgItemId === itemKey && el._bgPrimarySrc === primaryUrl && el._hasHiRes) {
            return;
        }
        el._bgItemId = itemKey;
        el._bgPrimarySrc = primaryUrl;
        var seq = (el._bgSeq || 0) + 1;
        el._bgSeq = seq;
        el._hasHiRes = false;
        var imgEl = ensureBackdropImgEl(el);
        var hasExistingImg = !!(imgEl.getAttribute('src') && imgEl.style.opacity !== '0');
        if (!hasExistingImg) {
            el.style.backgroundImage = fallbackGradient(item || {});
        }
        for (var c = 0; c < urls.length; c++) {
            if (HERO_LOADED_CACHE[urls[c]]) {
                el._hasHiRes = true;
                if (imgEl.getAttribute('src') !== urls[c])
                    imgEl.src = urls[c];
                imgEl.style.opacity = '1';
                return;
            }
        }
        if (instantUrl && !hasExistingImg) {
            if (imgEl.getAttribute('src') !== instantUrl)
                imgEl.src = instantUrl;
            imgEl.style.opacity = '1';
        }
        if (!urls.length) {
            el.style.backgroundImage = fallbackGradient(item || {});
            imgEl.style.opacity = '0';
            try {
                imgEl.removeAttribute('src');
            }
            catch (e0) { }
            return;
        }
        if (typeof Image === 'undefined') {
            imgEl.src = urls[0];
            imgEl.style.opacity = '1';
            return;
        }
        var idx = 0;
        function tryNext() {
            if (el._bgSeq !== seq)
                return;
            if (idx >= urls.length) {
                el.style.backgroundImage = fallbackGradient(item || {});
                imgEl.style.opacity = '0';
                return;
            }
            var src = urls[idx++];
            var loader = new Image();
            try {
                loader.decoding = 'async';
            }
            catch (e0) { }
            try {
                loader.referrerPolicy = 'no-referrer';
            }
            catch (e) { }
            var applyDecoded = function () {
                HERO_LOADED_CACHE[src] = true;
                HERO_LOADED_KEYS.push(src);
                if (HERO_LOADED_KEYS.length > 50)
                    delete HERO_LOADED_CACHE[HERO_LOADED_KEYS.shift()];
                if (el._bgSeq !== seq)
                    return;
                el._hasHiRes = true;
                if (imgEl.getAttribute('src') !== src)
                    imgEl.src = src;
                imgEl.style.opacity = '1';
            };
            loader.onload = function () {
                if (el._bgSeq !== seq)
                    return;
                if (typeof loader.decode === 'function') {
                    loader.decode().then(applyDecoded, applyDecoded);
                }
                else {
                    applyDecoded();
                }
            };
            loader.onerror = tryNext;
            loader.src = src;
        }
        tryNext();
    }
    // First user-perceived character, keeping Indic vowel signs / virama attached.
    function firstGrapheme(s) {
        var m = String(s || '').trim().match(/^[\s\S][̀-ͯऀ-ःऺ-ॏঁ-ঃ়-্ஂா-்ௗఀ-ఄా-ౖಁ-ಃ಼-ೖഀ-ഃാ-്‌‍]*/);
        return m ? m[0].toUpperCase() : '?';
    }
    function fetchWithTimeout(url, opts, ms) {
        opts = opts || {};
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        if (ctrl)
            opts.signal = ctrl.signal;
        return new Promise(function (resolve, reject) {
            var t = setTimeout(function () { if (ctrl)
                ctrl.abort(); reject(new Error('Request timed out')); }, ms);
            fetch(url, opts).then(function (r) { clearTimeout(t); resolve(r); }, function (e) { clearTimeout(t); reject(e); });
        });
    }
    // Fit the fixed 1920×1080 stage to whatever viewport the TV gives us (720p, 1080p, 4K).
    var Screen = {
        scale: 1,
        fit: function () {
            var w = window.innerWidth || document.documentElement.clientWidth || 1920;
            var hgt = window.innerHeight || document.documentElement.clientHeight || 1080;
            var s = Math.min(w / 1920, hgt / 1080);
            var st = $('app').style;
            st.webkitTransform = st.transform = 'scale(' + s + ')';
            st.left = Math.round((w - 1920 * s) / 2) + 'px';
            st.top = Math.round((hgt - 1080 * s) / 2) + 'px';
            this.scale = s;
        }
    };
    // ES5-safe synthetic 'input' event (no Event constructor on older engines).
    function fireInput(el) {
        var ev = document.createEvent('Event');
        ev.initEvent('input', true, true);
        el.dispatchEvent(ev);
    }
    // hls.js is bundled in js/; fall back to the CDN only if the local copy is missing.
    var hlsLoading = null;
    function ensureHls() {
        if (window.Hls)
            return Promise.resolve(window.Hls);
        if (!hlsLoading) {
            hlsLoading = new Promise(function (resolve) {
                var s = document.createElement('script');
                s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js';
                s.onload = function () { return resolve(window.Hls || null); };
                s.onerror = function () { hlsLoading = null; resolve(null); };
                document.head.appendChild(s);
            });
        }
        return hlsLoading;
    }
    var UI = {
        toastTimer: null,
        _toastRaf: null,
        toast: function (msg, kind) {
            var el = $('toast');
            el.textContent = '';
            el.appendChild(h('span', { class: 'toast-badge', html: icon((kind === 'error' || kind === 'warn') ? 'warn' : 'info') }));
            el.appendChild(h('span', { class: 'toast-msg', text: String(msg == null ? '' : msg) }));
            el.className = kind === 'error' ? 'error' : (kind === 'warn' ? 'warn' : '');
            clearTimeout(this.toastTimer);
            var self = this;
            scheduleAnimRaf(this, '_toastRaf', function () {
                if (!el || !el.classList)
                    return;
                el.classList.add('show');
                self.toastTimer = setTimeout(function () { el.className = ''; }, 4200);
            });
        },
        loading: function (on, text, ottId) {
            $('loading-text').textContent = text || 'Loading…';
            var brandBox = $('loading-brand');
            if (brandBox) {
                brandBox.textContent = '';
                if (ottId) {
                    var pm = getProviderMeta(ottId);
                    brandBox.className = 'load-brand is-provider';
                    brandBox.appendChild(h('img', { class: 'ott-load-icon', src: pm.icon, alt: pm.name }));
                }
                else {
                    brandBox.className = 'load-brand';
                    brandBox.appendChild(h('img', { class: 'brand-mark', src: BRAND_MARK_SRC, alt: CONFIG.APP_NAME }));
                }
            }
            $('loading').classList.toggle('show', !!on);
        }
    };
    /* =====================================================================
     * Languages + fallback engine
     * ===================================================================== */
    var LANGS = [
        ['en', 'English', ['eng']], ['ta', 'Tamil', ['tam', 'தமிழ்']], ['hi', 'Hindi', ['hin', 'हिन्दी']],
        ['te', 'Telugu', ['tel']], ['ml', 'Malayalam', ['mal']], ['kn', 'Kannada', ['kan']],
        ['bn', 'Bengali', ['ben', 'bangla']], ['mr', 'Marathi', ['mar']], ['es', 'Spanish', ['spa', 'español', 'espanol', 'castellano']],
        ['fr', 'French', ['fra', 'fre', 'français', 'francais']], ['de', 'German', ['deu', 'ger', 'deutsch']],
        ['it', 'Italian', ['ita', 'italiano']], ['pt', 'Portuguese', ['por', 'português']], ['ru', 'Russian', ['rus']],
        ['ja', 'Japanese', ['jpn', '日本語']], ['ko', 'Korean', ['kor', '한국어']], ['zh', 'Chinese', ['zho', 'chi', 'mandarin', '中文']],
        ['ar', 'Arabic', ['ara']]
    ];
    var Lang = (function () {
        var alias = {};
        LANGS.forEach(function (_a) {
            var _b = __read(_a, 3), code = _b[0], name = _b[1], al = _b[2];
            alias[code] = code;
            alias[name.toLowerCase()] = code;
            al.forEach(function (a) { alias[a.toLowerCase()] = code; });
        });
        function norm(s) {
            if (!s)
                return '';
            s = String(s).trim().toLowerCase();
            if (alias[s])
                return alias[s];
            var base = s.split(/[-_\s(]/)[0];
            if (alias[base])
                return alias[base];
            return /^[a-z]{2,3}$/.test(base) ? base : '';
        }
        function fromName(n) {
            var e_1, _a, e_2, _b;
            if (!n)
                return '';
            var s = String(n).toLowerCase();
            try {
                for (var LANGS_1 = __values(LANGS), LANGS_1_1 = LANGS_1.next(); !LANGS_1_1.done; LANGS_1_1 = LANGS_1.next()) {
                    var _c = __read(LANGS_1_1.value, 3), code = _c[0], name = _c[1], al = _c[2];
                    if (s.indexOf(name.toLowerCase()) > -1)
                        return code;
                    try {
                        for (var al_1 = (e_2 = void 0, __values(al)), al_1_1 = al_1.next(); !al_1_1.done; al_1_1 = al_1.next()) {
                            var a = al_1_1.value;
                            if (a.length > 3 && s.indexOf(a.toLowerCase()) > -1)
                                return code;
                        }
                    }
                    catch (e_2_1) { e_2 = { error: e_2_1 }; }
                    finally {
                        try {
                            if (al_1_1 && !al_1_1.done && (_b = al_1.return)) _b.call(al_1);
                        }
                        finally { if (e_2) throw e_2.error; }
                    }
                }
            }
            catch (e_1_1) { e_1 = { error: e_1_1 }; }
            finally {
                try {
                    if (LANGS_1_1 && !LANGS_1_1.done && (_a = LANGS_1.return)) _a.call(LANGS_1);
                }
                finally { if (e_1) throw e_1.error; }
            }
            return '';
        }
        // Works for hls.js tracks ({lang,name}), native tracks ({language,label}) and API tracks.
        function ofTrack(t) {
            return norm(t.lang || t.language) || fromName(t.name || t.label) || norm(t.name || t.label);
        }
        function label(code) {
            var l = LANGS.find(function (x) { return x[0] === code; });
            return l ? l[1] : (code ? code.toUpperCase() : 'Unknown');
        }
        /**
         * Preferred language ➔ English ➔ Punjabi ➔ manifest DEFAULT ➔ first.
         * tracks: [{ code, isDefault }]  →  { index, matched }
         */
        function pick(tracks, preferred) {
            if (!tracks.length)
                return { index: -1, matched: 'none' };
            var order = [];
            [preferred, 'en', 'pa'].forEach(function (code) {
                if (code && order.indexOf(code) === -1)
                    order.push(code);
            });
            for (var k = 0; k < order.length; k++) {
                var i = tracks.findIndex(function (t) { return t.code === order[k]; });
                if (i > -1)
                    return { index: i, matched: k === 0 ? 'preferred' : (order[k] === 'en' ? 'english' : 'punjabi') };
            }
            var d = tracks.findIndex(function (t) { return t.isDefault; });
            return { index: d > -1 ? d : 0, matched: 'first' };
        }
        function chainText(code) {
            if (code === 'off')
                return 'Off';
            var order = [];
            [code, 'en', 'pa'].forEach(function (lang) {
                if (lang && order.indexOf(lang) === -1)
                    order.push(lang);
            });
            return order.map(label).join(' → ') + ' → first available';
        }
        return { norm: norm, fromName: fromName, ofTrack: ofTrack, label: label, pick: pick, chainText: chainText };
    })();
    /* =====================================================================
     * Persistence: profiles + per-profile settings
     * ===================================================================== */
    function mergeSettings(s) {
        var d = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
        if (s && typeof s === 'object') {
            Object.keys(d).forEach(function (k) {
                if (k === 'sub')
                    Object.assign(d.sub, s.sub || {});
                else if (s[k] !== undefined)
                    d[k] = s[k];
            });
        }
        return d;
    }
    var Store = {
        data: { profiles: [], lastProfileId: null },
        profile: null,
        guest: null,
        load: function () {
            var _this = this;
            try {
                var raw = localStorage.getItem(CONFIG.STORE_KEY);
                if (raw) {
                    var d = JSON.parse(raw);
                    if (d && Array.isArray(d.profiles))
                        this.data = d;
                }
            }
            catch (e) { /* storage unavailable or corrupt: start fresh */ }
            this.data.profiles.forEach(function (p) {
                p.name = capitalizeFirstLetter(p.name || 'Profile');
                p.settings = mergeSettings(p.settings);
                p.color = safeColor(p.color);
                p.avatar = findAvatarDef(p.avatar).id;
            });
            this.guest = mergeSettings();
            var curP = this.profile || (this.data.lastProfileId && this.data.profiles.find(function (x) { return x.id === _this.data.lastProfileId; }));
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.setActiveProfile === 'function') {
                NM.storage.setActiveProfile(curP ? curP.id : 'guest');
            }
        },
        save: function () { try {
            localStorage.setItem(CONFIG.STORE_KEY, JSON.stringify(this.data));
        }
        catch (e) { } },
        settings: function () {
            if (this.profile && this.profile.settings)
                return this.profile.settings;
            if (!this.guest)
                this.guest = mergeSettings();
            return this.guest;
        },
        setActive: function (p) {
            this.profile = p;
            this.data.lastProfileId = p ? p.id : null;
            this.save();
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.setActiveProfile === 'function') {
                NM.storage.setActiveProfile(p ? p.id : 'guest');
            }
        },
        addProfile: function (name, color, avatar) {
            var cleanName = capitalizeFirstLetter(String(name || '').trim()).slice(0, 16) || 'User';
            var p = {
                id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
                name: cleanName,
                color: safeColor(color),
                avatar: findAvatarDef(avatar).id,
                settings: mergeSettings()
            };
            this.data.profiles.push(p);
            this.save();
            return p;
        },
        removeProfile: function (p) {
            if (!p)
                return;
            var pid = p.id;
            var wasActive = this.profile && this.profile.id === pid;
            if (pid && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.clearProfile === 'function') {
                NM.storage.clearProfile(pid);
            }
            this.data.profiles = this.data.profiles.filter(function (x) { return x.id !== pid; });
            if (wasActive) {
                this.profile = null;
                if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.setActiveProfile === 'function') {
                    NM.storage.setActiveProfile('guest');
                }
            }
            if (this.data.lastProfileId === pid)
                this.data.lastProfileId = null;
            this.save();
            if (typeof Home !== 'undefined' && typeof Home.refreshContinueWatching === 'function') {
                try {
                    Home.refreshContinueWatching();
                }
                catch (e) { }
            }
        }
    };
    var Settings = {
        get: function (k) {
            var s = Store.settings();
            return k.indexOf('sub.') === 0 ? s.sub[k.slice(4)] : s[k];
        },
        set: function (k, v) {
            var s = Store.settings();
            if (k.indexOf('sub.') === 0)
                s.sub[k.slice(4)] = v;
            else
                s[k] = v;
            Store.save();
            App.onSettingsChanged(k);
        },
        resetSub: function () {
            Store.settings().sub = JSON.parse(JSON.stringify(DEFAULT_SETTINGS.sub));
            Store.save();
            App.onSettingsChanged('sub');
        }
    };
    // Injects a stylesheet instead of CSS variables (unsupported on older Tizen engines).
    var SubStyle = {
        el: null,
        apply: function () {
            var s = Store.settings().sub;
            var size = SUB_SIZES[s.size] || 50;
            var decl = 'color:' + (SUB_COLORS[s.color] || '#fff') + ';' +
                'background:' + (s.bg ? 'rgba(0,0,0,' + s.bgOpacity + ')' : 'transparent') + ';' +
                'text-shadow:' + (s.bg ? 'none' : '0 0 4px #000, 0 0 8px #000, 2px 2px 2px #000, -2px -2px 2px #000') + ';';
            if (!this.el) {
                this.el = document.createElement('style');
                document.head.appendChild(this.el);
            }
            this.el.textContent =
                '#subs .sub-text{font-size:' + size + 'px;' + decl + '}' +
                    '.sub-preview .sub-text{font-size:' + Math.round(size * 0.72) + 'px;' + decl + '}';
            this.size = size;
        }
    };
    /* =====================================================================
     * TvDevice: Tizen / Samsung Smart TV UA metadata, codec probe & wake lock
     * ===================================================================== */
    var TvDevice = {
        info: null,
        caps: null,
        _wakeLock: null,
        _keepAlive: false,
        parseDeviceUA: function (uaString) {
            var ua = String(uaString != null ? uaString : ((typeof navigator !== 'undefined' && navigator.userAgent) || ''));
            var tzM = ua.match(/Tizen\s+([\d.]+)/i);
            var chM = ua.match(/Chrome\/([\d.]+)/i) || ua.match(/(\d+\.\d+\.\d+\.\d+)\/[\d.]+\s+TV\s+Safari/i);
            var devM = ua.match(/,\s*(_TV_[^\s/)]+)\/([^\s(]+)\s*\(\s*([^,)]+)\s*,\s*([^,)]+)\s*,\s*([^)]+)\s*\)/i);
            var chipsetToken = devM ? devM[1].trim() : '';
            var chipset = chipsetToken ? chipsetToken.replace(/^_TV_/i, '') : '';
            var firmware = devM ? devM[2].trim() : '';
            var brand = devM ? devM[3].trim() : (/SMART-TV|Tizen/i.test(ua) ? 'Samsung' : '');
            var model = devM ? devM[4].trim() : '';
            var conn = devM ? devM[5].trim() : '';
            var isCobaltSpoof = /\b(Cobalt|Starboard)\b/i.test(ua);
            var isWired = /wired|ethernet/i.test(conn);
            if (!conn && typeof navigator !== 'undefined' && navigator.connection && navigator.connection.type) {
                conn = navigator.connection.type === 'ethernet' ? 'Wired' : navigator.connection.type;
                if (navigator.connection.type === 'ethernet')
                    isWired = true;
            }
            var scrW = (typeof screen !== 'undefined' && screen.width) ? screen.width : 0;
            var scrH = (typeof screen !== 'undefined' && screen.height) ? screen.height : 0;
            var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1;
            var is4K = !!(model && /^(?:[UQ][A-Z]?\d{2,3}[A-Z]{0,2}[UQ]\d|UA\d{2,3}UE\d+|S\d{2,3}[ABCDFS])/i.test(model)) ||
                Math.max(scrW, scrH) >= 3840 || (Math.max(scrW, scrH) * dpr >= 3840);
            return {
                ua: ua,
                isTizen: !!tzM,
                tizenVersion: tzM ? tzM[1] : '',
                chromeVersion: chM ? chM[1] : '',
                isCobaltSpoof: isCobaltSpoof,
                isDeviceUA: !!devM,
                chipsetToken: chipsetToken,
                chipset: chipset,
                firmware: firmware,
                brand: brand,
                model: model,
                connectionType: conn,
                isWired: isWired,
                is4K: is4K
            };
        },
        probeCapabilities: function () {
            var mse = typeof MediaSource !== 'undefined' && typeof MediaSource.isTypeSupported === 'function';
            function can(mime) {
                if (!mse)
                    return false;
                try {
                    return !!MediaSource.isTypeSupported(mime);
                }
                catch (e) {
                    return false;
                }
            }
            var hdr = false;
            try {
                if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
                    hdr = !!(window.matchMedia('(dynamic-range: high)').matches || window.matchMedia('(color-gamut: p3)').matches);
                }
            }
            catch (e) { }
            return {
                mse: mse,
                h264: can('video/mp4; codecs="avc1.640028, mp4a.40.2"') || can('video/mp4; codecs="avc1.4d401e, mp4a.40.2"'),
                hevc: can('video/mp4; codecs="hvc1.1.6.L120.90"') || can('video/mp4; codecs="hev1.1.6.L120.90"') || can('video/mp4; codecs="hvc1.2.4.L123.B0"'),
                vp9: can('video/webm; codecs="vp9"'),
                av1: can('video/mp4; codecs="av01.0.08M.08"'),
                eac3: can('audio/mp4; codecs="ec-3"'),
                ac3: can('audio/mp4; codecs="ac-3"'),
                hdr: hdr,
                colorDepth: (typeof screen !== 'undefined' && screen.colorDepth) ? screen.colorDepth : 24,
                cores: (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) ? navigator.hardwareConcurrency : 0,
                wakeLockApi: !!(typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function')
            };
        },
        applyPlatformClasses: function () {
            if (typeof document === 'undefined' || !document.body || !document.body.classList)
                return;
            if (this.isModernEngine())
                document.body.classList.add('tv-modern');
            if (this.isEmbeddedTv())
                document.body.classList.add('tv-embedded');
            document.body.classList.toggle('tv-4k-wired', this.is4KWiredTv());
        },
        initLight: function () {
            if (!this.info)
                this.info = this.parseDeviceUA();
            this.applyPlatformClasses();
            return this.info;
        },
        initDeep: function () {
            this.ensure();
            this.applyPlatformClasses();
            this.refreshTizenInfo();
            this.updateBadges();
            return this.info;
        },
        init: function () {
            return this.initDeep();
        },
        ensureInfo: function () {
            if (!this.info)
                this.info = this.parseDeviceUA();
            return this.info;
        },
        ensure: function () {
            this.ensureInfo();
            if (!this.caps)
                this.caps = this.probeCapabilities();
            return this.info;
        },
        isModernEngine: function () {
            var inf = this.ensureInfo();
            return (parseFloat(inf.chromeVersion) >= 90) || (parseFloat(inf.tizenVersion) >= 8);
        },
        isEmbeddedTv: function () {
            var inf = this.ensureInfo();
            return !!(inf.isTizen || inf.isCobaltSpoof || inf.isDeviceUA);
        },
        isWired: function () {
            var inf = this.ensureInfo();
            return !!inf.isWired;
        },
        is4KWiredTv: function () {
            var inf = this.ensureInfo();
            return !!(inf.isTizen && inf.is4K && inf.isWired);
        },
        getUiProfile: function () {
            var wired = this.isWired();
            var modern = this.isModernEngine();
            var embeddedTv = this.isEmbeddedTv();
            var tv4kWired = this.is4KWiredTv();
            return {
                modern: modern,
                wired: wired,
                embeddedTv: embeddedTv,
                tv4kWired: tv4kWired,
                heroBackdropDelayMs: 300,
                idleSweepMs: (tv4kWired || embeddedTv) ? 950 : (wired ? 650 : 800),
                hydratorConcurrency: (tv4kWired || embeddedTv) ? 1 : (wired ? 2 : 1),
                activePreloadRows: (modern && wired && !embeddedTv) ? 2 : 1
            };
        },
        getStreamingProfile: function () {
            var inf = this.ensureInfo();
            var wired = !!inf.isWired;
            var embeddedTv = !!(inf.isTizen || inf.isCobaltSpoof);
            return {
                wired: wired,
                embeddedTv: embeddedTv,
                is4K: !!inf.is4K,
                abrEwmaDefaultEstimate: wired ? (embeddedTv ? 6000000 : 10000000) : (embeddedTv ? 3500000 : 5000000),
                backBufferLength: embeddedTv ? 8 : 15,
                maxBufferLength: embeddedTv ? (wired ? 22 : 16) : (wired ? 30 : 22),
                maxMaxBufferLength: embeddedTv ? (wired ? 36 : 28) : (wired ? 60 : 45),
                maxBufferSize: embeddedTv ? (wired ? 22000000 : 16000000) : (wired ? 40000000 : 25000000)
            };
        },
        codecRank: function (videoCodec) {
            if (!videoCodec)
                return 0;
            this.ensure();
            var c = String(videoCodec).toLowerCase();
            var caps = this.caps || {};
            if (c.indexOf('hvc1') > -1 || c.indexOf('hev1') > -1)
                return caps.hevc ? 3 : -1;
            if (c.indexOf('av01') > -1)
                return caps.av1 ? 3 : -1;
            if (c.indexOf('vp9') > -1 || c.indexOf('vp09') > -1)
                return caps.vp9 ? 2 : -1;
            if (c.indexOf('avc1') > -1)
                return caps.h264 !== false ? 2 : -1;
            return 0;
        },
        codecListText: function () {
            this.ensure();
            var c = this.caps || {};
            var out = [];
            if (c.hevc)
                out.push('HEVC');
            if (c.h264)
                out.push('H.264');
            if (c.vp9)
                out.push('VP9');
            if (c.av1)
                out.push('AV1');
            if (c.hdr)
                out.push('HDR');
            if (c.eac3)
                out.push('DD+');
            return out.length ? out.join(' · ') : 'Standard H.264';
        },
        shortLabel: function () {
            var inf = this.ensureInfo();
            if (inf.isCobaltSpoof)
                return 'Cobalt UA Spoof (Switch Recommended)';
            if (inf.model) {
                var parts = [inf.model];
                if (inf.is4K)
                    parts.push('4K');
                if (inf.connectionType)
                    parts.push(inf.connectionType);
                return parts.join(' · ');
            }
            if (inf.isTizen) {
                return 'Tizen ' + (inf.tizenVersion || 'TV') + (inf.connectionType ? ' · ' + inf.connectionType : '');
            }
            return '';
        },
        summaryText: function () {
            if (this._summaryCache)
                return this._summaryCache;
            var inf = this.ensure();
            var modelLabel = inf.model ? ((inf.brand ? inf.brand + ' ' : '') + inf.model + (inf.is4K ? ' (4K UHD)' : '')) : (inf.isTizen ? 'Samsung Tizen TV' : 'Browser / Desktop');
            var engineLabel = (inf.isTizen ? 'Tizen ' + (inf.tizenVersion || '?') : 'Web') + (inf.chromeVersion ? ' · Chromium ' + inf.chromeVersion : '');
            var connLabel = inf.isWired ? 'Wired Ethernet (High-Speed ABR)' : (inf.connectionType || 'Standard Adaptive');
            if (inf.isCobaltSpoof)
                engineLabel += ' [Cobalt UA Spoof Active]';
            this._summaryCache = {
                model: modelLabel,
                engine: engineLabel,
                firmware: inf.firmware || (inf.chipset ? inf.chipset : '—'),
                connection: connLabel,
                codecs: this.codecListText()
            };
            return this._summaryCache;
        },
        refreshTizenInfo: function () {
            var self = this;
            try {
                if (typeof tizen === 'undefined' || !tizen.systeminfo || typeof tizen.systeminfo.getPropertyValue !== 'function')
                    return;
                tizen.systeminfo.getPropertyValue('BUILD', function (b) {
                    if (!b || !self.info)
                        return;
                    if (!self.info.model && b.model)
                        self.info.model = b.model;
                    if (!self.info.brand && b.manufacturer)
                        self.info.brand = b.manufacturer;
                    if (!self.info.firmware && b.buildVersion)
                        self.info.firmware = b.buildVersion;
                    if (!self.info.is4K && self.info.model && /^(?:[UQ][A-Z]?\d{2,3}[A-Z]{0,2}[UQ]\d|S\d{2,3}[ABCDFS])/i.test(self.info.model)) {
                        self.info.is4K = true;
                    }
                    self._summaryCache = null;
                    self.updateBadges();
                }, function () { });
                tizen.systeminfo.getPropertyValue('ETHERNET_NETWORK', function (eth) {
                    if (!eth || !self.info)
                        return;
                    if (eth.status === 'CONNECTED') {
                        self.info.isWired = true;
                        if (!self.info.connectionType)
                            self.info.connectionType = 'Wired';
                        self._summaryCache = null;
                        self.updateBadges();
                    }
                }, function () { });
            }
            catch (e) { }
        },
        updateBadges: function () {
            var inf = this.ensure();
            // Keep device badge out of the top-right Home header so it never covers hero artwork/faces.
            // Full device model, engine, network, and codecs remain visible in Settings & Debug Diagnostics.
            var hdrEl = $('hdr-device');
            if (hdrEl) {
                hdrEl.textContent = '';
                hdrEl.classList.add('hidden');
                hdrEl.classList.remove('warn');
            }
            var dbgEl = $('dbg-device');
            if (dbgEl) {
                var sum = this.summaryText();
                dbgEl.textContent = 'DEVICE: ' + sum.model + ' · ' + (inf.connectionType || 'Web') + ' · ' + this.codecListText();
                dbgEl.classList.toggle('warn', !!inf.isCobaltSpoof);
            }
        },
        setScreenKeepAlive: function (active) {
            var on = !!active;
            if (this._keepAlive === on)
                return;
            this._keepAlive = on;
            try {
                if (typeof tizen !== 'undefined' && tizen.power && typeof tizen.power.request === 'function') {
                    if (on)
                        tizen.power.request('SCREEN', 'SCREEN_NORMAL');
                    else if (typeof tizen.power.release === 'function')
                        tizen.power.release('SCREEN');
                }
            }
            catch (e) { }
            try {
                if (on && typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
                    if (!this._wakeLock) {
                        var self = this;
                        navigator.wakeLock.request('screen').then(function (wl) {
                            if (!self._keepAlive) {
                                try {
                                    wl.release();
                                }
                                catch (e) { }
                                return;
                            }
                            self._wakeLock = wl;
                        }).catch(function () { });
                    }
                }
                else if (!on && this._wakeLock) {
                    try {
                        this._wakeLock.release();
                    }
                    catch (e) { }
                    this._wakeLock = null;
                }
            }
            catch (e2) { }
        }
    };
    /* =====================================================================
     * Backend: NM-backed API layer
     *
     * Adapts NetMirror responses to the internal model used by UI layers.
     * ===================================================================== */
    var Api = {
        parseMainResponse: function (data, opts) {
            var items = [];
            if (!data)
                return items;
            // Cache CDNs to persistent storage for subsequent image resolution
            if (data.imgcdn_h)
                NM.storage.set('imgcdn_h', data.imgcdn_h);
            if (data.imgcdn_v)
                NM.storage.set('imgcdn_v', data.imgcdn_v);
            if (data.imgcdn)
                NM.storage.set('imgcdn', data.imgcdn);
            if (data.detailsimgcdn)
                NM.storage.set('detailsimgcdn', data.detailsimgcdn);
            if (data.img_referer)
                NM.storage.set('img_referer', data.img_referer);
            if (data.pub_msg)
                NM.storage.set('pub_msg', data.pub_msg);
            if (data.pub_msg_img && typeof data.pub_msg_img === 'object') {
                NM.storage.set('pub_msg_img', JSON.stringify(data.pub_msg_img));
            }
            var ott = (data.ott || NM.storage.getOtt() || 'nf').toLowerCase();
            var rawH = data.imgcdn_h || data.imgcdn || NM.storage.get('imgcdn_h_' + ott) || NM.storage.get('imgcdn_h') || '';
            var rawV = data.imgcdn_v || data.imgcdn || NM.storage.get('imgcdn_v_' + ott) || NM.storage.get('imgcdn_v') || rawH;
            var imgcdnH = isValidHttpTemplate(rawH) ? rawH.trim() : '';
            var imgcdnV = isValidHttpTemplate(rawV) ? rawV.trim() : imgcdnH;
            var imgRef = data.img_referer || NM.storage.get('img_referer') || '';
            // Provider-specific high-resolution CDN templates (preserve validated non-imgcdn.kim rotated hosts)
            var detailsCdn = isValidHttpTemplate(data.detailsimgcdn) ? data.detailsimgcdn.trim() : '';
            var hasDynamicNonKim = !!(imgcdnH && imgcdnH.indexOf('imgcdn.kim') === -1);
            if (hasDynamicNonKim) {
                NM.storage.set('imgcdn_h_' + ott, imgcdnH);
                if (imgcdnV)
                    NM.storage.set('imgcdn_v_' + ott, imgcdnV);
                if (detailsCdn)
                    NM.storage.set('detailsimgcdn_' + ott, detailsCdn);
            }
            if (!imgcdnH || imgcdnH.indexOf('imgcdn.kim') !== -1) {
                if (ott === 'pv') {
                    imgcdnH = 'https://imgcdn.kim/pv/341/------------------.jpg';
                    imgcdnV = 'https://imgcdn.kim/pv/v/341/------------------.jpg';
                    detailsCdn = 'https://imgcdn.kim/pv/h/------------------.jpg';
                }
                else if (ott === 'nf') {
                    imgcdnH = 'https://imgcdn.kim/poster/341/------------------.jpg';
                    imgcdnV = 'https://imgcdn.kim/poster/341/------------------.jpg';
                    detailsCdn = 'https://imgcdn.kim/poster/h/------------------.jpg';
                }
                else if (ott === 'hs') {
                    imgcdnH = 'https://imgcdn.kim/hs/h/341/------------------.jpg';
                    imgcdnV = 'https://imgcdn.kim/hs/v/341/------------------.jpg';
                    detailsCdn = 'https://imgcdn.kim/hs/h/------------------.jpg';
                }
            }
            if (!detailsCdn)
                detailsCdn = imgcdnH;
            // Slider banners — handle array OR dictionary/object of sliders
            var sliderList = [];
            if (data.slider) {
                if (Array.isArray(data.slider))
                    sliderList = data.slider;
                else if (typeof data.slider === 'object') {
                    Object.keys(data.slider).forEach(function (k) {
                        if (data.slider[k] && typeof data.slider[k] === 'object')
                            sliderList.push(data.slider[k]);
                    });
                }
            }
            sliderList.forEach(function (s) {
                if (!s)
                    return;
                var sId = String(s.id || s.post_id || '');
                if (!sId)
                    return;
                var sImg = normalizeImageUrl(s.img || s.image || s.poster || s.backdrop, detailsCdn || imgcdnH, sId, ott);
                var sBackdrop = normalizeImageUrl(s.backdrop || s.image || s.poster || s.img, detailsCdn || imgcdnH, sId, ott);
                var cleanTitle = (function () {
                    var t = (s.title || s.name || s.title_name || '').trim();
                    if (!t && s.desc) {
                        var m = s.desc.match(/"([^"]+)"/);
                        if (m)
                            t = m[1];
                    }
                    return /^#?\d+$/.test(t) ? '' : t;
                })();
                items.push({
                    id: sId,
                    title: cleanTitle,
                    namelogo: s.namelogo || '',
                    description: s.desc || s.description || '',
                    image: sImg,
                    backdrop: sBackdrop || sImg,
                    year: s.year || '',
                    duration: s.runtime || s.duration || '',
                    rating: s.ua || s.rating || '',
                    genres: [],
                    category: 'Featured',
                    type: s.type === 't' ? 'series' : 'movie',
                    seasons: [],
                    vertical: false,
                    _imgRef: imgRef,
                    _ott: ott
                });
            });
            // Content sections:
            // In NetMirror bytecode (f6639 / f6655), the sections array is called `post`!
            // Also support `sections`, `data`, or key-value object
            var sections = data.post || data.sections || data.data || [];
            if (!Array.isArray(sections)) {
                var tmp = [];
                Object.keys(data).forEach(function (k) {
                    var v = data[k];
                    if (v && typeof v === 'object' && (v.cate || v.category || v.ids))
                        tmp.push(v);
                    if (Array.isArray(v) && v.length && v[0] && (v[0].cate || v[0].ids))
                        tmp = tmp.concat(v);
                });
                sections = tmp;
            }
            sections.forEach(function (sec) {
                if (!sec)
                    return;
                var cat = sec.cate || sec.category || 'Featured';
                var isContinueRow = /continue/i.test(cat) || !!sec.pro_bar;
                var isHoriz = true;
                var forcedType = opts && opts.forcedType ? opts.forcedType : '';
                // Auto-detect TV Series by endpoint Page mode or category name
                var isSeries = isContinueRow || (forcedType === 'series') || (forcedType !== 'movie' && /\b(?:tv|series|shows|serial|season|episodes|defenders\s*saga|hotstar\s*specials|k-?dramas?|bingeworthy|crime\s+dramas)\b/i.test(cat) && !/\bmovies?\b/i.test(cat));
                var ids = [];
                if (typeof sec.ids === 'string')
                    ids = sec.ids.split(',').filter(Boolean);
                else if (Array.isArray(sec.ids))
                    ids = sec.ids;
                else if (Array.isArray(sec.items))
                    ids = sec.items;
                else if (Array.isArray(sec.posts))
                    ids = sec.posts;
                var seenRowIds = {};
                var seenShowMap = {};
                var rowItems = [];
                ids.forEach(function (entry) {
                    if (!entry)
                        return;
                    var id = '', title = '', img = '', desc = '', entryYear = '', entryType = '';
                    if (typeof entry === 'object') {
                        id = String(entry.id || entry.post_id || '');
                        title = entry.title || entry.name || entry.t || '';
                        if (/^#?\d+$/.test(title))
                            title = '';
                        desc = entry.desc || entry.description || '';
                        entryYear = entry.year ? String(entry.year) : '';
                        entryType = entry.type === 't' ? 'series' : (entry.type === 'm' ? 'movie' : '');
                    }
                    else {
                        id = String(entry).trim();
                        title = '';
                    }
                    if (!id)
                        return;
                    if (seenRowIds[id])
                        return;
                    seenRowIds[id] = true;
                    var itemOtt = detectProvider(id, ott);
                    var useActiveDyn = (itemOtt === ott && hasDynamicNonKim);
                    var itemBackdropCdn = useActiveDyn ? detailsCdn : ((itemOtt === 'hs') ? 'https://imgcdn.kim/hs/h/------------------.jpg' :
                        (itemOtt === 'pv') ? 'https://imgcdn.kim/pv/h/------------------.jpg' :
                            'https://imgcdn.kim/poster/h/------------------.jpg');
                    var itemCdnH = useActiveDyn ? imgcdnH : ((itemOtt === 'hs') ? 'https://imgcdn.kim/hs/h/341/------------------.jpg' :
                        (itemOtt === 'pv') ? 'https://imgcdn.kim/pv/341/------------------.jpg' :
                            'https://imgcdn.kim/poster/341/------------------.jpg');
                    var itemCdnV = useActiveDyn ? imgcdnV : ((itemOtt === 'hs') ? 'https://imgcdn.kim/hs/v/341/------------------.jpg' :
                        (itemOtt === 'pv') ? 'https://imgcdn.kim/pv/v/341/------------------.jpg' :
                            'https://imgcdn.kim/poster/341/------------------.jpg');
                    var itemCdn = isContinueRow
                        ? (itemOtt === 'hs' ? itemCdnH : (itemOtt === 'pv' ? 'https://imgcdn.kim/pvepimg/341/------------------.jpg' : 'https://imgcdn.kim/epimg/341/------------------.jpg'))
                        : (isHoriz ? itemCdnH : itemCdnV);
                    if (typeof entry === 'object') {
                        img = normalizeImageUrl(entry.img || entry.poster || entry.image, itemCdn, id, itemOtt);
                    }
                    else {
                        img = normalizeImageUrl(id + '.jpg', itemCdn, id, itemOtt);
                    }
                    var backdrop = normalizeImageUrl(id + '.jpg', itemBackdropCdn, id, itemOtt);
                    var cwMeta = (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getContinueWatchingItem === 'function')
                        ? NM.storage.getContinueWatchingItem(id, itemOtt)
                        : null;
                    var progressPct = 0;
                    var remainingMin = 0;
                    var seriesId = null;
                    var subTitle = '';
                    var seasonNum = 1;
                    var epNum = 1;
                    if (cwMeta) {
                        // If the user already finished watching (>95% or completed), don't show in Continue Watching!
                        if (isContinueRow && (cwMeta.completed || cwMeta.pct >= 95 || (cwMeta.dur > 0 && cwMeta.remainingMin <= 0))) {
                            return;
                        }
                        if (cwMeta.seriesTitle)
                            title = cwMeta.seriesTitle;
                        if (cwMeta.title && !title)
                            title = cwMeta.title;
                        if (cwMeta.description && !desc)
                            desc = cwMeta.description;
                        if (cwMeta.image)
                            img = cwMeta.image;
                        if (cwMeta.backdrop)
                            backdrop = cwMeta.backdrop;
                        if (cwMeta.pct)
                            progressPct = cwMeta.pct;
                        if (cwMeta.remainingMin)
                            remainingMin = cwMeta.remainingMin;
                        seriesId = cwMeta.seriesId || null;
                        seasonNum = cwMeta.season || 1;
                        epNum = cwMeta.episode || 1;
                        if (cwMeta.subTitle) {
                            subTitle = cwMeta.subTitle;
                        }
                        else if (cwMeta.episodeTitle || cwMeta.episode || cwMeta.season) {
                            subTitle = 'S' + seasonNum + ':E' + epNum + (cwMeta.episodeTitle ? ' · ' + cwMeta.episodeTitle : '');
                        }
                    }
                    else if (isContinueRow) {
                        var progObj = (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getProgress === 'function')
                            ? NM.storage.getProgress(id)
                            : null;
                        if (progObj && progObj.pos > 10) {
                            progressPct = progObj.pct || (progObj.dur > 0 ? Math.round((progObj.pos / progObj.dur) * 100) : 0);
                            remainingMin = progObj.remainingMin || (progObj.dur > 0 ? Math.ceil((progObj.dur - progObj.pos) / 60) : 0);
                        }
                    }
                    var parsedItem = {
                        id: id,
                        title: title,
                        subTitle: subTitle,
                        description: desc,
                        image: img,
                        backdrop: backdrop,
                        year: entryYear,
                        duration: '',
                        rating: '',
                        genres: [],
                        category: cat,
                        type: entryType || (isSeries ? 'series' : 'movie'),
                        seasons: [],
                        vertical: false,
                        isContinueWatching: isContinueRow,
                        progressPct: progressPct,
                        remainingMin: remainingMin,
                        seriesId: seriesId,
                        season: seasonNum,
                        episode: epNum,
                        _imgRef: imgRef,
                        _ott: itemOtt
                    };
                    // For Continue Watching, deduplicate so each series/movie appears AT MOST ONCE
                    if (isContinueRow) {
                        var normTitle = (title || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
                        var showKey = seriesId ? ('sid_' + seriesId) : (normTitle ? ('title_' + normTitle) : null);
                        if (showKey && seenShowMap[showKey] !== undefined) {
                            var existingIdx = seenShowMap[showKey];
                            var existingItem = rowItems[existingIdx];
                            // If the existing item lacks episode details and the new item HAS episode details, upgrade it!
                            if (existingItem && (!existingItem.subTitle || !existingItem.episode) && (parsedItem.subTitle || parsedItem.episode)) {
                                rowItems[existingIdx] = parsedItem;
                            }
                            return;
                        }
                        if (showKey) {
                            seenShowMap[showKey] = rowItems.length;
                        }
                        if (normTitle) {
                            seenShowMap['title_' + normTitle] = rowItems.length;
                        }
                        if (seriesId) {
                            seenShowMap['sid_' + seriesId] = rowItems.length;
                        }
                    }
                    rowItems.push(parsedItem);
                });
                items = items.concat(rowItems);
            });
            return items;
        },
        parseSearchResponse: function (data) {
            if (!data)
                return [];
            if (data.imgcdn)
                NM.storage.set('imgcdn', data.imgcdn);
            if (data.detailsimgcdn)
                NM.storage.set('detailsimgcdn', data.detailsimgcdn);
            if (data.img_referer)
                NM.storage.set('img_referer', data.img_referer);
            var ott = (data.ott || NM.storage.getOtt() || 'nf').toLowerCase();
            var imgcdn = data.imgcdn || NM.storage.get('imgcdn') || '';
            var detailsCdn = data.detailsimgcdn || imgcdn;
            if (!imgcdn || imgcdn.indexOf('imgcdn.kim') !== -1) {
                if (ott === 'pv') {
                    imgcdn = 'https://imgcdn.kim/pv/341/------------------.jpg';
                    detailsCdn = 'https://imgcdn.kim/pv/h/------------------.jpg';
                }
                else if (ott === 'nf') {
                    imgcdn = 'https://imgcdn.kim/poster/341/------------------.jpg';
                    detailsCdn = 'https://imgcdn.kim/poster/h/------------------.jpg';
                }
                else if (ott === 'hs') {
                    imgcdn = 'https://imgcdn.kim/hs/h/341/------------------.jpg';
                    detailsCdn = 'https://imgcdn.kim/hs/h/------------------.jpg';
                }
            }
            var imgRef = data.img_referer || '';
            var results = data.searchResult || data.results || data.data || [];
            if (!Array.isArray(results))
                return [];
            return results.map(function (x) {
                if (!x)
                    return null;
                var id = String(x.id || x.post_id || '');
                var rawImg = x.img || x.poster || x.image || (id ? (id + '.jpg') : '');
                var img = normalizeImageUrl(rawImg, imgcdn, id, ott);
                var backdrop = normalizeImageUrl(x.backdrop || (id ? (id + '.jpg') : ''), detailsCdn, id, ott);
                return {
                    id: id,
                    title: (x.t || x.title || x.name || '').trim(),
                    description: x.desc || x.description || '',
                    image: img,
                    backdrop: backdrop,
                    year: x.year || '',
                    duration: x.runtime || '',
                    rating: x.ua || '',
                    genres: [],
                    languages: [],
                    category: 'Search Results',
                    type: x.type === 't' ? 'series' : 'movie',
                    seasons: [],
                    _imgRef: imgRef,
                    _ott: ott
                };
            }).filter(Boolean);
        },
        parsePostResponse: function (data, ottOverride) {
            if (!data)
                return {};
            if (data.ep_poster)
                NM.storage.set('ep_poster', data.ep_poster);
            if (data.imgcdn)
                NM.storage.set('imgcdn', data.imgcdn);
            if (data.detailsimgcdn)
                NM.storage.set('detailsimgcdn', data.detailsimgcdn);
            if (data.img_referer)
                NM.storage.set('img_referer', data.img_referer);
            var ott = (data.ott || ottOverride || NM.storage.getOtt() || 'nf').toLowerCase();
            var imgcdn = data.imgcdn || NM.storage.get('imgcdn') || '';
            var detailsCdn = data.detailsimgcdn || NM.storage.get('detailsimgcdn') || imgcdn;
            if (!imgcdn || imgcdn.indexOf('imgcdn.kim') !== -1) {
                if (ott === 'hs') {
                    detailsCdn = 'https://imgcdn.kim/hs/h/------------------.jpg';
                    imgcdn = 'https://imgcdn.kim/hs/h/341/------------------.jpg';
                }
                else if (ott === 'pv') {
                    detailsCdn = 'https://imgcdn.kim/pv/h/------------------.jpg';
                    imgcdn = 'https://imgcdn.kim/pv/341/------------------.jpg';
                }
                else if (ott === 'nf') {
                    detailsCdn = 'https://imgcdn.kim/poster/h/------------------.jpg';
                    imgcdn = 'https://imgcdn.kim/poster/341/------------------.jpg';
                }
            }
            var imgRef = data.img_referer || '';
            var mainId = String(data.main_id || data.id || '');
            var rawPoster = data.main_poster || data.poster || '';
            if (ott === 'pv' && (!rawPoster || rawPoster.indexOf('--') > -1)) {
                rawPoster = 'https://imgcdn.kim/pv/h/------------------.jpg';
            }
            else if (ott === 'nf' && (!rawPoster || rawPoster.indexOf('--') > -1)) {
                rawPoster = 'https://imgcdn.kim/poster/h/------------------.jpg';
            }
            else if (ott === 'hs' && (!rawPoster || rawPoster.indexOf('--') > -1)) {
                rawPoster = 'https://imgcdn.kim/hs/h/------------------.jpg';
            }
            var poster = normalizeImageUrl(rawPoster, detailsCdn, mainId, ott);
            var cardThumb = normalizeImageUrl(mainId + '.jpg', imgcdn, mainId, ott);
            // Standalone movie protection while also recognizing genuine 1-episode series
            var hasMultipleEpisodes = (Array.isArray(data.episodes) && data.episodes.length > 1);
            var hasMultipleSeasons = (Array.isArray(data.season) && data.season.length > 1);
            var firstEpObj = Array.isArray(data.episodes) && data.episodes[0] ? data.episodes[0] : null;
            var hasSingleSeriesEpClue = !!(firstEpObj && (firstEpObj.ep_title || (firstEpObj.ep && /S\d+|E\d+|\d+/.test(String(firstEpObj.ep)))) &&
                !/^(movie|full movie|film|part 1)$/i.test(String(firstEpObj.ep_title || firstEpObj.t || '').trim()) &&
                (Array.isArray(data.season) && data.season.length > 0 && /season/i.test(String(data.season[0] && data.season[0].s || ''))));
            var isSeries = (data.type === 't' && (hasMultipleEpisodes || hasMultipleSeasons || hasSingleSeriesEpClue));
            var item = {
                id: mainId,
                title: (data.title_name || data.title || '').trim(),
                description: data.desc || data.description || '',
                image: poster || cardThumb,
                backdrop: poster || cardThumb,
                _cardImage: cardThumb || poster,
                year: data.year || '',
                duration: data.runtime || data.duration || '',
                rating: data.ua || '',
                genres: [],
                category: '',
                type: isSeries ? 'series' : 'movie',
                seasons: [],
                languages: Array.isArray(data.lang) ? data.lang.map(function (x) { return x.l || x.name || x; }) : (data.d_lang ? [data.d_lang.toUpperCase()] : []),
                d_lang: data.d_lang || '',
                _ott: ott,
                _imgRef: imgRef,
                _lastEp: data.last_ep || '',
                _hdsd: data.hdsd || '',
                _lang: data.lang || [],
                _season: data.season || null,
                _ott_logo: data.ott_logo || null,
                _resume_title: data.resume_title || '',
                _ep_poster: data.ep_poster || '',
                _morelike: data.morelike_poster || ''
            };
            // Extract IMDb rating & genres when supplied in moredetails or genre fields
            if (Array.isArray(data.moredetails)) {
                data.moredetails.forEach(function (md) {
                    if (!md || !md.k || !md.v)
                        return;
                    var k = String(md.k).toLowerCase();
                    if (k.indexOf('imdb') > -1 && !item.imdbRating) {
                        var rNum = parseFloat(String(md.v).trim());
                        if (!isNaN(rNum) && rNum > 0)
                            item.imdbRating = rNum;
                    }
                    else if (k.indexOf('genre') > -1 && !item.genres.length) {
                        item.genres = String(md.v).split(/[,|•·]/).map(function (g) { return g.trim(); }).filter(Boolean);
                    }
                });
            }
            else if (typeof data.genre === 'string' && data.genre.trim()) {
                item.genres = data.genre.split(/[,|•·]/).map(function (g) { return g.trim(); }).filter(Boolean);
            }
            if (!item.imdbRating && item.title && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.get === 'function') {
                var rk = parseTitleLangVariant(item.title).baseTitle.replace(/\s*[\(\[].*?[\)\]]/g, '').trim().toLowerCase();
                var storedImdb = rk ? parseFloat(NM.storage.get('imdb_r_' + rk)) : NaN;
                if (!isNaN(storedImdb) && storedImdb > 0)
                    item.imdbRating = storedImdb;
            }
            item._isTamil = isTamilAvailableData(data) || isTamilAvailableData(item);
            if (Array.isArray(data.suggest) && data.suggest.length) {
                var sCdn = (ott === 'pv') ? 'https://imgcdn.kim/pv/341/------------------.jpg' :
                    (ott === 'hs') ? 'https://imgcdn.kim/hs/h/341/------------------.jpg' :
                        'https://imgcdn.kim/poster/341/------------------.jpg';
                item._suggest = data.suggest.map(function (s) {
                    var sId = String(s.id || '');
                    return {
                        id: sId,
                        title: '',
                        image: normalizeImageUrl(sId + '.jpg', sCdn, sId, ott),
                        backdrop: normalizeImageUrl(sId + '.jpg', detailsCdn, sId, ott),
                        category: 'More Like This',
                        type: s.type === 't' ? 'series' : (s.type === 'm' ? 'movie' : undefined),
                        _imgRef: imgRef,
                        _ott: detectProvider(sId, ott)
                    };
                });
            }
            var npRaw = data.nextPageShow;
            var hasNextPage = (npRaw === true || npRaw === 1 || String(npRaw).trim().toLowerCase() === 'true' || String(npRaw).trim() === '1');
            var seasons = [];
            var selectedSeasonIdx = 0;
            var anySelected = Array.isArray(data.season) && data.season.some(function (x) { return x && x.selected; });
            var ownerSeasonIdx = -1;
            var ownerSeasonNum = 1;
            if (Array.isArray(data.season) && data.season.length) {
                data.season.forEach(function (sObj, sIdx) {
                    if (!sObj)
                        return;
                    var sLabel = sObj.s || ('Season ' + (sIdx + 1));
                    var matchNum = sLabel.match(/(?:Season|Part|S)\s*0*(\d+)/i);
                    var sNum = matchNum ? parseInt(matchNum[1], 10) : (sIdx + 1);
                    var isSel = !!sObj.selected;
                    if (isSel)
                        selectedSeasonIdx = sIdx;
                    if (ownerSeasonIdx < 0 && (isSel || (!anySelected && sIdx === 0))) {
                        ownerSeasonIdx = sIdx;
                        ownerSeasonNum = sNum;
                    }
                });
            }
            if (ownerSeasonIdx < 0)
                ownerSeasonIdx = 0;
            var initialEps = [];
            if (Array.isArray(data.episodes) && data.episodes.length) {
                initialEps = data.episodes.filter(Boolean).map(function (e, ei) {
                    var epNum = e.ep || e.episode || (ei + 1);
                    var epTitle = e.t || e.ep_title || e.title || ('Episode ' + epNum);
                    var epDesc = e.ep_desc || e.desc || e.description || '';
                    var dur = (Array.isArray(e.info) ? e.info[2] : (e.runtime || e.duration || '')) || '';
                    var epImg = normalizeImageUrl(e.img || e.ep_poster || data.ep_poster, imgcdn, e.id || epNum);
                    return {
                        id: e.id != null ? String(e.id) : undefined,
                        season: e.s || e.season || ownerSeasonNum || 1,
                        episode: epNum,
                        title: epTitle,
                        description: epDesc,
                        duration: dur,
                        image: epImg,
                        url: '',
                        _sid: e.sid || e.id || ''
                    };
                });
            }
            if (Array.isArray(data.season) && data.season.length) {
                var pushIdx = 0;
                data.season.forEach(function (sObj, sIdx) {
                    if (!sObj)
                        return;
                    var sLabel = sObj.s || ('Season ' + (sIdx + 1));
                    var matchNum = sLabel.match(/(?:Season|Part|S)\s*0*(\d+)/i);
                    var sNum = matchNum ? parseInt(matchNum[1], 10) : (sIdx + 1);
                    var expMatch = sLabel.match(/\((\d+)\s*EP\)/i);
                    var expCount = expMatch ? parseInt(expMatch[1], 10) : 0;
                    var isSel = !!sObj.selected;
                    var ownsInitial = (sIdx === ownerSeasonIdx);
                    var epsForSeason = ownsInitial ? initialEps : [];
                    var hasMoreHint = ownsInitial && (hasNextPage || (expCount > epsForSeason.length));
                    seasons.push({
                        season: sNum,
                        title: sLabel,
                        id: String(sObj.id || ''),
                        selected: isSel,
                        episodes: epsForSeason,
                        _expectedCount: expCount,
                        _hasMoreHint: hasMoreHint,
                        _epLoaded: (ownsInitial && epsForSeason.length && !hasMoreHint) ? 'done' : ''
                    });
                    pushIdx++;
                });
            }
            else if (initialEps.length) {
                seasons.push({
                    season: 1,
                    title: 'Season 1',
                    id: mainId,
                    selected: true,
                    episodes: initialEps,
                    _expectedCount: 0,
                    _hasMoreHint: hasNextPage,
                    _epLoaded: !hasNextPage ? 'done' : ''
                });
            }
            item.seasons = seasons;
            item._initialSeasonIdx = selectedSeasonIdx;
            item._nextPageShow = data.nextPageShow;
            return item;
        },
        _catalogSeq: 0,
        _lastCatalogRaw: null,
        hydrateItemFromCache: function (it) {
            if (!it || !it.id)
                return it;
            if (typeof NM !== 'undefined' && NM.storage) {
                if (typeof NM.storage.getMeta === 'function') {
                    var m = NM.storage.getMeta(it.id);
                    if (m) {
                        if (m.t && (!it.title || /^#?\d+$/.test(it.title)))
                            it.title = m.t;
                        if (m.y && !it.year)
                            it.year = m.y;
                        if (m.r && !it.imdbRating)
                            it.imdbRating = m.r;
                        if (m.dl && !it.d_lang)
                            it.d_lang = m.dl;
                        if (m.ty === 't' || m.ty === 'series')
                            it.type = 'series';
                        else if (m.ty === 'm' || m.ty === 'movie')
                            it.type = 'movie';
                        if (m._ta)
                            it._isTamil = true;
                        if (Array.isArray(m.ls) && m.ls.length && (!it._lang || !it._lang.length)) {
                            it._lang = m.ls;
                            if (!it.languages || !it.languages.length) {
                                it.languages = m.ls.map(function (c) {
                                    var code = typeof Lang !== 'undefined' && Lang.norm ? Lang.norm(c) : '';
                                    return code && Lang.label ? Lang.label(code) : c;
                                });
                            }
                        }
                        if (Array.isArray(m.g) && m.g.length && (!it.genres || !it.genres.length))
                            it.genres = m.g;
                    }
                }
                if ((!it.title || /^#?\d+$/.test(it.title)) && typeof NM.storage.getTitle === 'function') {
                    var cachedT = NM.storage.getTitle(it.id);
                    if (cachedT)
                        it.title = cachedT;
                }
                if (!it.imdbRating && it.title && typeof NM.storage.get === 'function') {
                    var ck = parseTitleLangVariant(it.title).baseTitle.replace(/\s*[\(\[].*?[\)\]]/g, '').trim().toLowerCase();
                    var sr = ck ? parseFloat(NM.storage.get('imdb_r_' + ck)) : NaN;
                    if (!isNaN(sr) && sr > 0)
                        it.imdbRating = sr;
                }
            }
            return it;
        },
        organizeCatalogTiers: function (mainItems, tamilSearchItems, mode, ott, extraCandidates) {
            var seed = ++this._catalogSeq + Math.floor(Date.now() / 60000);
            var curYear = getEffectiveYear();
            function rotateTail(list, keepFirst) {
                if (!Array.isArray(list) || list.length <= keepFirst + 1)
                    return list ? list.slice() : [];
                var head = list.slice(0, keepFirst);
                var tail = list.slice(keepFirst);
                var shift = seed % tail.length;
                return head.concat(tail.slice(shift), tail.slice(0, shift));
            }
            function getLangStrings(it) {
                if (!it)
                    return [];
                var out = [];
                var arr = [].concat(Array.isArray(it._lang) ? it._lang : [], Array.isArray(it.languages) ? it.languages : []);
                for (var i = 0; i < arr.length; i++) {
                    var s = typeof arr[i] === 'string' ? arr[i] : (arr[i] && (arr[i].s || arr[i].l || arr[i].name || arr[i].label) || '');
                    if (s)
                        out.push(String(s).trim());
                }
                return out;
            }
            function preferredLanguageRank(it) {
                var rank = { hi: 0, en: 1, pa: 2 };
                var codes = [];
                if (it && it.d_lang)
                    codes.push(Lang.norm(it.d_lang));
                getLangStrings(it).forEach(function (s) { codes.push(Lang.norm(s)); });
                if (it && Array.isArray(it._langVariants)) {
                    it._langVariants.forEach(function (v) { if (v && v.langCode) codes.push(Lang.norm(v.langCode)); });
                }
                var titleLang = parseTitleLangVariant(it && (it._rawTitle || it.title) || '').langCode;
                if (titleLang)
                    codes.push(titleLang);
                var best = 3;
                codes.forEach(function (code) {
                    if (Object.prototype.hasOwnProperty.call(rank, code))
                        best = Math.min(best, rank[code]);
                });
                return best;
            }
            function countUniqLangs(it) {
                var langs = getLangStrings(it);
                var uniq = {};
                var cnt = 0;
                for (var i = 0; i < langs.length; i++) {
                    var c = Lang.norm(langs[i]) || String(langs[i]).toLowerCase();
                    if (c && c !== 'unknown' && !uniq[c]) {
                        uniq[c] = true;
                        cnt++;
                    }
                }
                return cnt;
            }
            function hasTamilAudioTrack(it) {
                if (!it)
                    return false;
                if (Array.isArray(it._langVariants) && it._langVariants.some(function (v) { return v.langCode === 'ta'; }))
                    return true;
                var langs = getLangStrings(it);
                for (var i = 0; i < langs.length; i++) {
                    var s = langs[i];
                    if (s && (Lang.norm(s) === 'ta' || /\btam\b|tamil/i.test(s)))
                        return true;
                }
                if (it.d_lang && Lang.norm(it.d_lang) === 'ta')
                    return true;
                return false;
            }
            function hasEnglishAudioTrack(it) {
                if (!it)
                    return false;
                if (Array.isArray(it._langVariants) && it._langVariants.some(function (v) { return v.langCode === 'en'; }))
                    return true;
                var langs = getLangStrings(it);
                for (var i = 0; i < langs.length; i++) {
                    var s = langs[i];
                    if (s && (Lang.norm(s) === 'en' || /\beng\b|english/i.test(s)))
                        return true;
                }
                return false;
            }
            function isFakeEngDefault(it) {
                var dl = it && it.d_lang ? Lang.norm(it.d_lang) : '';
                var langs = getLangStrings(it);
                return dl === 'en' && langs.length > 0 && !hasEnglishAudioTrack(it);
            }
            function hasExplicitNonTamilTrack(it) {
                if (!it)
                    return false;
                var langs = getLangStrings(it);
                var dl = it.d_lang ? Lang.norm(it.d_lang) : '';
                if (langs.length > 0 && !hasTamilAudioTrack(it))
                    return true;
                if (dl && dl !== 'ta' && dl !== 'en' && !hasTamilAudioTrack(it))
                    return true;
                return false;
            }
            var consolidatedTamil = consolidateLanguageVariants(tamilSearchItems || []);
            var tamilById = {};
            var self = this;
            consolidatedTamil.forEach(function (it) {
                if (!it || !it.id)
                    return;
                self.hydrateItemFromCache(it);
                // These results come from the Tamil-origin discovery search. A Hindi,
                // English, or Punjabi dub does not change the title's origin: exclude
                // the complete title and every language variant on all OTT providers.
                it._southOrigin = true;
                it._fromTamilSearch = true;
                it._isTamil = true;
                tamilById[String(it.id)] = it;
                if (Array.isArray(it._langVariants)) {
                    it._langVariants.forEach(function (v) {
                        if (v && v.id)
                            tamilById[String(v.id)] = it;
                    });
                }
            });
            // Hydrate all main & extra candidates BEFORE mode filtering so persistent launch ledger sees all Movies + Series consistently!
            var allMainHydrated = [];
            var allExtraHydrated = [];
            (mainItems || []).forEach(function (orig, idx) {
                if (!orig || !orig.id)
                    return;
                if (orig.isContinueWatching || /continue/i.test(orig.category || ''))
                    return;
                var it = Object.assign({}, orig);
                it._origCategory = it._origCategory || it.category || '';
                it._arrivalIdx = idx;
                self.hydrateItemFromCache(it);
                var known = tamilById[String(it.id)];
                if (known) {
                    if (!it.title || /^#?\d+$/.test(it.title))
                        it.title = known.title;
                    if (known.d_lang && !it.d_lang)
                        it.d_lang = known.d_lang;
                    if (known._lang && known._lang.length && (!it._lang || !it._lang.length))
                        it._lang = known._lang;
                    if (!it.languages || !it.languages.length)
                        it.languages = known.languages;
                    if (known._langVariants)
                        it._langVariants = known._langVariants;
                    if (known.type && known.type !== 'movie' && it.type === 'movie')
                        it.type = known.type;
                    if (known.year && !it.year)
                        it.year = known.year;
                    if (known.imdbRating && !it.imdbRating)
                        it.imdbRating = known.imdbRating;
                    if (known._southOrigin)
                        it._southOrigin = true;
                    if (!hasExplicitNonTamilTrack(it)) {
                        it._fromTamilSearch = true;
                        it._isTamil = true;
                    }
                }
                allMainHydrated.push(it);
            });
            (Array.isArray(extraCandidates) ? extraCandidates : []).forEach(function (orig, idx) {
                if (!orig || !orig.id)
                    return;
                var it = Object.assign({}, orig);
                it._origCategory = it._origCategory || it.category || '';
                it._arrivalIdx = 5000 + idx;
                self.hydrateItemFromCache(it);
                allExtraHydrated.push(it);
            });
            // Synchronize persistent First-Seen launch ledger across NF, PV, and HS (detects Today > Yesterday > Earlier!)
            var unifiedPool = [];
            var unifiedById = {};
            function addUnified(it) {
                if (!it || !it.id)
                    return;
                var k = String(it.id);
                if (unifiedById[k]) {
                    var prev = unifiedById[k];
                    if (it._southOrigin)
                        prev._southOrigin = true;
                    if (it._fromTamilSearch)
                        prev._fromTamilSearch = true;
                    if (it._isTamil)
                        prev._isTamil = true;
                    if (!prev.year && it.year)
                        prev.year = it.year;
                    if ((!prev._lang || !prev._lang.length) && it._lang && it._lang.length)
                        prev._lang = it._lang;
                    if ((!prev.languages || !prev.languages.length) && it.languages && it.languages.length)
                        prev.languages = it.languages;
                    if (!prev.d_lang && it.d_lang)
                        prev.d_lang = it.d_lang;
                    if (!prev.imdbRating && it.imdbRating)
                        prev.imdbRating = it.imdbRating;
                    return;
                }
                unifiedById[k] = it;
                unifiedPool.push(it);
            }
            consolidatedTamil.forEach(function (it, idx) {
                if (!it || !it.id)
                    return;
                it._arrivalIdx = 2000 + idx;
                addUnified(it);
            });
            allMainHydrated.forEach(addUnified);
            allExtraHydrated.forEach(addUnified);
            var recoveredFromLedger = (ott && typeof this._syncNewlyAddedLedger === 'function')
                ? this._syncNewlyAddedLedger(ott, unifiedPool)
                : [];
            recoveredFromLedger.forEach(function (r) {
                if (!r || !r.id)
                    return;
                self.hydrateItemFromCache(r);
                addUnified(r);
            });
            function matchesMode(it) {
                if (!it)
                    return false;
                if (mode === 'movie' && it.type === 'series')
                    return false;
                if ((mode === 'series' || mode === 'show') && it.type !== 'series')
                    return false;
                return true;
            }
            var filteredMain = allMainHydrated.filter(matchesMode);
            var knownRegionById = {};
            unifiedPool.forEach(function (it) {
                if (!it || !it.id)
                    return;
                var c = String(it._origCategory || it.category || '');
                if (/\btamil\b/i.test(c))
                    knownRegionById[String(it.id)] = 'tamil';
                else if (it._southOrigin || /south\s*indian|tollywood|kollywood|malayalam|kannada|telugu|dubbed\s*in\s*telugu/i.test(c))
                    knownRegionById[String(it.id)] = 'south';
                else if (/hindi|bollywood|made\s*in\s*india|punjabi|marathi|bengali|k-drama|korean|asian|anime|japanese|chinese|spanish|turkish/i.test(c))
                    knownRegionById[String(it.id)] = 'regional';
            });
            function isSouthernRowOrLang(it) {
                if (!it)
                    return false;
                // Exclude South Indian-origin titles from every provider shelf, regardless of dub availability.
                if (it._southOrigin || it._isTamil || it._fromTamilSearch)
                    return true;
                var cat = String(it._origCategory || it.category || '');
                if (/south\s*indian|tollywood|kollywood|mollywood|malayalam|kannada|telugu|tamil|dubbed\s*in\s*(?:telugu|tamil|malayalam|kannada)/i.test(cat))
                    return true;
                if (it.id && knownRegionById[String(it.id)] === 'south')
                    return true;
                var ti = parseTitleLangVariant(it._rawTitle || it.title || '');
                if (ti.langCode === 'ta' || ti.langCode === 'te' || ti.langCode === 'ml' || ti.langCode === 'kn')
                    return true;
                var dl = Lang.norm(it.d_lang || '');
                if (dl === 'ta' || dl === 'te' || dl === 'ml' || dl === 'kn')
                    return true;
                var langs = getLangStrings(it);
                // The first catalogue language is treated as the title's source language.
                // Do not let the presence of a Hindi/English dub whitelist a South-origin title.
                if (!it._fromTamilSearch && langs.length) {
                    var firstL = Lang.norm(langs[0]);
                    if (firstL === 'ta' || firstL === 'te' || firstL === 'ml' || firstL === 'kn')
                        return true;
                }
                return false;
            }
            function isNonEnglishRegionalOrAsian(cat) {
                return /hindi|bollywood|indian|k-?drama|korean|made\s*in\s*india|punjabi|marathi|bengali|asian|chinese|japanese|anime|crunchyroll|international|spanish|turkish|dubbed\s*in\s*(?:hindi|telugu|tamil|malayalam)/i.test(String(cat || ''));
            }
            function hasNonEnglishOriginCues(it) {
                var cat = String(it._origCategory || it.category || '');
                var langs = getLangStrings(it);
                var txt = [it.title, it.description, (Array.isArray(it.genres) ? it.genres.join(' ') : '')].join(' ');
                if (isFakeEngDefault(it))
                    return true;
                if (/hotstar\s*specials/i.test(cat) && (!langs.length || !hasEnglishAudioTrack(it) || /^(?:hi|ta|te|ml|kn|bn|mr|pa)$/i.test(Lang.norm(langs[0] || ''))))
                    return true;
                if (it.id && knownRegionById[String(it.id)])
                    return true;
                if (isSouthernRowOrLang(it) || isNonEnglishRegionalOrAsian(cat))
                    return true;
                if (/\b(?:tamil|madras|chennai|kollywood|telugu|tollywood|malayalam|mollywood|kerala|kannada|bengaluru|hindi|bollywood|mumbai|k-?drama|korean|seoul|anime|japanese)\b/i.test(txt))
                    return true;
                if (it.d_lang) {
                    var dl = Lang.norm(it.d_lang);
                    if (dl && dl !== 'en')
                        return true;
                }
                return false;
            }
            function isEnglishOrigin(it) {
                var langs = getLangStrings(it);
                var hasEng = hasEnglishAudioTrack(it);
                if (langs.length > 0 && !hasEng)
                    return false;
                if (hasNonEnglishOriginCues(it))
                    return false;
                var dl = it.d_lang ? Lang.norm(it.d_lang) : '';
                if (dl)
                    return dl === 'en' && (langs.length === 0 || hasEng);
                if (it._fromTamilSearch)
                    return false;
                var cat = String(it._origCategory || it.category || '');
                return /\b(?:english|hollywood|us\s+(?:movies|shows|tv)|british|uk\s+(?:movies|shows|tv)|sci-?fi|fantasy|documentar|laugh|pixar|marvel|mcu|star\s*wars|darth\s*vader|spider-?verse|defenders\s*saga|disney|toy\s*story|princesses|emmy\s*nominees|live\s*action|comedy|drama|dramas|action|romance|romantic|thriller|thrillers|horror|mystery|crime|adventure|family|teen|binge\s*worthy|bingeworthy|suspense|suspenseful|heartfelt|watch\s+in\s+one\s+weekend|crowd\s+pleasers|period\s+pieces|throwback|spotlight|military|war|selections?|specials|latest|recent|recently\s+added|top\s*10|top\s+(?:movies|tv)|only\s+on\s+netflix|new\s+on\s+netflix|originals|movies|tv|shows|series|films|real\s+life|food\s*&\s*travel|women|vault|sing-?alongs|historical|retro|tearjerkers|casual\s+viewing|exciting|violent)\b/i.test(cat);
            }
            function isTamilPrimary(it) {
                if (hasExplicitNonTamilTrack(it))
                    return false;
                if (it._southOrigin)
                    return false;
                var cat = String(it._origCategory || it.category || '');
                if (/\btamil\b/i.test(cat))
                    return true;
                if (it.id && knownRegionById[String(it.id)] === 'tamil')
                    return true;
                var dl = isFakeEngDefault(it) ? '' : (it.d_lang ? Lang.norm(it.d_lang) : '');
                if (dl === 'ta')
                    return true;
                if (dl && dl !== 'ta')
                    return false;
                var langs = getLangStrings(it);
                if (langs.length && !hasEnglishAudioTrack(it) && Lang.norm(langs[0]) === 'ta')
                    return true;
                if (it._fromTamilSearch && !isEnglishOrigin(it) && !isSouthernRowOrLang(it) && !(it.id && knownRegionById[String(it.id)] === 'regional')) {
                    var txt = [it.title, it.description].join(' ');
                    if (!/\b(?:k-?drama|korean|seoul|anime|japanese)\b/i.test(txt))
                        return true;
                }
                return !!it._isTamil && !isEnglishOrigin(it) && !isSouthernRowOrLang(it) && !(it.id && knownRegionById[String(it.id)] === 'regional');
            }
            function isIndianLangCode(c) {
                return /^(?:ta|hi|te|ml|kn|bn|mr|pa|gu|or)$/.test(c || '');
            }
            function isIndianMultiAudio(it) {
                if (!it)
                    return false;
                var langs = getLangStrings(it);
                var uniq = {};
                var indianCount = 0;
                var hasForeignOrEng = false;
                for (var i = 0; i < langs.length; i++) {
                    var c = Lang.norm(langs[i]) || String(langs[i]).toLowerCase();
                    if (c && c !== 'unknown' && !uniq[c]) {
                        uniq[c] = true;
                        if (isIndianLangCode(c))
                            indianCount++;
                        else
                            hasForeignOrEng = true;
                    }
                }
                if (indianCount >= 2)
                    return true;
                if (indianCount >= 1 && hasForeignOrEng)
                    return true;
                return false;
            }
            function isMultiAudioCandidate(it) {
                if (!it)
                    return false;
                if (isIndianMultiAudio(it))
                    return true;
                var cat = String(it._origCategory || it.category || '');
                var langs = getLangStrings(it);
                var uniq = {};
                var uniqCount = 0;
                for (var i = 0; i < langs.length; i++) {
                    var c = Lang.norm(langs[i]) || String(langs[i]).toLowerCase();
                    if (c && c !== 'unknown' && !uniq[c]) {
                        uniq[c] = true;
                        uniqCount++;
                    }
                }
                if (uniqCount >= 3)
                    return true;
                if (langs.length === 0 && /dubbed\s*in\s*hindi|dual\s*audio|multi/i.test(cat))
                    return true;
                return false;
            }
            function isEligibleNewlyAdded(it) {
                if (!it || !it.id)
                    return false;
                var t = String(it.title || '').trim();
                if (!t || /^#?\d+$/.test(t))
                    return false;
                var y = parseInt(it.year, 10);
                if (!y || !isFinite(y) || y < curYear - 1 || y > curYear + 1)
                    return false;
                return true;
            }
            function isFreshSectionTitle(cat) {
                return /^(?:featured|south indian|search results)$/i.test(String(cat || '').trim()) ||
                    /new\s*on|recently\s*added|latest|top\s*10|trending|tamil-language|featured\s*originals/i.test(String(cat || ''));
            }
            function sortNewlyAdded(list, preferMulti) {
                return (list || []).filter(isEligibleNewlyAdded).slice().sort(function (a, b) {
                    var fsA = a._firstSeenAt || 0;
                    var fsB = b._firstSeenAt || 0;
                    var langA = preferredLanguageRank(a);
                    var langB = preferredLanguageRank(b);
                    if (langA !== langB)
                        return langA - langB;
                    if (fsB !== fsA)
                        return fsB - fsA;
                    var yA = parseInt(a && a.year, 10) || 0;
                    var yB = parseInt(b && b.year, 10) || 0;
                    if (yB !== yA)
                        return yB - yA;
                    var secA = isFreshSectionTitle(a && (a._origCategory || a.category)) ? 1 : 0;
                    var secB = isFreshSectionTitle(b && (b._origCategory || b.category)) ? 1 : 0;
                    if (secB !== secA)
                        return secB - secA;
                    if (preferMulti) {
                        var indA = isIndianMultiAudio(a) ? 3 : (!isEnglishOrigin(a) ? 2 : (hasTamilAudioTrack(a) ? 1 : 0));
                        var indB = isIndianMultiAudio(b) ? 3 : (!isEnglishOrigin(b) ? 2 : (hasTamilAudioTrack(b) ? 1 : 0));
                        if (indB !== indA)
                            return indB - indA;
                    }
                    else {
                        var pureEngA = !isIndianMultiAudio(a) ? 1 : 0;
                        var pureEngB = !isIndianMultiAudio(b) ? 1 : 0;
                        if (pureEngB !== pureEngA)
                            return pureEngB - pureEngA;
                        var sA = countUniqLangs(a) <= 2 ? 1 : 0;
                        var sB = countUniqLangs(b) <= 2 ? 1 : 0;
                        if (sB !== sA)
                            return sB - sA;
                    }
                    var imA = parseFloat(a && a.imdbRating) || 0;
                    var imB = parseFloat(b && b.imdbRating) || 0;
                    if (imB !== imA)
                        return imB - imA;
                    return (a._arrivalIdx || 0) - (b._arrivalIdx || 0);
                });
            }
            function isNewRelease(it) {
                var y = parseInt(it.year, 10);
                if (y >= curYear - 1)
                    return true;
                return /new\s*on|latest|recently\s*added|just\s*added|fresh|featured/i.test(String(it._origCategory || it.category || ''));
            }
            function imdbValue(it) {
                var v = parseFloat(it && it.imdbRating);
                return (!isNaN(v) && v > 0) ? v : 0;
            }
            function rankScore(it) {
                var im = imdbValue(it);
                var cat = String((it && (it._origCategory || it.category)) || '');
                var badgeBoost = /oscar|critically\s*acclaimed|filmfare|award/i.test(cat) ? 0.6 : (/top\s*10|blockbuster/i.test(cat) ? 0.3 : 0);
                var yr = parseInt(it && it.year, 10) || 0;
                return (im > 0 ? (100 + im * 10) : (badgeBoost * 10)) + (yr >= curYear - 1 ? 2 : 0);
            }
            function sortByImdb(list) {
                return (list || []).slice().sort(function (a, b) {
                    return rankScore(b) - rankScore(a);
                });
            }
            // Build deduplicated pools across unified items filtered by mode
            var tamilAll = [];
            var southAll = [];
            var engTamilDubAll = [];
            var fullEngAll = [];
            var otherCatsOrder = [];
            var otherCatsMap = {};
            var seenGlobal = {};
            var newlyPools = {
                tamil: { movie: [], series: [] },
                english: { movie: [], series: [] },
                multi: { movie: [], series: [] },
                south: { movie: [], series: [] }
            };
            function mergeIntoPool(pool, item) {
                if (!item || !item.id)
                    return;
                for (var i = 0; i < pool.length; i++) {
                    if (String(pool[i].id) === String(item.id))
                        return;
                }
                pool.push(item);
            }
            unifiedPool.forEach(function (it) {
                if (isSouthernRowOrLang(it))
                    return;
                if (!matchesMode(it))
                    return;
                var mKey = it.type === 'series' ? 'series' : 'movie';
                if (hasExplicitNonTamilTrack(it) && it._fromTamilSearch) {
                    var nonTaCat = 'Hindi & Other Picks';
                    if (!otherCatsMap[nonTaCat]) {
                        otherCatsMap[nonTaCat] = [];
                        otherCatsOrder.push(nonTaCat);
                    }
                    otherCatsMap[nonTaCat].push(Object.assign({}, it, { category: nonTaCat, _isTamil: false, _fromTamilSearch: false }));
                }
                if (isTamilPrimary(it)) {
                    it._isTamil = true;
                    mergeIntoPool(tamilAll, it);
                    mergeIntoPool(newlyPools.tamil[mKey], it);
                }
                else if (isSouthernRowOrLang(it)) {
                    mergeIntoPool(southAll, it);
                    mergeIntoPool(newlyPools.south[mKey], it);
                }
                else {
                    if (isMultiAudioCandidate(it))
                        mergeIntoPool(newlyPools.multi[mKey], it);
                    if (isEnglishOrigin(it)) {
                        mergeIntoPool(newlyPools.english[mKey], it);
                        if (hasTamilAudioTrack(it))
                            mergeIntoPool(engTamilDubAll, it);
                        else
                            mergeIntoPool(fullEngAll, it);
                    }
                }
            });
            filteredMain = filteredMain.filter(function (it) {
                return !isSouthernRowOrLang(it);
            });
            filteredMain.forEach(function (it) {
                var cat = it._origCategory || it.category || 'Featured';
                // Preserve non-Tamil-primary server rows in otherCats below as full browse shelves
                if (!/\btamil\b|south\s*indian/i.test(cat)) {
                    if (!otherCatsMap[cat]) {
                        otherCatsMap[cat] = [];
                        otherCatsOrder.push(cat);
                    }
                    otherCatsMap[cat].push(it);
                }
            });
            function dedupCat(list, catName, maxLen) {
                var seen = {};
                var res = [];
                (list || []).forEach(function (src) {
                    if (!src || !src.id || seen[src.id])
                        return;
                    seen[src.id] = true;
                    seenGlobal[src.id] = true;
                    res.push(Object.assign({}, src, { category: catName }));
                });
                return maxLen ? res.slice(0, maxLen) : res;
            }
            var finalItems = [];
            function pushRow(list, title, maxLen, doRotate) {
                var arr = doRotate ? rotateTail(list, 3) : list;
                var items = dedupCat(arr, title, maxLen || 24);
                if (items.length)
                    finalItems = finalItems.concat(items);
            }
            function pickNewReleases(pool) {
                var list = pool || [];
                var hits = list.filter(isNewRelease);
                if (hits.length >= 4 || hits.length >= list.length)
                    return hits;
                var byYear = list.slice().sort(function (a, b) {
                    return (parseInt(b && b.year, 10) || 0) - (parseInt(a && a.year, 10) || 0);
                });
                var seenIds = {};
                var res = hits.slice();
                res.forEach(function (x) { if (x && x.id)
                    seenIds[String(x.id)] = true; });
                for (var i = 0; i < byYear.length && res.length < Math.min(8, list.length); i++) {
                    var c = byYear[i];
                    if (c && c.id && !seenIds[String(c.id)]) {
                        seenIds[String(c.id)] = true;
                        res.push(c);
                    }
                }
                return res;
            }
            // ---------------- PRIORITY TOP SHELVES: 4x NEWLY ADDED (MOVIES & WEB SERIES SEPARATE, MAX 10 EACH) ----------------
            var multiEligibleM = sortNewlyAdded(newlyPools.multi.movie, true).filter(function (x) {
                return isIndianMultiAudio(x);
            });
            var multiFallbackM = sortNewlyAdded(newlyPools.multi.movie, true);
            var multiMovieTop = (multiEligibleM.length ? multiEligibleM : multiFallbackM).slice(0, 10);
            var multiEligibleS = sortNewlyAdded(newlyPools.multi.series, true).filter(function (x) {
                return isIndianMultiAudio(x);
            });
            var multiFallbackS = sortNewlyAdded(newlyPools.multi.series, true);
            var multiSeriesTop = (multiEligibleS.length ? multiEligibleS : multiFallbackS).slice(0, 10);
            var usedMultiIds = {};
            multiMovieTop.concat(multiSeriesTop).forEach(function (x) { if (x && x.id)
                usedMultiIds[String(x.id)] = true; });
            function pickDistinctEnglish(pool) {
                var sorted = sortNewlyAdded(pool, false);
                var pureDistinct = sorted.filter(function (x) { return x && x.id && !usedMultiIds[String(x.id)] && !isIndianMultiAudio(x); });
                if (pureDistinct.length >= 10)
                    return pureDistinct.slice(0, 10);
                var seenE = {};
                var out = pureDistinct.slice();
                out.forEach(function (x) { seenE[String(x.id)] = true; });
                for (var d = 0; d < sorted.length && out.length < 10; d++) {
                    var dc = sorted[d];
                    if (dc && dc.id && !usedMultiIds[String(dc.id)] && !seenE[String(dc.id)]) {
                        seenE[String(dc.id)] = true;
                        out.push(dc);
                    }
                }
                for (var i = 0; i < sorted.length && out.length < 10; i++) {
                    var c = sorted[i];
                    if (c && c.id && !seenE[String(c.id)]) {
                        seenE[String(c.id)] = true;
                        out.push(c);
                    }
                }
                return out;
            }
            var newlyRows = [
                { title: 'NEWLY added ( Tamil ) — Movies', kind: 'movie', items: sortNewlyAdded(newlyPools.tamil.movie, false).slice(0, 10) },
                { title: 'NEWLY added ( Tamil ) — Web Series', kind: 'series', items: sortNewlyAdded(newlyPools.tamil.series, false).slice(0, 10) },
                { title: 'NEWLY added ( English ) — Movies', kind: 'movie', items: pickDistinctEnglish(newlyPools.english.movie) },
                { title: 'NEWLY added ( English ) — Web Series', kind: 'series', items: pickDistinctEnglish(newlyPools.english.series) },
                { title: 'NEWLY added ( Multi ) — Movies', kind: 'movie', items: multiMovieTop },
                { title: 'NEWLY added ( Multi ) — Web Series', kind: 'series', items: multiSeriesTop },
                { title: 'NEWLY added ( Southern indie ) — Movies', kind: 'movie', items: sortNewlyAdded(newlyPools.south.movie, false).slice(0, 10) },
                { title: 'NEWLY added ( Southern indie ) — Web Series', kind: 'series', items: sortNewlyAdded(newlyPools.south.series, false).slice(0, 10) }
            ];
            newlyRows.forEach(function (row) {
                if (mode === 'movie' && row.kind !== 'movie')
                    return;
                if ((mode === 'series' || mode === 'show') && row.kind !== 'series')
                    return;
                if (row.items && row.items.length)
                    pushRow(row.items, row.title, 10, false);
            });
            var pushedServerCats = {};
            // ---------------- TIER 1: TAMIL (PRIMARY) & SOUTH INDIAN (SEPARATE) ----------------
            if (tamilAll.length === 1) {
                if (String(ott || '').toLowerCase() === 'hs') {
                    ['Hotstar Specials', 'Trending Now', 'Originals', 'Movies'].forEach(function (hsCat) {
                        if (otherCatsMap[hsCat] && otherCatsMap[hsCat].length) {
                            pushRow(otherCatsMap[hsCat], hsCat, 24, false);
                            pushedServerCats[hsCat] = true;
                        }
                    });
                }
            }
            else if (tamilAll.length > 1) {
                var tamilNew = pickNewReleases(tamilAll);
                var tamilNewHighImdb = sortByImdb(tamilNew.length ? tamilNew : tamilAll.slice(0, 12));
                var tamilAllTimeImdb = sortByImdb(tamilAll);
                var tamilSeries = tamilAll.filter(function (x) { return x.type === 'series'; });
                var tamilRetro = tamilAll.filter(function (x) { var y = parseInt(x.year, 10); return y > 1950 && y <= 2012; });
                pushRow(tamilNewHighImdb, 'Top IMDb New Releases — Tamil', 20, false);
                pushRow(tamilAllTimeImdb, 'All-Time High IMDb — Tamil', 20, false);
                if (tamilAll.length >= 4) {
                    pushRow(rotateTail(tamilAll, 4), 'Top Trending in Tamil', 24, false);
                }
                if (mode !== 'movie' && tamilSeries.length) {
                    pushRow(tamilSeries, 'Top Web Series — Tamil', 20, true);
                }
                if (tamilRetro.length) {
                    pushRow(sortByImdb(tamilRetro), 'Retro Hits & Classics — Tamil', 20, false);
                }
            }
            if (southAll.length === 1) {
                pushRow(southAll, 'Top IMDb New Releases — South Indian', 20, false);
            }
            else if (southAll.length > 1) {
                var southNew = pickNewReleases(southAll);
                var southNewImdb = sortByImdb(southNew.length ? southNew : southAll);
                pushRow(southNewImdb, 'Top IMDb New Releases — South Indian', 20, false);
                pushRow(southAll, 'South Indian Blockbusters & Hits', 24, true);
            }
            // ---------------- TIER 2: ENGLISH WITH TAMIL DUBS (SAME STRUCTURE) ----------------
            if (engTamilDubAll.length > 1) {
                var dubNew = pickNewReleases(engTamilDubAll);
                pushRow(sortByImdb(dubNew.length ? dubNew : engTamilDubAll), 'Top IMDb New Releases — English (Tamil Dubbed)', 20, false);
                pushRow(sortByImdb(engTamilDubAll), 'All-Time High IMDb — English (Tamil Dubbed)', 20, false);
                if (engTamilDubAll.length >= 4) {
                    pushRow(rotateTail(engTamilDubAll, 3), 'Blockbusters & Series — English (Tamil Dubbed)', 24, false);
                }
            }
            // ---------------- TIER 3: FULL ENGLISH CATEGORIES (SAME STRUCTURE) ----------------
            if (fullEngAll.length > 1) {
                var engNew = pickNewReleases(fullEngAll);
                var engNewImdb = sortByImdb(engNew.length ? engNew : fullEngAll.slice(0, 20));
                var engAllTimeImdb = sortByImdb(fullEngAll);
                var engSeries = fullEngAll.filter(function (x) { return x.type === 'series'; });
                pushRow(engNewImdb, 'Top IMDb New Releases — English', 20, false);
                pushRow(engAllTimeImdb, 'All-Time High IMDb — English', 20, false);
                if (mode !== 'movie' && engSeries.length) {
                    pushRow(engSeries, 'Top Web Series — English', 20, true);
                }
            }
            // ---------------- REMAINING DYNAMIC SERVER CATEGORIES ----------------
            rotateTail(otherCatsOrder, 0).forEach(function (cat) {
                if (pushedServerCats[cat])
                    return;
                if (/new\s*on|latest|featured/i.test(cat))
                    return;
                pushRow(otherCatsMap[cat], cat, 24, false);
            });
            if (!finalItems.length)
                return filteredMain;
            // Stable language-first ordering across all shelves: Hindi, English, Punjabi, then other/unknown audio.
            return finalItems.map(function (item, index) {
                return { item: item, rank: preferredLanguageRank(item), index: index };
            }).sort(function (a, b) {
                return a.rank - b.rank || a.index - b.index;
            }).map(function (entry) { return entry.item; });
        },
        organizeTamilCatalog: function (mainItems, tamilSearchItems, mode, ott) {
            return this.organizeCatalogTiers(mainItems, tamilSearchItems, mode, ott);
        },
        _mainAllCache: {},
        _hsSeedInFlight: null,
        _hsExpandInFlight: false,
        _hsExpandedThisLaunch: {},
        _launchExtraCache: {},
        _getAddedLedger: function (ott) {
            var key = 'nm_added_ledger_v1_' + String(ott || 'nf').toLowerCase().trim();
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.get === 'function') {
                try {
                    var raw = NM.storage.get(key);
                    if (raw) {
                        var parsed = JSON.parse(raw);
                        if (parsed && typeof parsed === 'object') {
                            parsed.seenAt = parsed.seenAt && typeof parsed.seenAt === 'object' ? parsed.seenAt : {};
                            parsed.items = parsed.items && typeof parsed.items === 'object' ? parsed.items : {};
                            return parsed;
                        }
                    }
                }
                catch (e) { }
            }
            return { bootstrapped: false, seenAt: {}, items: {} };
        },
        _saveAddedLedger: function (ott, ledger) {
            if (!ledger || typeof NM === 'undefined' || !NM.storage || typeof NM.storage.set !== 'function')
                return;
            var key = 'nm_added_ledger_v1_' + String(ott || 'nf').toLowerCase().trim();
            try {
                // Bound ledger.items to top 160 most recently seen entries
                var itemIds = Object.keys(ledger.items || {});
                if (itemIds.length > 160) {
                    itemIds.sort(function (a, b) {
                        return ((ledger.items[b] && ledger.items[b].firstSeenAt) || 0) - ((ledger.items[a] && ledger.items[a].firstSeenAt) || 0);
                    });
                    var trimmedItems = {};
                    itemIds.slice(0, 160).forEach(function (id) { trimmedItems[id] = ledger.items[id]; });
                    ledger.items = trimmedItems;
                }
                // Preserve seen IDs across larger history so evicted old items aren't promoted back to #1
                var seenKeys = Object.keys(ledger.seenAt || {});
                if (seenKeys.length > 4500) {
                    var cutoff = (ledger.baselineTs || 0);
                    seenKeys.sort(function (a, b) { return (ledger.seenAt[b] || 0) - (ledger.seenAt[a] || 0); });
                    var trimmedSeen = {};
                    seenKeys.slice(0, 4200).forEach(function (id) { trimmedSeen[id] = ledger.seenAt[id]; });
                    ledger.seenAt = trimmedSeen;
                    ledger.evictedBaseline = true;
                    if (!cutoff)
                        ledger.baselineTs = Date.now() - 86400000;
                }
                NM.storage.set(key, JSON.stringify(ledger));
            }
            catch (e) { }
        },
        _launchSessionState: {},
        _syncNewlyAddedLedger: function (ott, candidates) {
            if (!ott)
                return [];
            var keyOtt = String(ott).toLowerCase().trim();
            var ledger = this._getAddedLedger(keyOtt);
            var isBootstrap = !ledger.bootstrapped;
            var scanNow = Date.now();
            var minFreshYear = (new Date(scanNow)).getFullYear() - 1;
            var sess = this._launchSessionState[keyOtt];
            if (!sess || Math.abs(scanNow - sess.startedAt) > 3600000) {
                sess = {
                    startedAt: scanNow,
                    isBootstrapSession: isBootstrap,
                    assignTs: isBootstrap ? (scanNow - 86400000) : scanNow
                };
                this._launchSessionState[keyOtt] = sess;
            }
            var assignTs = sess.assignTs;
            if (isBootstrap && !ledger.baselineTs)
                ledger.baselineTs = assignTs;
            var dirty = isBootstrap;
            function isFreshYearItem(it) {
                var y = parseInt(it && it.year, 10);
                return !!(y && isFinite(y) && y >= minFreshYear);
            }
            function compactLedgerRecord(it, fsTs) {
                return {
                    id: String(it.id),
                    title: it.title || '',
                    type: it.type === 'series' ? 'series' : 'movie',
                    year: it.year || '',
                    image: it.image || '',
                    backdrop: it.backdrop || '',
                    d_lang: it.d_lang || '',
                    _lang: Array.isArray(it._lang) ? it._lang : [],
                    languages: Array.isArray(it.languages) ? it.languages : [],
                    imdbRating: it.imdbRating || 0,
                    _origCategory: it._origCategory || it.category || '',
                    _isTamil: !!it._isTamil,
                    _fromTamilSearch: !!it._fromTamilSearch,
                    _southOrigin: !!it._southOrigin,
                    _ott: it._ott || keyOtt,
                    firstSeenAt: fsTs
                };
            }
            var liveIds = {};
            (candidates || []).forEach(function (it) {
                if (!it || !it.id)
                    return;
                var k = String(it.id);
                liveIds[k] = true;
                var prevTs = ledger.seenAt[k];
                if (!prevTs || !isFinite(prevTs)) {
                    var newTs = (sess.isBootstrapSession || ledger.evictedBaseline) ? (ledger.baselineTs || assignTs) : assignTs;
                    ledger.seenAt[k] = newTs;
                    it._firstSeenAt = newTs;
                    if (isFreshYearItem(it) || !Object.keys(ledger.items).length) {
                        ledger.items[k] = compactLedgerRecord(it, newTs);
                    }
                    dirty = true;
                }
                else {
                    it._firstSeenAt = prevTs;
                    // Merge updated metadata into saved ledger entry without altering its original firstSeenAt!
                    if (ledger.items[k] || (isFreshYearItem(it) && prevTs > (scanNow - 80000000))) {
                        var prevRec = ledger.items[k] || {};
                        ledger.items[k] = {
                            id: k,
                            title: (!it.title || /^#?\d+$/.test(it.title)) ? (prevRec.title || it.title || '') : it.title,
                            type: it.type === 'movie' ? 'movie' : (it.type === 'series' ? 'series' : (prevRec.type || 'movie')),
                            year: it.year || prevRec.year || '',
                            image: it.image || prevRec.image || '',
                            backdrop: it.backdrop || prevRec.backdrop || '',
                            d_lang: it.d_lang || prevRec.d_lang || '',
                            _lang: (Array.isArray(it._lang) && it._lang.length) ? it._lang : (prevRec._lang || []),
                            languages: (Array.isArray(it.languages) && it.languages.length) ? it.languages : (prevRec.languages || []),
                            imdbRating: it.imdbRating || prevRec.imdbRating || 0,
                            _origCategory: it._origCategory || it.category || prevRec._origCategory || '',
                            _isTamil: !!(it._isTamil || prevRec._isTamil),
                            _fromTamilSearch: !!(it._fromTamilSearch || prevRec._fromTamilSearch),
                            _southOrigin: !!(it._southOrigin || prevRec._southOrigin),
                            _ott: it._ott || prevRec._ott || keyOtt,
                            firstSeenAt: prevTs
                        };
                        dirty = true;
                    }
                }
            });
            if (isBootstrap) {
                ledger.bootstrapped = true;
                dirty = true;
            }
            if (dirty)
                this._saveAddedLedger(keyOtt, ledger);
            var recovered = [];
            Object.keys(ledger.items || {}).forEach(function (id) {
                if (liveIds[id])
                    return;
                var rec = ledger.items[id];
                if (!rec || !rec.id)
                    return;
                if (!isFreshYearItem(rec))
                    return;
                recovered.push(Object.assign({}, rec, {
                    _firstSeenAt: ledger.seenAt[id] || rec.firstSeenAt || assignTs
                }));
            });
            return recovered;
        },
        _updateLedgerItemMeta: function (ott, it) {
            if (!ott || !it || !it.id)
                return;
            var keyOtt = String(ott).toLowerCase().trim();
            var ledger = this._getAddedLedger(keyOtt);
            var k = String(it.id);
            if (!ledger.items || !ledger.items[k])
                return;
            var rec = ledger.items[k];
            var changed = false;
            if (it.title && !/^#?\d+$/.test(it.title) && rec.title !== it.title) {
                rec.title = it.title;
                changed = true;
            }
            if (it.type && rec.type !== it.type) {
                rec.type = it.type;
                changed = true;
            }
            if (it.year && !rec.year) {
                rec.year = it.year;
                changed = true;
            }
            if (it.d_lang && !rec.d_lang) {
                rec.d_lang = it.d_lang;
                changed = true;
            }
            if (Array.isArray(it._lang) && it._lang.length && (!rec._lang || !rec._lang.length)) {
                rec._lang = it._lang;
                changed = true;
            }
            if (Array.isArray(it.languages) && it.languages.length && (!rec.languages || !rec.languages.length)) {
                rec.languages = it.languages;
                changed = true;
            }
            if (it.imdbRating && !rec.imdbRating) {
                rec.imdbRating = it.imdbRating;
                changed = true;
            }
            if (changed)
                this._saveAddedLedger(keyOtt, ledger);
        },
        _launchSearchCache: {},
        _modeHydrateCache: {},
        _bgHydrateActive: {},
        _enqueueBgCatalogHydration: function (list, keyOtt) {
            if (!Array.isArray(list) || !list.length || typeof NM === 'undefined' || typeof NM.post !== 'function')
                return;
            var self = this;
            var queue = list.slice();
            var idx = 0;
            var updatedCount = 0;
            if (this._bgHydrateActive[keyOtt])
                return;
            this._bgHydrateActive[keyOtt] = true;
            function nextBatch() {
                if (typeof NM !== 'undefined' && NM.storage && String(NM.storage.getOtt() || 'nf').toLowerCase() !== keyOtt) {
                    self._bgHydrateActive[keyOtt] = false;
                    return;
                }
                if (typeof Nav !== 'undefined' && typeof Player !== 'undefined' && Nav.has(Player)) {
                    setTimeout(nextBatch, 1500);
                    return;
                }
                var batch = queue.slice(idx, idx + 4);
                idx += 4;
                if (!batch.length) {
                    self._bgHydrateActive[keyOtt] = false;
                    if (updatedCount > 0 && typeof Home !== 'undefined' && typeof Home.scheduleCuratedTierSync === 'function') {
                        Home.scheduleCuratedTierSync();
                    }
                    return;
                }
                Promise.all(batch.map(function (it) {
                    return NM.post(it.id, '', keyOtt, true).then(function (pData) {
                        if (!pData || (!pData.title && !pData.title_name))
                            return it;
                        var parsed = self.parsePostResponse(pData, keyOtt);
                        if (parsed.title)
                            it.title = parsed.title;
                        if (parsed.type)
                            it.type = parsed.type;
                        if (parsed.d_lang)
                            it.d_lang = parsed.d_lang;
                        if (parsed._lang)
                            it._lang = parsed._lang;
                        if (parsed.languages)
                            it.languages = parsed.languages;
                        if (parsed.year)
                            it.year = parsed.year;
                        if (parsed.imdbRating)
                            it.imdbRating = parsed.imdbRating;
                        if (typeof self._updateLedgerItemMeta === 'function')
                            self._updateLedgerItemMeta(keyOtt, it);
                        updatedCount++;
                        return it;
                    }).catch(function () { return it; });
                })).then(function () {
                    if (updatedCount > 0 && updatedCount % 12 === 0 && typeof Home !== 'undefined' && typeof Home.scheduleCuratedTierSync === 'function') {
                        Home.scheduleCuratedTierSync();
                    }
                    setTimeout(nextBatch, 60);
                });
            }
            setTimeout(nextBatch, 80);
        },
        _fetchMultiOttFreshExtras: function (ott, tamilSearchItems, mainItems, modeKey) {
            var keyOtt = String(ott || 'nf').toLowerCase().trim();
            var mKey = String(modeKey || 'all').toLowerCase();
            var self = this;
            if (typeof NM === 'undefined' || typeof NM.search !== 'function') {
                return Promise.resolve([]);
            }
            if (!this._launchSearchCache[keyOtt]) {
                var curYearNum = getEffectiveYear();
                var curYear = String(curYearNum);
                var prevYear = String(curYearNum - 1);
                var isHs = keyOtt === 'hs';
                var queries = isHs
                    ? [
                        { q: curYear, kind: 'fresh' },
                        { q: 'Avatar', kind: 'fresh' },
                        { q: 'Predator', kind: 'fresh' },
                        { q: 'Alien', kind: 'fresh' },
                        { q: 'Moana', kind: 'fresh' },
                        { q: 'Zootopia', kind: 'fresh' },
                        { q: 'Kerala Crime Files', kind: 'south' },
                        { q: 'Empuraan', kind: 'south' },
                        { q: 'Thudarum', kind: 'south' },
                        { q: 'Padakkalam', kind: 'south' },
                        { q: 'Subham', kind: 'south' },
                        { q: 'Telugu', kind: 'south' }
                    ]
                    : [
                        { q: curYear, kind: 'fresh' },
                        { q: prevYear, kind: 'fresh' },
                        { q: 'Telugu', kind: 'south' },
                        { q: 'Malayalam', kind: 'south' },
                        { q: 'Kannada', kind: 'south' }
                    ];
                this._launchSearchCache[keyOtt] = Promise.all(queries.map(function (spec) {
                    return NM.search(spec.q, keyOtt).then(function (d) {
                        return { kind: spec.kind, items: self.parseSearchResponse(d) };
                    }).catch(function () { return { kind: spec.kind, items: [] }; });
                })).then(function (batches) {
                    var tamilBase = {};
                    (tamilSearchItems || []).forEach(function (t) {
                        if (!t)
                            return;
                        var k = baseTitleKey(t._rawTitle || t.title || '');
                        if (k)
                            tamilBase[k] = true;
                        if (t.id)
                            tamilBase[String(t.id)] = true;
                    });
                    var rawExtras = [];
                    var southLists = [];
                    batches.forEach(function (b) {
                        var list = b.kind === 'south' ? consolidateLanguageVariants(b.items || []) : (b.items || []);
                        var prepared = [];
                        list.forEach(function (x) {
                            if (!x || !x.id)
                                return;
                            var copy = Object.assign({}, x, { _ott: keyOtt });
                            if (b.kind === 'south') {
                                var bk = baseTitleKey(copy._rawTitle || copy.title || '');
                                // Skip dubbed variants of a Tamil title already represented in Tamil tier
                                if (bk && tamilBase[bk] && !/premalu|manjummel|save\s*the\s*tigers|kerala\s*crime/i.test(copy.title || ''))
                                    return;
                                copy._southOrigin = true;
                                copy.category = 'South Indian';
                                prepared.push(copy);
                            }
                            else {
                                copy._fromFreshYearSearch = true;
                                rawExtras.push(copy);
                            }
                        });
                        if (b.kind === 'south' && prepared.length)
                            southLists.push(prepared);
                    });
                    // Interleave Telugu / Malayalam / Kannada (or HS South) round-robin so one old batch cannot starve others
                    var sIdx = 0;
                    var sMore = true;
                    while (sMore) {
                        sMore = false;
                        for (var sb = 0; sb < southLists.length; sb++) {
                            if (sIdx < southLists[sb].length) {
                                rawExtras.push(southLists[sb][sIdx]);
                                sMore = true;
                            }
                        }
                        sIdx++;
                    }
                    return rawExtras;
                }).catch(function () { return []; });
            }
            return this._launchSearchCache[keyOtt].then(function (rawExtras) {
                var cacheSlot = keyOtt + '_' + mKey;
                if (typeof NM.post !== 'function' || self._modeHydrateCache[cacheSlot])
                    return rawExtras;
                self._modeHydrateCache[cacheSlot] = true;
                var needHydrate = [];
                var qSeen = {};
                function queueBudget(pool, maxAdd) {
                    var added = 0;
                    for (var i = 0; i < (pool || []).length && added < maxAdd; i++) {
                        var item = pool[i];
                        if (!item || !item.id)
                            continue;
                        var k = String(item.id);
                        if (qSeen[k])
                            continue;
                        var cachedM = (NM.storage && typeof NM.storage.getMeta === 'function') ? NM.storage.getMeta(k) : null;
                        if (cachedM && cachedM.t && !/^#?\d+$/.test(cachedM.t) && cachedM.y && Array.isArray(cachedM.ls) && cachedM.ls.length && cachedM.ty)
                            continue;
                        qSeen[k] = true;
                        needHydrate.push(item);
                        added++;
                    }
                }
                function interleaveBySection(list) {
                    var order = [];
                    var buckets = {};
                    (list || []).forEach(function (it) {
                        if (!it || !it.id)
                            return;
                        var cat = String(it._origCategory || it.category || 'Featured');
                        if (!buckets[cat]) {
                            buckets[cat] = [];
                            order.push(cat);
                        }
                        buckets[cat].push(it);
                    });
                    var out = [];
                    var idx = 0;
                    var more = true;
                    while (more) {
                        more = false;
                        for (var c = 0; c < order.length; c++) {
                            var arr = buckets[order[c]];
                            if (idx < arr.length) {
                                out.push(arr[idx]);
                                more = true;
                            }
                        }
                        idx++;
                    }
                    return out;
                }
                var mainPriority = interleaveBySection((mainItems || []).filter(function (m) {
                    var cat = m && (m._origCategory || m.category || '') || '';
                    return m && !m.isContinueWatching && (/^(?:featured|series|originals)$/i.test(cat) ||
                        /new\s*on|recently\s*added|latest|top\s*10|tamil-language|hotstar\s*specials|only\s*on\s*netflix|limited\s*series|featured\s*originals|emmy\s*nominees/i.test(cat));
                }));
                var mainFresh = interleaveBySection((mainItems || []).filter(function (m) {
                    var cat = m && (m._origCategory || m.category || '') || '';
                    return m && !m.isContinueWatching && /high\s*on\s*drama|sci-fi|comedy\s*movies|action|drama\s*series|trending|indian|movies|series/i.test(cat);
                }));
                var southExtras = rawExtras.filter(function (x) { return x._southOrigin; });
                var yearExtras = rawExtras.filter(function (x) { return x._fromFreshYearSearch; });
                if (mKey === 'series' || mKey === 'show') {
                    queueBudget(mainPriority.filter(function (m) { return m.type === 'series'; }), 24);
                    queueBudget(mainFresh.filter(function (m) { return m.type === 'series'; }), 14);
                    queueBudget(yearExtras.filter(function (x) { return x.type === 'series'; }), 12);
                    queueBudget(southExtras, 10);
                    queueBudget(tamilSearchItems, 6);
                }
                else if (mKey === 'movie') {
                    queueBudget(mainPriority.filter(function (m) { return m.type !== 'series'; }), 24);
                    queueBudget(mainFresh.filter(function (m) { return m.type !== 'series'; }), 12);
                    queueBudget(yearExtras, 14);
                    queueBudget(southExtras, 10);
                    queueBudget(tamilSearchItems, 6);
                }
                else {
                    queueBudget(mainPriority.filter(function (m) { return m.type !== 'series'; }), 24);
                    queueBudget(mainPriority.filter(function (m) { return m.type === 'series'; }), 18);
                    queueBudget(yearExtras, 16);
                    queueBudget(mainFresh, 12);
                    queueBudget(southExtras, 10);
                    queueBudget(tamilSearchItems, 6);
                }
                if (!needHydrate.length)
                    return rawExtras;
                // Keep UI unblocked: synchronously enrich only a tiny seed (<= 8) lacking basic year/lang, and stream the rest in background.
                var fastSeed = [];
                var bgRest = [];
                for (var hi = 0; hi < needHydrate.length; hi++) {
                    var hIt = needHydrate[hi];
                    var lacksBasic = !hIt.year || (!hIt.d_lang && (!hIt._lang || !hIt._lang.length));
                    if (lacksBasic && fastSeed.length < 8)
                        fastSeed.push(hIt);
                    else
                        bgRest.push(hIt);
                }
                if (bgRest.length)
                    self._enqueueBgCatalogHydration(bgRest, keyOtt);
                if (!fastSeed.length)
                    return rawExtras;
                return Promise.all(fastSeed.map(function (it) {
                    return NM.post(it.id, '', keyOtt, false).then(function (pData) {
                        if (!pData || (!pData.title && !pData.title_name))
                            return it;
                        var parsed = self.parsePostResponse(pData, keyOtt);
                        if (parsed.title)
                            it.title = parsed.title;
                        if (parsed.type)
                            it.type = parsed.type;
                        if (parsed.d_lang)
                            it.d_lang = parsed.d_lang;
                        if (parsed._lang)
                            it._lang = parsed._lang;
                        if (parsed.languages)
                            it.languages = parsed.languages;
                        if (parsed.year)
                            it.year = parsed.year;
                        if (parsed.imdbRating)
                            it.imdbRating = parsed.imdbRating;
                        return it;
                    }).catch(function () { return it; });
                })).then(function () { return rawExtras; });
            });
        },
        _isVerifiedHsPoolItem: function (x) {
            if (!x || !x.id)
                return false;
            if (String(x.id) === '1971001851')
                return true;
            var arr = [].concat(Array.isArray(x._lang) ? x._lang : [], Array.isArray(x.languages) ? x.languages : []);
            if (!arr.length)
                return false;
            var hasTa = (x.d_lang && Lang.norm(x.d_lang) === 'ta');
            var hasEn = false;
            for (var i = 0; i < arr.length; i++) {
                var s = typeof arr[i] === 'string' ? arr[i] : (arr[i] && (arr[i].s || arr[i].l || arr[i].name || arr[i].label) || '');
                if (!s)
                    continue;
                var code = Lang.norm(s);
                if (code === 'ta' || /\btam\b|tamil/i.test(s))
                    hasTa = true;
                if (code === 'en' || /\beng\b|english/i.test(s))
                    hasEn = true;
            }
            return hasTa && !hasEn;
        },
        _getHsStoredPool: function () {
            if (typeof NM === 'undefined' || !NM.storage || typeof NM.storage.get !== 'function')
                return [];
            try {
                var raw = NM.storage.get('hs_pool_items_v2');
                var arr = raw ? JSON.parse(raw) : [];
                var self = this;
                return Array.isArray(arr) ? arr.filter(function (x) { return self._isVerifiedHsPoolItem(x); }) : [];
            }
            catch (e) {
                return [];
            }
        },
        _saveHsPoolItems: function (items) {
            if (typeof NM === 'undefined' || !NM.storage || typeof NM.storage.set !== 'function' || !Array.isArray(items))
                return;
            try {
                var self = this;
                var cur = this._getHsStoredPool();
                var byId = {};
                cur.forEach(function (x) { if (x && x.id)
                    byId[String(x.id)] = x; });
                items.forEach(function (x) {
                    if (!x || !x.id || !self._isVerifiedHsPoolItem(x))
                        return;
                    var prev = byId[String(x.id)] || {};
                    byId[String(x.id)] = Object.assign({}, prev, x, { _ott: 'hs' });
                });
                var compact = Object.keys(byId).slice(0, 120).map(function (k) {
                    var x = byId[k];
                    return {
                        id: x.id, title: x.title || '', type: x.type || 'movie', year: x.year || '',
                        image: x.image || '', backdrop: x.backdrop || '', d_lang: x.d_lang || '',
                        _lang: Array.isArray(x._lang) ? x._lang : [], languages: Array.isArray(x.languages) ? x.languages : [],
                        imdbRating: x.imdbRating || 0, _ott: 'hs'
                    };
                });
                NM.storage.set('hs_pool_items_v2', JSON.stringify(compact));
            }
            catch (e) { }
        },
        collectDiscoveredSuggests: function (ott, suggests) {
            if (String(ott || '').toLowerCase() !== 'hs' || !Array.isArray(suggests) || !suggests.length)
                return;
            this._pendingHsSuggests = this._pendingHsSuggests || [];
            var seen = this._hsSuggestSeen = this._hsSuggestSeen || {};
            var self = this;
            suggests.slice(0, 6).forEach(function (s) {
                if (s && s.id && !seen[String(s.id)] && self._pendingHsSuggests.length < 30) {
                    seen[String(s.id)] = true;
                    self._pendingHsSuggests.push(String(s.id));
                }
            });
        },
        _fetchHsDynamicRegional: function (forceInitial) {
            var self = this;
            if (typeof NM === 'undefined' || typeof NM.search !== 'function' || typeof NM.post !== 'function') {
                return Promise.resolve([]);
            }
            var stored = this._getHsStoredPool();
            if (!forceInitial && stored.length >= 6) {
                return Promise.resolve(stored);
            }
            if (this._hsSeedInFlight)
                return this._hsSeedInFlight;
            var initialSeeds = ['Vaazhai', 'Tourist Family', 'Lubber Pandhu', 'Vikram', 'Heart Beat', 'Kana Kaanum'];
            this._hsSeedInFlight = Promise.all(initialSeeds.map(function (q) {
                return NM.search(q, 'hs').then(function (d) { return self.parseSearchResponse(d); }).catch(function () { return []; });
            }).concat([NM.post('1971001851', '', 'hs', false).catch(function () { return null; })])).then(function (batches) {
                var candidates = [];
                var seen = {};
                for (var b = 0; b < initialSeeds.length; b++) {
                    (batches[b] || []).forEach(function (x) {
                        if (!x || !x.id || seen[x.id])
                            return;
                        seen[x.id] = true;
                        candidates.push(x);
                    });
                }
                var verified = [];
                var tamilarasanPost = batches[initialSeeds.length];
                if (tamilarasanPost && (tamilarasanPost.title || tamilarasanPost.title_name)) {
                    var pTam = self.parsePostResponse(tamilarasanPost);
                    verified.push({
                        id: '1971001851',
                        title: pTam.title || 'Tamilarasan',
                        type: pTam.type || 'movie',
                        year: pTam.year || '',
                        image: pTam._cardImage || pTam.image || '',
                        backdrop: pTam.backdrop || '',
                        d_lang: pTam.d_lang || 'hin',
                        _lang: Array.isArray(pTam._lang) ? pTam._lang : [],
                        languages: Array.isArray(pTam.languages) ? pTam.languages : ['Hindi'],
                        imdbRating: pTam.imdbRating || 0,
                        _ott: 'hs'
                    });
                }
                // Hydrate all initial candidates (up to 12) so every item saved to pool has verified Tamil audio & no English/Hindi false positives
                var toHydrate = candidates.slice(0, 12);
                return Promise.all(toHydrate.map(function (it) {
                    return NM.post(it.id, '', 'hs', false).then(function (pData) {
                        if (!pData || (!pData.title && !pData.title_name))
                            return null;
                        var parsed = self.parsePostResponse(pData);
                        if (parsed.type)
                            it.type = parsed.type;
                        if (parsed.d_lang)
                            it.d_lang = parsed.d_lang;
                        if (parsed._lang)
                            it._lang = parsed._lang;
                        if (parsed.languages)
                            it.languages = parsed.languages;
                        if (parsed.year)
                            it.year = parsed.year;
                        if (parsed.imdbRating)
                            it.imdbRating = parsed.imdbRating;
                        if (Array.isArray(parsed._suggest))
                            self.collectDiscoveredSuggests('hs', parsed._suggest);
                        return self._isVerifiedHsPoolItem(it) ? it : null;
                    }).catch(function () { return null; });
                })).then(function (hydrated) {
                    hydrated.forEach(function (x) { if (x)
                        verified.push(x); });
                    self._saveHsPoolItems(verified);
                    self._hsSeedInFlight = null;
                    return self._getHsStoredPool();
                });
            }).catch(function () {
                self._hsSeedInFlight = null;
                return stored;
            });
            return this._hsSeedInFlight;
        },
        scheduleHotstarExpand: function () {
            var self = this;
            if (this._hsExpandInFlight || typeof NM === 'undefined' || typeof NM.post !== 'function')
                return;
            if (String(NM.storage.getOtt() || '').toLowerCase() !== 'hs')
                return;
            var hasSuggests = this._pendingHsSuggests && this._pendingHsSuggests.length > 0;
            if (this._hsExpandedThisLaunch.hs && !hasSuggests)
                return;
            clearTimeout(this._hsExpandT);
            this._hsExpandT = setTimeout(function () {
                if (typeof Nav !== 'undefined' && typeof Nav.isBusy === 'function' && Nav.isBusy(800)) {
                    self.scheduleHotstarExpand();
                    return;
                }
                if (String(NM.storage.getOtt() || '').toLowerCase() !== 'hs')
                    return;
                self._hsExpandInFlight = true;
                self._hsExpandedThisLaunch.hs = true;
                var extraQueries = ['Good Night', 'Parking', 'Uppu Puli', 'Mathagam', 'Save The Tigers', 'Mr & Mrs Office', 'Manjummel', 'Premalu', 'Aranmanai', 'Chithha'];
                var storedById = {};
                self._getHsStoredPool().forEach(function (x) { if (x && x.id)
                    storedById[String(x.id)] = true; });
                Promise.all(extraQueries.map(function (q) {
                    return NM.search(q, 'hs').then(function (d) { return self.parseSearchResponse(d); }).catch(function () { return []; });
                })).then(function (batches) {
                    var postIds = [];
                    var queued = {};
                    batches.forEach(function (arr) {
                        (arr || []).forEach(function (x) {
                            var id = x && x.id ? String(x.id) : '';
                            if (id && !storedById[id] && !queued[id] && postIds.length < 16) {
                                queued[id] = true;
                                postIds.push(id);
                            }
                        });
                    });
                    var suggestIds = (self._pendingHsSuggests || []).splice(0, 10);
                    suggestIds.forEach(function (id) {
                        id = String(id || '');
                        if (id && !storedById[id] && !queued[id]) {
                            queued[id] = true;
                            postIds.push(id);
                        }
                    });
                    return Promise.all(postIds.map(function (id) {
                        return NM.post(id, '', 'hs', true).then(function (pData) {
                            if (!pData || (!pData.title && !pData.title_name))
                                return null;
                            var parsed = self.parsePostResponse(pData);
                            parsed.image = parsed._cardImage || parsed.image;
                            parsed._ott = 'hs';
                            if (Array.isArray(parsed._suggest))
                                self.collectDiscoveredSuggests('hs', parsed._suggest);
                            return self._isVerifiedHsPoolItem(parsed) ? parsed : null;
                        }).catch(function () { return null; });
                    })).then(function (hydrated) {
                        var verified = hydrated.filter(Boolean);
                        if (verified.length) {
                            self._saveHsPoolItems(verified);
                            NM.storage.set('hs_pool_ts_v2', String(Date.now()));
                            if (self._lastCatalogRaw && self._lastCatalogRaw.ott === 'hs') {
                                var existingMap = {};
                                self._lastCatalogRaw.tamilSearchItems.forEach(function (x) { if (x && x.id)
                                    existingMap[String(x.id)] = true; });
                                self._getHsStoredPool().forEach(function (x) {
                                    if (x && x.id && !existingMap[String(x.id)]) {
                                        existingMap[String(x.id)] = true;
                                        self._lastCatalogRaw.tamilSearchItems.push(x);
                                    }
                                });
                                if (typeof Home !== 'undefined' && typeof Home.scheduleCuratedTierSync === 'function') {
                                    Home.scheduleCuratedTierSync();
                                }
                            }
                        }
                    });
                }).catch(function () { }).then(function () {
                    self._hsExpandInFlight = false;
                });
            }, 1200);
        },
        catalog: function (mode) {
            var p = 'all';
            if (mode === 'movie')
                p = 'movie';
            else if (mode === 'series' || mode === 'show')
                p = 'show';
            else if (mode)
                p = String(mode);
            var ott = (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf') || 'nf';
            var isHs = String(ott).toLowerCase() === 'hs';
            var self = this;
            var isDirectFeed = { forcedType: '' };
            var mainPromise = NM.main(null, p).then(function (mainData) {
                var rawPosts = mainData && (mainData.post || mainData.sections || mainData.data);
                var hasPosts = Array.isArray(rawPosts) && rawPosts.length > 0;
                if (p === 'all' && hasPosts) {
                    self._mainAllCache[ott] = mainData;
                    return mainData;
                }
                if (hasPosts && p !== 'all') {
                    isDirectFeed.forcedType = (p === 'show') ? 'series' : (p === 'movie' ? 'movie' : '');
                    return mainData;
                }
                if (!hasPosts && p !== 'all') {
                    // Providers like Disney+ Hotstar have movie:false / show:false on main.php — pull Page='all' & filter client-side!
                    if (self._mainAllCache[ott])
                        return self._mainAllCache[ott];
                    return NM.main(null, 'all').then(function (allData) {
                        var allPosts = allData && (allData.post || allData.sections || allData.data);
                        if (Array.isArray(allPosts) && allPosts.length)
                            self._mainAllCache[ott] = allData;
                        return allData || mainData;
                    }).catch(function () { return mainData; });
                }
                return mainData;
            });
            var searchPromise = (typeof NM.search === 'function' ? NM.search('Tamil', ott).catch(function () { return null; }) : Promise.resolve(null));
            var hsExtraPromise = isHs ? self._fetchHsDynamicRegional(false) : Promise.resolve([]);
            return Promise.all([mainPromise, searchPromise, hsExtraPromise]).then(function (results) {
                var mainData = results[0];
                var tamilSearchData = results[1];
                var hsRegionalItems = Array.isArray(results[2]) ? results[2] : [];
                var mainItems = self.parseMainResponse(mainData, isDirectFeed);
                var tamilSearchItems = tamilSearchData ? self.parseSearchResponse(tamilSearchData) : [];
                if (isHs && hsRegionalItems.length) {
                    var idxByT = {};
                    tamilSearchItems.forEach(function (x, i) { if (x && x.id)
                        idxByT[String(x.id)] = i; });
                    hsRegionalItems.forEach(function (x) {
                        if (!x || !x.id)
                            return;
                        var k = String(x.id);
                        if (idxByT[k] !== undefined) {
                            var cur = tamilSearchItems[idxByT[k]];
                            if (x.d_lang && !cur.d_lang)
                                cur.d_lang = x.d_lang;
                            if (Array.isArray(x._lang) && x._lang.length && (!cur._lang || !cur._lang.length))
                                cur._lang = x._lang;
                            if (Array.isArray(x.languages) && x.languages.length && (!cur.languages || !cur.languages.length))
                                cur.languages = x.languages;
                            if (x.type && x.type !== 'movie' && cur.type === 'movie')
                                cur.type = x.type;
                            if (x.year && !cur.year)
                                cur.year = x.year;
                            if (x.imdbRating && !cur.imdbRating)
                                cur.imdbRating = x.imdbRating;
                        }
                        else {
                            idxByT[k] = tamilSearchItems.length;
                            tamilSearchItems.push(x);
                        }
                    });
                }
                return self._fetchMultiOttFreshExtras(ott, tamilSearchItems, mainItems, mode).then(function (extraCandidates) {
                    self._lastCatalogRaw = { mainItems: mainItems, tamilSearchItems: tamilSearchItems, extraCandidates: extraCandidates, mode: mode || 'all', ott: ott };
                    if (isHs)
                        self.scheduleHotstarExpand();
                    return self.organizeCatalogTiers(mainItems, tamilSearchItems, mode || 'all', ott, extraCandidates);
                });
            });
        },
        search: function (q) {
            return NM.search(q).then(function (data) {
                return consolidateLanguageVariants(Api.parseSearchResponse(data));
            });
        },
        detail: function (id, ott) {
            var explicitOtt = ott || '';
            return NM.post(id, '', explicitOtt, false).then(function (data) {
                return Api.parsePostResponse(data, explicitOtt);
            });
        },
        episodes: function (id, page, ott) {
            return NM.episodes(id, ott || null, page);
        },
        loadAllEpisodes: function (seasonId, ott) {
            var extraOpts = arguments.length > 2 ? arguments[2] : undefined;
            if (typeof NM !== 'undefined' && typeof NM.loadAllEpisodes === 'function') {
                return NM.loadAllEpisodes(seasonId, ott, extraOpts);
            }
            if (typeof NM !== 'undefined' && typeof NM.episodes === 'function') {
                return NM.episodes(seasonId, ott);
            }
            return Promise.resolve([]);
        },
        player: function (id) {
            return NM.player(id);
        },
        autoLogin: function () {
            return NM.autoLogin();
        },
        stream: function (item) {
            var fallbackOtt = (typeof NM !== 'undefined' && NM.storage) ? NM.storage.getOtt() : 'nf';
            var ott = (item && (item._ott || item.ott)) || (item && item.id && typeof NM.detectOttFromId === 'function' ? NM.detectOttFromId(item.id, fallbackOtt) : fallbackOtt);
            function normalizeSubs(data) {
                var raw = (data && (Array.isArray(data.subtitles) ? data.subtitles : (Array.isArray(data.tracks) ? data.tracks : (Array.isArray(data.subs) ? data.subs : [])))) || [];
                return raw.map(function (s) {
                    if (!s || typeof s !== 'object')
                        return null;
                    var u = String(s.url || s.file || s.src || '').trim();
                    if (!u || !/^(?:https?:|blob:|data:|\/)/i.test(u))
                        return null;
                    return {
                        url: u,
                        label: String(s.label || s.name || s.title || s.lang || '').trim(),
                        lang: String(s.lang || s.language || s.srclang || s.code || '').trim()
                    };
                }).filter(Boolean);
            }
            return NM.player(item.id, ott).then(function (data) {
                if (!data || !data.video_link) {
                    if (data && data.status === 'otp') {
                        throw new Error('OTP verification required');
                    }
                    throw new Error((data && data.error) || 'Stream link not available for this title');
                }
                var hint = String(data.type || data.format || data.mime || data.mimeType || '').toLowerCase();
                var isHls = data.video_link.indexOf('.m3u8') !== -1 || /m3u8|hls|mpegurl/i.test(hint);
                return {
                    url: data.video_link,
                    type: isHls ? 'hls' : '',
                    format: data.format || '',
                    mime: data.mime || data.mimeType || '',
                    headers: NM.streamHeaders(data.referer),
                    subtitles: normalizeSubs(data),
                    audioTracks: Array.isArray(data.audioTracks) ? data.audioTracks : [],
                    referer: data.referer || 'https://net52.cc',
                    _referer: data.referer || 'https://net52.cc'
                };
            });
        }
    };
    /* =====================================================================
     * Subtitle text engine — Unicode-safe cleaning, Tamil repair, rendering
     * ===================================================================== */
    var SubText = (function () {
        // Windows-1252 code points for bytes 0x80–0x9F (needed to undo mojibake).
        var CP1252 = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87,
            0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
            0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A,
            0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
        var strict = null;
        try {
            strict = new TextDecoder('utf-8', { fatal: true });
        }
        catch (e) { }
        var MOJIBAKE = /[Â-ô][\u0080-¿Œ-™]/;
        // UTF-8 bytes that were decoded as Latin-1/CP1252 (e.g. Tamil "à®¤") → re-decode.
        function fixMojibake(s) {
            if (!strict || !MOJIBAKE.test(s))
                return s;
            var bytes = new Uint8Array(s.length);
            for (var i = 0; i < s.length; i++) {
                var c = s.charCodeAt(i);
                if (c < 0x100)
                    bytes[i] = c;
                else if (CP1252[c])
                    bytes[i] = CP1252[c];
                else
                    return s;
            }
            try {
                return strict.decode(bytes);
            }
            catch (e) {
                return s;
            }
        }
        function stripLoneSurrogates(s) {
            var out = '';
            for (var i = 0; i < s.length; i++) {
                var c = s.charCodeAt(i);
                if (c >= 0xD800 && c <= 0xDBFF) {
                    var n = s.charCodeAt(i + 1);
                    if (n >= 0xDC00 && n <= 0xDFFF) {
                        out += s[i] + s[i + 1];
                        i++;
                    }
                    continue;
                }
                if (c >= 0xDC00 && c <= 0xDFFF)
                    continue;
                out += s[i];
            }
            return out;
        }
        // Tamil: orphaned dependent vowel signs / virama render as dotted circles.
        // Re-attach signs separated by stray whitespace / ZWSP and drop duplicates.
        // ZWJ / ZWNJ are intentionally preserved.
        function repairTamil(s) {
            if (!/[஀-௿]/.test(s))
                return s;
            return s
                .replace(/([அ-ஹா-்])[  ​﻿]+(?=[ா-்ௗ])/g, '$1')
                .replace(/்{2,}/g, '்')
                .replace(/([ா-ௌ])\1+/g, '$1');
        }
        function clean(s) {
            s = String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/﻿/g, '');
            s = fixMojibake(s);
            if (/[\uD800-\uDFFF]/.test(s))
                s = stripLoneSurrogates(s);
            s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F￾￿]/g, '');
            s = repairTamil(s);
            // NFC composes split two-part vowels (e.g. U+0BC6 + U+0BBE → U+0BCA "ொ").
            if (s.normalize) {
                try {
                    s = s.normalize('NFC');
                }
                catch (e) { }
            }
            return s;
        }
        var ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lrm: '‎', rlm: '‏' };
        function decodeEntities(s) {
            return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) {
                if (e[0] === '#') {
                    var n = (e[1] === 'x' || e[1] === 'X') ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
                    try {
                        return n > 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : '';
                    }
                    catch (x) {
                        return '';
                    }
                }
                var v = ENT[e.toLowerCase()];
                return v !== undefined ? v : m;
            });
        }
        var SCRIPTS = [[/[஀-௿]/, 'ta'], [/[ऀ-ॿ]/, 'hi'], [/[ఀ-౿]/, 'te'], [/[ഀ-ൿ]/, 'ml'],
            [/[ಀ-೿]/, 'kn'], [/[ঀ-৿]/, 'bn'], [/[؀-ۿ]/, 'ar'], [/[぀-ヿ]/, 'ja'],
            [/[가-힯]/, 'ko'], [/[一-鿿]/, 'zh']];
        function detectScript(s) {
            var e_3, _a;
            try {
                for (var SCRIPTS_1 = __values(SCRIPTS), SCRIPTS_1_1 = SCRIPTS_1.next(); !SCRIPTS_1_1.done; SCRIPTS_1_1 = SCRIPTS_1.next()) {
                    var _b = __read(SCRIPTS_1_1.value, 2), re = _b[0], l = _b[1];
                    if (re.test(s))
                        return l;
                }
            }
            catch (e_3_1) { e_3 = { error: e_3_1 }; }
            finally {
                try {
                    if (SCRIPTS_1_1 && !SCRIPTS_1_1.done && (_a = SCRIPTS_1.return)) _a.call(SCRIPTS_1);
                }
                finally { if (e_3) throw e_3.error; }
            }
            return '';
        }
        // Builds DOM with textContent only (never innerHTML). Keeps <i>/<b>/<u>,
        // drops other tags (<c.x>, <v Name>, <font>, <ruby>) but keeps their text.
        function appendInline(parent, line) {
            var stack = [parent];
            var re = /<(\/?)([a-zA-Z]+)[^>]*>/g;
            var last = 0, m;
            var addText = function (t) { if (t)
                stack[stack.length - 1].appendChild(document.createTextNode(decodeEntities(t))); };
            while ((m = re.exec(line))) {
                addText(line.slice(last, m.index));
                last = re.lastIndex;
                var tag = m[2].toLowerCase();
                if (tag === 'i' || tag === 'b' || tag === 'u') {
                    if (m[1]) {
                        if (stack.length > 1 && stack[stack.length - 1].tagName.toLowerCase() === tag)
                            stack.pop();
                    }
                    else {
                        var el = document.createElement(tag);
                        stack[stack.length - 1].appendChild(el);
                        stack.push(el);
                    }
                }
            }
            addText(line.slice(last));
        }
        function renderInto(container, raw) {
            var text = clean(raw).replace(/\{\\[^}]*\}/g, ''); // strip ASS override tags ({\an8})
            text.split('\n').forEach(function (line) {
                if (!line.trim())
                    return;
                var span = h('span', { class: 'sub-text' });
                appendInline(span, line);
                var lineEl = h('div', { class: 'sub-line' }, [span]);
                var l = detectScript(line);
                if (l)
                    lineEl.setAttribute('lang', l); // selects the right font + line-height
                container.appendChild(lineEl);
            });
        }
        return { clean: clean, renderInto: renderInto };
    })();
    /* ---------- External subtitle files (SRT / VTT) ---------- */
    var SubParser = {
        decode: function (buf) {
            var b = new Uint8Array(buf);
            var dec = function (enc, data) { return new TextDecoder(enc).decode(data); };
            if (b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF)
                return dec('utf-8', b.subarray(3));
            if (b[0] === 0xFF && b[1] === 0xFE)
                return dec('utf-16le', b.subarray(2));
            if (b[0] === 0xFE && b[1] === 0xFF)
                return dec('utf-16be', b.subarray(2));
            try {
                return new TextDecoder('utf-8', { fatal: true }).decode(b);
            }
            catch (e) { }
            var zeros = 0;
            var n = Math.min(b.length, 4000);
            for (var i = 0; i < n; i++)
                if (!b[i])
                    zeros++;
            if (zeros > n * 0.2)
                return dec('utf-16le', b);
            try {
                return dec('windows-1252', b);
            }
            catch (e) {
                return dec('utf-8', b);
            }
        },
        // Line-based state machine: tolerates missing indices, missing blank lines,
        // ',' or '.' millisecond separators, optional hours and VTT cue settings.
        parse: function (text) {
            var TIME = /(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,:](\d{1,3}))?/;
            var vttToSec = function (m) { return (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (m[4] ? +('0.' + (m[4] + '00').slice(0, 3)) : 0); };
            var lines = String(text).replace(/\r\n?/g, '\n').replace(/^﻿/, '').split('\n');
            var cues = [];
            var cur = null;
            lines.forEach(function (raw) {
                var line = raw.replace(/\s+$/, '');
                if (line.indexOf('-->') > -1) {
                    var parts = line.split('-->');
                    var a = TIME.exec(parts[0]), b = TIME.exec(parts[1]);
                    if (cur && !cur.ended && cur.lines.length && /^\d+$/.test(cur.lines[cur.lines.length - 1].trim()))
                        cur.lines.pop();
                    cur = (a && b) ? { start: vttToSec(a), end: vttToSec(b), lines: [], ended: false } : null;
                    if (cur)
                        cues.push(cur);
                    return;
                }
                if (!line.trim()) {
                    if (cur)
                        cur.ended = true;
                    return;
                }
                if (cur && !cur.ended)
                    cur.lines.push(line);
            });
            return cues
                .map(function (c) { return ({ start: c.start, end: c.end, text: SubText.clean(c.lines.join('\n')) }); })
                .filter(function (c) { return c.end > c.start && c.text.trim(); })
                .sort(function (x, y) { return x.start - y.start; });
        },
        toVtt: function (cues) {
            var ts = function (s) {
                var totalMs = Math.max(0, Math.round((Number(s) || 0) * 1000));
                var ms = totalMs % 1000;
                var totalSec = Math.floor(totalMs / 1000);
                return pad2(Math.floor(totalSec / 3600)) + ':' +
                    pad2(Math.floor((totalSec % 3600) / 60)) + ':' +
                    pad2(totalSec % 60) + '.' + ('00' + ms).slice(-3);
            };
            return 'WEBVTT\n\n' + cues.map(function (c) {
                return ts(c.start) + ' --> ' + ts(c.end) + '\n' + c.text.replace(/-->/g, '->').replace(/\n{2,}/g, '\n');
            }).join('\n\n') + '\n';
        },
        load: function (url, referer) {
            var _this = this;
            var reqUrl = (url && typeof NM !== 'undefined' && typeof NM.proxyMediaUrl === 'function')
                ? NM.proxyMediaUrl(url, referer)
                : url;
            return fetchWithTimeout(reqUrl, {}, CONFIG.REQUEST_TIMEOUT_MS)
                .then(function (r) { if (!r.ok)
                throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
                .then(function (buf) { return _this.parse(_this.decode(buf)); });
        }
    };
    /* ---------- Custom subtitle renderer (cues from hls.js and <track>) ---------- */
    var SubRenderer = {
        el: null,
        last: null,
        _lastCueHtml: null,
        bind: function (video) {
            var _this = this;
            this.el = $('subs');
            var tt = video.textTracks;
            var watch = function (t) {
                if (t.__watched)
                    return;
                t.__watched = true;
                t.addEventListener('cuechange', function () { return _this.render(); });
            };
            for (var i = 0; i < tt.length; i++)
                watch(tt[i]);
            tt.addEventListener('addtrack', function (e) { watch(e.track); _this.render(); });
            tt.addEventListener('change', function () { return _this.render(); });
        },
        render: function () {
            if (!this.el || !Player.video || !Player.video.textTracks)
                return;
            var tt = Player.video.textTracks;
            var sel = Player.subSel;
            var sources = [];
            for (var i = 0; i < tt.length; i++) {
                var t = tt[i];
                if (t.__stale) {
                    if (t.mode !== 'disabled')
                        t.mode = 'disabled';
                    continue;
                }
                if (t.mode === 'showing')
                    t.mode = 'hidden'; // never let the native renderer draw
                if (sel && sel.type === 'hls' && t.kind === 'subtitles' && t.mode === 'hidden')
                    sources.push(t);
            }
            if (sel && sel.type === 'track')
                sources.push(sel.track);
            var texts = [];
            for (var sIdx = 0; sIdx < sources.length; sIdx++) {
                var ac = sources[sIdx].activeCues;
                if (!ac)
                    continue;
                for (var j = 0; j < ac.length; j++)
                    texts.push(ac[j].text || '');
            }
            if (!texts.length) {
                if (this.last === '' && this._lastCueHtml === '')
                    return;
                this.last = '';
                this._lastCueHtml = '';
                this.el.textContent = '';
                return;
            }
            var key = texts.join('\u0001');
            if (key === this.last)
                return;
            this.last = key;
            var frag = document.createDocumentFragment();
            var tmp = document.createElement('div');
            for (var k = 0; k < texts.length; k++) {
                var cue = h('div', { class: 'sub-cue' });
                SubText.renderInto(cue, texts[k]);
                tmp.appendChild(cue);
            }
            var cueHtml = tmp.innerHTML;
            if (cueHtml === this._lastCueHtml)
                return;
            this._lastCueHtml = cueHtml;
            while (tmp.firstChild)
                frag.appendChild(tmp.firstChild);
            this.el.textContent = '';
            this.el.appendChild(frag);
        },
        clear: function () {
            this.last = null;
            this._lastCueHtml = null;
            if (this.el)
                this.el.textContent = '';
        }
    };
    /* =====================================================================
     * Focus / layer navigation (spatial D-pad navigation)
     * ===================================================================== */
    // Transform-based scrolling: moves a rail child with translate() instead of
    // native scroll. GPU-composited, so it stays smooth on low-end TV engines
    // (native smooth-scroll of large image lists is the main cause of home lag).
    //
    // Geometry comes from layout offsets (offsetLeft/offsetTop/scrollWidth), NOT
    // getBoundingClientRect: offsets ignore the CSS transform and its in-flight
    // transition, so the math stays correct even mid-animation. They are also in
    // layout px, matching clientWidth/scrollWidth, so no fit-to-screen scaling.
    // Requires the rail to be the offsetParent of its items (position: relative).
    function markMovingRail(rail) {
        if (!rail || !rail.classList)
            return;
        rail.classList.add('is-moving');
        if (typeof Home !== 'undefined' && typeof Home.pauseBackgroundTransient === 'function')
            Home.pauseBackgroundTransient(460);
        clearTimeout(rail._moveT);
        rail._moveT = setTimeout(function () { if (rail.classList)
            rail.classList.remove('is-moving'); }, 160);
    }
    function railScroll(viewport, rail, el, axis, pad) {
        if (!rail || !el)
            return;
        if (axis === 'x') {
            var viewW = viewport.clientWidth, railW = rail.scrollWidth;
            var left = el.offsetLeft, right = left + el.offsetWidth;
            var off = -(rail.__off || 0);
            if (right > off + viewW - pad)
                off = right - (viewW - pad);
            if (left < off + pad)
                off = left - pad;
            off = Math.max(0, Math.min(off, Math.max(0, railW - viewW)));
            var nextX = Math.round(off);
            rail.__off = -off;
            if (rail.__appliedX !== nextX) {
                rail.__appliedX = nextX;
                markMovingRail(rail);
                rail.style.webkitTransform = rail.style.transform = 'translateX(' + (-nextX) + 'px)';
            }
        }
        else {
            var viewH = viewport.clientHeight, railH = rail.scrollHeight;
            var offY = el.offsetTop - pad; // align focused row to a fixed band
            offY = Math.max(0, Math.min(offY, Math.max(0, railH - viewH)));
            var nextY = Math.round(offY);
            rail.__off = -offY;
            if (rail.__appliedY !== nextY) {
                rail.__appliedY = nextY;
                markMovingRail(rail);
                rail.style.webkitTransform = rail.style.transform = 'translateY(' + (-nextY) + 'px)';
            }
        }
    }
    function ensureVisible(el) {
        // Rects are in screen pixels (after the fit-to-screen scale); scroll offsets are in CSS pixels.
        var k = 1 / (Screen.scale || 1);
        var node = el.parentElement;
        while (node && node !== document.body) {
            var ds = node.dataset;
            if (ds.railx !== undefined) {
                var railEl = node._railEl;
                if (!railEl || railEl.parentNode !== node) {
                    railEl = node.querySelector('.row-rail') || node.firstElementChild;
                    node._railEl = railEl;
                }
                railScroll(node, railEl, el, 'x', +ds.railx || 0);
            }
            if (ds.raily !== undefined) {
                var anchor = el.closest('[data-anchor]');
                railScroll(node, node.firstElementChild, (anchor && node.contains(anchor) ? anchor : el), 'y', +ds.raily || 0);
            }
            if (ds.scrollX !== undefined) {
                var cr = node.getBoundingClientRect(), r = el.getBoundingClientRect(), pad = (+ds.scrollX || 0) / k;
                if (r.right > cr.right - pad)
                    node.scrollLeft += (r.right - (cr.right - pad)) * k;
                else if (r.left < cr.left + pad)
                    node.scrollLeft -= ((cr.left + pad) - r.left) * k;
            }
            if (ds.scrollY !== undefined) {
                var anchor = el.closest('[data-anchor]');
                var a = (anchor && node.contains(anchor) ? anchor : el).getBoundingClientRect();
                var cr = node.getBoundingClientRect(), pad = (+ds.scrollY || 0) / k;
                if (ds.scrollMode === 'align')
                    node.scrollTop = Math.max(0, node.scrollTop + ((a.top - cr.top) - pad) * k);
                else if (a.top < cr.top + pad)
                    node.scrollTop -= ((cr.top + pad) - a.top) * k;
                else if (a.bottom > cr.bottom - pad)
                    node.scrollTop += (a.bottom - (cr.bottom - pad)) * k;
            }
            if (node.classList.contains('layer'))
                break;
            node = node.parentElement;
        }
    }
    var Nav = {
        stack: [],
        focused: null,
        _lastInputAt: 0,
        noteActivity: function () {
            this._lastInputAt = Date.now();
            if (typeof Home !== 'undefined' && typeof Home.pauseBackgroundTransient === 'function') {
                Home.pauseBackgroundTransient(480);
            }
        },
        isBusy: function (ms) { return (Date.now() - this._lastInputAt) < (ms || 420); },
        top: function () { return this.stack[this.stack.length - 1]; },
        has: function (layer) { return this.stack.indexOf(layer) > -1; },
        push: function (layer, focusEl) {
            ensureLayerInit(layer);
            if (this.has(layer)) {
                this.closeAbove(layer);
                if (focusEl)
                    this.focus(focusEl);
                return;
            }
            var prev = this.top();
            if (prev)
                prev.savedFocus = this.focused;
            this.stack.push(layer);
            layer.el.classList.add('open');
            if (!layer.keepZ)
                layer.el.style.zIndex = 10 + this.stack.length;
            this.updateCover();
            if (typeof Home !== 'undefined' && typeof Home.setBackgroundPaused === 'function') {
                Home.setBackgroundPaused(this.top() !== Home);
            }
            if (layer.onOpen)
                layer.onOpen();
            if (this.top() === layer) {
                var f = focusEl && this.canFocus(focusEl) ? focusEl : null;
                if (f || !layer.el.contains(this.focused))
                    this.focus(f || this.first(layer.el));
            }
        },
        close: function (layer) {
            var i = this.stack.indexOf(layer);
            if (i < 0)
                return;
            while (this.stack.length > i) {
                var l = this.stack.pop();
                l.el.classList.remove('open');
                l.el.classList.remove('covered');
                if (l.onClose)
                    l.onClose();
            }
            this.updateCover();
            if (typeof Home !== 'undefined' && typeof Home.setBackgroundPaused === 'function') {
                Home.setBackgroundPaused(this.top() !== Home);
            }
            var t = this.top();
            if (t) {
                if (t.onResume)
                    t.onResume();
                var sf = t.savedFocus;
                this.focus(sf && t.el.contains(sf) && this.canFocus(sf) ? sf : this.first(t.el));
            }
        },
        closeAbove: function (layer) {
            var i = this.stack.indexOf(layer);
            if (i > -1 && i < this.stack.length - 1)
                this.close(this.stack[i + 1]);
        },
        // Hide layers fully covered by an opaque full-screen layer (cheaper on TVs).
        updateCover: function () {
            var covered = false;
            for (var i = this.stack.length - 1; i >= 0; i--) {
                var l = this.stack[i];
                l.el.classList.toggle('covered', covered);
                if (l.full)
                    covered = true;
            }
        },
        canFocus: function (el) {
            if (!el || !el.classList || el.classList.contains('disabled') || el.classList.contains('hidden'))
                return false;
            return el.getClientRects().length > 0;
        },
        inViewport: function (el) {
            if (!this.canFocus(el))
                return false;
            if (typeof el.getBoundingClientRect !== 'function')
                return true;
            var er = el.getBoundingClientRect();
            if (!er || (!er.width && !er.height))
                return true; // headless/mocked DOM without layout geometry
            var p = el.parentElement;
            while (p) {
                if (p.classList && (p.classList.contains('vscroll') || p.classList.contains('row-track') || (p.dataset && p.dataset.scroll !== undefined))) {
                    if (typeof p.getBoundingClientRect === 'function') {
                        var sr = p.getBoundingClientRect();
                        if (sr && (sr.width > 0 || sr.height > 0)) {
                            if (er.bottom <= sr.top + 1 || er.top >= sr.bottom - 1 || er.right <= sr.left + 1 || er.left >= sr.right - 1) {
                                return false;
                            }
                        }
                    }
                }
                if (p.classList && p.classList.contains('layer'))
                    break;
                p = p.parentElement;
            }
            return true;
        },
        visible: function (el) {
            return this.inViewport(el);
        },
        focusables: function (root) {
            var _this = this;
            return Array.prototype.filter.call(root.querySelectorAll('.focusable'), function (el) { return _this.canFocus(el); });
        },
        first: function (root) {
            var d = root.querySelector('[data-default-focus]');
            return d && this.canFocus(d) ? d : this.focusables(root)[0] || null;
        },
        focus: function (el, opts) {
            if (!el)
                return;
            if (!(opts && opts.noScroll))
                ensureVisible(el);
            if (this.focused && this.focused !== el)
                this.focused.classList.remove('focused');
            this.focused = el;
            el.classList.add('focused');
            var g = el.closest('[data-group]');
            if (g)
                g._last = el;
            if (this.focusHook)
                this.focusHook(el);
        },
        focusHook: null,
        move: function (dir) {
            var layer = this.top();
            if (!layer)
                return;
            var cur = this.focused;
            if (!cur || !layer.el.contains(cur) || !this.canFocus(cur)) {
                this.focus(this.first(layer.el));
                return;
            }
            var r = cur.getBoundingClientRect();
            var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            // Containers marked data-hbound keep LEFT/RIGHT inside them (e.g. the header bar).
            var hb = (dir === 'LEFT' || dir === 'RIGHT') ? cur.closest('[data-hbound]') : null;
            var best = null, bestScore = Infinity;
            var searchRoot = hb || layer.el;
            var candidates = (hb && hb.classList && hb.classList.contains('row-rail') && hb.children)
                ? hb.children
                : searchRoot.querySelectorAll('.focusable');
            for (var ci = 0; ci < candidates.length; ci++) {
                var c = candidates[ci];
                if (c === cur || !c || !c.classList || !c.classList.contains('focusable') || c.classList.contains('disabled') || c.classList.contains('hidden'))
                    continue;
                if (hb && !hb.contains(c))
                    continue;
                var q = c.getBoundingClientRect();
                if ((!q || (!q.width && !q.height)) && !(c.getClientRects && c.getClientRects().length > 0))
                    continue;
                var qx = q.left + q.width / 2, qy = q.top + q.height / 2;
                var primary, gap, orth;
                if (dir === 'RIGHT' || dir === 'LEFT') {
                    if (dir === 'RIGHT' ? q.left < cx : q.right > cx)
                        continue;
                    primary = dir === 'RIGHT' ? Math.max(0, q.left - r.right) : Math.max(0, r.left - q.right);
                    gap = Math.max(0, Math.max(q.top, r.top) - Math.min(q.bottom, r.bottom));
                    orth = Math.abs(qy - cy);
                }
                else {
                    if (dir === 'DOWN' ? q.top < cy : q.bottom > cy)
                        continue;
                    primary = dir === 'DOWN' ? Math.max(0, q.top - r.bottom) : Math.max(0, r.top - q.bottom);
                    gap = Math.max(0, Math.max(q.left, r.left) - Math.min(q.right, r.right));
                    // Overlapping columns: prefer left-edge alignment (wide row → its first item).
                    orth = gap === 0 ? Math.abs(q.left - r.left) : Math.abs(qx - cx);
                }
                var score = primary + gap * 4 + orth * 0.25;
                if (score < bestScore) {
                    bestScore = score;
                    best = c;
                }
            }
            if (!best)
                return;
            // Entering a remembered group (row, keyboard, grid) restores its last focus.
            var g = best.closest('[data-group]');
            if (g && g !== cur.closest('[data-group]') && g._last && g.contains(g._last) && this.canFocus(g._last))
                best = g._last;
            this.focus(best);
        }
    };
    /* ---------- Reusable components ---------- */
    function Cycler(label, options, get, set) {
        var val = h('span', { class: 'cv-text' });
        var el = h('div', { class: 'cycler focusable' }, [
            h('span', { text: label }),
            h('span', { class: 'cv' }, [h('span', { class: 'arrow', text: '‹' }), val, h('span', { class: 'arrow', text: '›' })])
        ]);
        var sync = function () {
            var cur = get();
            var o = options.find(function (x) { return x.v === cur; }) || options[0];
            val.textContent = o.l;
        };
        el._cycle = function (d) {
            var i = options.findIndex(function (x) { return x.v === get(); });
            i = (i + d + options.length) % options.length;
            set(options[i].v);
            sync();
        };
        el.addEventListener('click', function () { return el._cycle(1); });
        sync();
        return el;
    }
    function ActionRow(label, value, onSelect) {
        return h('div', { class: 'cycler focusable', onclick: onSelect }, [
            h('span', { text: label }),
            h('span', { class: 'cv' }, [value ? h('span', { text: value }) : null, h('span', { class: 'arrow', text: '›', style: 'opacity:1' })])
        ]);
    }
    function Keyboard(input, opts) {
        opts = opts || {};
        var wrap = h('div', { class: 'osk', 'data-group': '' });
        var fire = function () { return fireInput(input); };
        var max = function () { return (input.maxLength > 0 ? input.maxLength : 60); };
        var chars = 'abcdefghijklmnopqrstuvwxyz1234567890';
        for (var r = 0; r < 6; r++) {
            var row = h('div', { class: 'osk-row' });
            var _loop_2 = function (c) {
                var ch = chars[r * 6 + c];
                row.appendChild(h('div', {
                    class: 'key focusable', text: ch, 'data-default-focus': r === 0 && c === 0,
                    onclick: function () { var cur = String(input.value || ''); if (cur.length < max()) {
                        input.value = cur + ch;
                        fire();
                    } }
                }));
            };
            for (var c = 0; c < 6; c++) {
                _loop_2(c);
            }
            wrap.appendChild(row);
        }
        if (opts.symbols) {
            wrap.appendChild(h('div', { class: 'osk-row' }, ['.', ':', '/', '-'].map(function (sym) { return h('div', {
                class: 'key key-sym focusable', text: sym,
                onclick: function () { var cur = String(input.value || ''); if (cur.length < max()) {
                    input.value = cur + sym;
                    fire();
                } }
            }); })));
        }
        wrap.appendChild(h('div', { class: 'osk-row' }, [
            h('div', { class: 'key key-space focusable', text: 'Space', onclick: function () { var cur = String(input.value || ''); if (cur.length < max()) {
                    input.value = cur + ' ';
                    fire();
                } } }),
            h('div', { class: 'key wide focusable', html: icon('bksp'), 'aria-label': 'Backspace', onclick: function () { var cur = String(input.value || ''); input.value = cur.slice(0, -1); fire(); } }),
            h('div', { class: 'key wide focusable', text: 'Clear', onclick: function () { input.value = ''; fire(); } })
        ]));
        return wrap;
    }
    function NumericKeyboard(input) {
        var wrap = h('div', { class: 'osk osk-num', 'data-group': '' });
        var fire = function () { return fireInput(input); };
        var max = function () { return (input.maxLength > 0 ? input.maxLength : 6); };
        var rows = [
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9']
        ];
        rows.forEach(function (nums, rIdx) {
            var row = h('div', { class: 'osk-row' });
            nums.forEach(function (ch, cIdx) {
                row.appendChild(h('div', {
                    class: 'key focusable', text: ch, 'data-default-focus': rIdx === 0 && cIdx === 0,
                    onclick: function () { var cur = String(input.value || ''); if (cur.length < max()) {
                        input.value = cur + ch;
                        fire();
                    } }
                }));
            });
            wrap.appendChild(row);
        });
        wrap.appendChild(h('div', { class: 'osk-row' }, [
            h('div', { class: 'key num-wide focusable', html: icon('bksp'), 'aria-label': 'Backspace', onclick: function () { var cur = String(input.value || ''); input.value = cur.slice(0, -1); fire(); } }),
            h('div', { class: 'key focusable', text: '0', onclick: function () { var cur = String(input.value || ''); if (cur.length < max()) {
                    input.value = cur + '0';
                    fire();
                } } }),
            h('div', { class: 'key num-wide focusable', text: 'Clear', onclick: function () { input.value = ''; fire(); } })
        ]));
        return wrap;
    }
    // Normalizes poster/thumbnail URLs handling placeholders ('---'), missing protocols,
    // double protocols, relative paths, and CDN prefixes.
    function normalizeImageUrl(rawUrl, fallbackCdn, id, explicitOtt) {
        if (!rawUrl || typeof rawUrl !== 'string')
            return '';
        var url = rawUrl.trim();
        if (!url)
            return '';
        var cleanId = '';
        if (id) {
            cleanId = String(id).replace(/\.(?:jpg|png|webp|jpeg)$/i, '').replace(/^\/+/, '').trim();
        }
        else if (url.indexOf('--') === -1 && !/^(?:https?:)?\/\//i.test(url)) {
            cleanId = String(url).replace(/\.(?:jpg|png|webp|jpeg)$/i, '').replace(/^\/+/, '').trim();
        }
        var inferredOtt = explicitOtt || (/\/pv(?:epimg)?\//i.test(fallbackCdn || url) ? 'pv' :
            (/\/hs(?:epimg)?\//i.test(fallbackCdn || url) ? 'hs' : ''));
        var prov = detectProvider(cleanId, inferredOtt);
        var isHsId = (prov === 'hs');
        var isPvId = (prov === 'pv');
        var isNfId = (prov === 'nf');
        if (/^(?:https?:)?\/\//i.test(url) || url.indexOf('data:') === 0 || url.indexOf('blob:') === 0) {
            if (url.indexOf('--') > -1) {
                if (cleanId) {
                    url = url.replace(/--+/, cleanId);
                }
                else {
                    return '';
                }
            }
        }
        else {
            var cdn = (fallbackCdn || NM.storage.get('imgcdn_h') || NM.storage.get('imgcdn_v') || NM.storage.get('imgcdn') || '').trim();
            if (cdn && cdn.indexOf('--') > -1) {
                url = cdn.replace(/--+/, cleanId || 'thumb');
            }
            else if (cdn) {
                url = cdn.replace(/\/+$/, '') + '/' + url.replace(/^\/+/, '');
            }
        }
        // Provider CDN path correction when using imgcdn.kim or relative templates
        if (url.indexOf('imgcdn.kim') !== -1 || !/^https?:\/\//i.test(url)) {
            if (isPvId) {
                url = url.replace(/\/(?:poster|hs)\//g, '/pv/').replace(/\/pv\/h\/341\//g, '/pv/341/').replace(/\/hsepimg\//g, '/pv/341/').replace(/\/epimg\/\d*\/?/g, '/pv/341/');
            }
            else if (isHsId) {
                url = url.replace(/\/(?:poster|pv)\//g, '/hs/').replace(/\/hsepimg\//g, '/hs/h/341/').replace(/\/epimg\/\d*\/?/g, '/hs/h/341/');
                url = url.replace('/hs/h/166/', '/hs/h/341/').replace('/hs/v/166/', '/hs/v/341/');
            }
            else if (isNfId) {
                url = url.replace(/\/(?:pv|hs)\//g, '/poster/').replace(/\/poster\/v\/341\//g, '/poster/v/').replace(/\/hsepimg\//g, '/epimg/341/');
            }
        }
        if (/^http:\/\//i.test(url) && !/^http:\/\/(?:localhost|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[0-1])\.)/i.test(url)) {
            url = url.replace(/^http:\/\//i, 'https://');
        }
        url = url.replace(/([^:])\/\/+/g, '$1/');
        return url;
    }
    function makeCard(item, onClickOrOpts, maybeOpts) {
        var onClick = typeof onClickOrOpts === 'function' ? onClickOrOpts : null;
        var opts = (onClickOrOpts && typeof onClickOrOpts === 'object') ? onClickOrOpts : (maybeOpts || {});
        var title = (item.title || '').trim();
        var cachedTitle = (!title && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getTitle === 'function')
            ? NM.storage.getTitle(item.id)
            : '';
        if (cachedTitle && !title) {
            title = cachedTitle;
            item.title = cachedTitle;
        }
        var isNumeric = !title || /^#?\d+$/.test(title);
        var mediaKids = [];
        if (item.type === 'series' && !item.isContinueWatching) {
            mediaKids.push(h('div', { class: 'card-badge', text: 'SERIES' }));
        }
        var imdbBadgeEl = null;
        if (!item.isContinueWatching) {
            var cardImdb = parseFloat(item.imdbRating);
            if (!isNaN(cardImdb) && cardImdb > 0) {
                imdbBadgeEl = h('div', { class: 'card-imdb' + (cardImdb >= 8.5 ? ' high' : ''), text: '★ ' + cardImdb.toFixed(1) });
                mediaKids.push(imdbBadgeEl);
            }
        }
        var titleContainer = null;
        var titleTextEl = null;
        if (item.isContinueWatching) {
            mediaKids.push(h('div', { class: 'card-cw-play', html: icon('play') }));
            if (item.remainingMin && item.remainingMin > 0) {
                mediaKids.push(h('div', { class: 'card-time-left' }, [
                    h('span', { text: item.remainingMin + 'm left' })
                ]));
            }
            var titleKids = [];
            var mainTitle = (!isNumeric && item.title) ? item.title : '';
            if (mainTitle) {
                titleKids.push(h('div', { class: 'card-title-main', text: mainTitle }));
            }
            var isCardSeries = item.type === 'series' || !!item.seriesId || (item.season != null && item.episode != null);
            if (item.type === 'movie')
                isCardSeries = false;
            var subText = isCardSeries
                ? (item.subTitle || ('S' + (item.season || 1) + ':E' + (item.episode || 1) + (item.episodeTitle ? ' · ' + item.episodeTitle : '')))
                : ((item.year ? String(item.year) + ' • ' : '') + 'MOVIE');
            if (subText) {
                titleKids.push(h('div', { class: 'card-subtitle', text: subText }));
            }
            if (titleKids.length) {
                titleContainer = h('div', { class: 'card-title card-title-cw' }, titleKids);
            }
            if (item.progressPct && item.progressPct > 0) {
                mediaKids.push(h('div', { class: 'card-progress' }, [
                    h('div', { class: 'card-progress-bar', style: 'width:' + Math.min(100, item.progressPct) + '%;' })
                ]));
            }
        }
        else {
            titleTextEl = h('div', { class: 'card-title-text', text: isNumeric ? '' : title });
            titleContainer = h('div', { class: 'card-title' + (isNumeric ? ' card-title-placeholder' : '') }, [titleTextEl]);
        }
        var mediaEl = h('div', { class: 'card-media' }, mediaKids);
        var cardChildren = titleContainer ? [mediaEl, titleContainer] : [mediaEl];
        var c = h('div', { class: 'card focusable' + (item.isContinueWatching ? ' card-cw' : '') }, cardChildren);
        var mediaOpts = Object.assign({}, opts, { ownerCard: c });
        attachCardMedia(mediaEl, item, false, mediaOpts);
        c._item = item;
        c._mediaEl = mediaEl;
        c._titleContainer = titleContainer;
        c._titleTextEl = titleTextEl;
        c._imdbBadgeEl = imdbBadgeEl;
        c.addEventListener('click', onClick || (function () {
            if (item.isContinueWatching) {
                var isSeries = (item.type === 'series' || !!item.seriesId || (item.season != null && item.episode != null)) && item.type !== 'movie' && !item.isMovie;
                if (isSeries) {
                    resolveAndOpenSeries(item);
                }
                else {
                    Detail.open(item);
                }
            }
            else {
                Detail.open(item);
            }
        }));
        return c;
    }
    var TitleHydrator = {
        queue: [],
        active: 0,
        maxConcurrent: 3,
        paused: false,
        _navPaused: false,
        seen: {},
        _retryAfter: {},
        _gen: 0,
        _hydratedSinceSync: 0,
        _imdbQueued: {},
        _imdbOrder: [],
        _imdbQueue: [],
        _imdbActive: 0,
        _imdbTimer: null,
        _deferTimer: null,
        isPaused: function () {
            return !!(this.paused || this._navPaused);
        },
        cancelTimers: function () {
            clearTimeout(this._imdbTimer);
            this._imdbTimer = null;
            clearTimeout(this._deferTimer);
            this._deferTimer = null;
        },
        clear: function () {
            this._gen++;
            this.queue = [];
            this.active = 0;
            this._hydratedSinceSync = 0;
            this._imdbQueued = {};
            this._imdbOrder = [];
            this._imdbQueue = [];
            this._imdbActive = 0;
            clearTimeout(this._imdbTimer);
            clearTimeout(this._deferTimer);
            this._retryAfter = {};
            var seen = this.seen;
            Object.keys(seen).forEach(function (k) {
                if (seen[k] === true)
                    delete seen[k];
            });
        },
        prioritizeRow: function (rowEl, focusedCardEl) {
            if (!this.queue.length || (!rowEl && !focusedCardEl))
                return;
            var nextRowEl = rowEl && rowEl.nextElementSibling ? rowEl.nextElementSibling : null;
            var high = [];
            var mid = [];
            var rest = [];
            this.queue.forEach(function (t) {
                if (focusedCardEl && t.cardEl === focusedCardEl)
                    high.unshift(t);
                else if (rowEl && t.rowEl === rowEl)
                    high.push(t);
                else if (nextRowEl && t.rowEl === nextRowEl)
                    mid.push(t);
                else
                    rest.push(t);
            });
            this.queue = high.concat(mid, rest);
            this.process();
        },
        enqueue: function (item, cardEl, rowEl) {
            if (!item || !item.id)
                return;
            var needsMeta = !item.year || !item.d_lang || !item._lang || !item._lang.length;
            var title = (item.title || '').trim();
            var hasTitle = title && !/^#?\d+$/.test(title);
            if (hasTitle && !needsMeta) {
                this.enqueueImdb(item, cardEl);
                return;
            }
            if (this.seen[item.id] === true)
                return;
            if (this._retryAfter[item.id] && Date.now() < this._retryAfter[item.id])
                return;
            var cachedMeta = (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getMeta === 'function') ? NM.storage.getMeta(item.id) : null;
            if (cachedMeta && typeof Api !== 'undefined' && typeof Api.hydrateItemFromCache === 'function') {
                Api.hydrateItemFromCache(item);
                if (cardEl && cardEl._titleTextEl && item.title && !/^#?\d+$/.test(item.title)) {
                    this.applyTitle(item, cardEl, item.title);
                }
            }
            if (hasTitle && cachedMeta && cachedMeta.dl && cachedMeta.y) {
                this.enqueueImdb(item, cardEl);
                return;
            }
            if (this.seen[item.id] && this.seen[item.id] !== true && cardEl && cardEl._titleTextEl) {
                this.applyTitle(item, cardEl, this.seen[item.id]);
                this.enqueueImdb(item, cardEl);
                return;
            }
            this.seen[item.id] = true;
            this.queue.push({ item: item, cardEl: cardEl, rowEl: rowEl || null });
            this.process();
        },
        enqueueImdb: function (item, cardEl) {
            if (!item || !item.id || item.imdbRating || !item.title || /^#?\d+$/.test(item.title))
                return;
            if (this._imdbQueued[item.id] || typeof ImdbService === 'undefined')
                return;
            while (this._imdbOrder.length >= 250) {
                var oldId = this._imdbOrder.shift();
                if (oldId)
                    delete this._imdbQueued[oldId];
            }
            this._imdbQueued[item.id] = true;
            this._imdbOrder.push(item.id);
            this._imdbQueue.push({ item: item, cardEl: cardEl, gen: this._gen });
            this.scheduleImdbFlush(180);
        },
        scheduleImdbFlush: function (delayMs) {
            clearTimeout(this._imdbTimer);
            this._imdbTimer = null;
            if (this.isPaused() || !this._imdbQueue.length)
                return;
            var self = this;
            this._imdbTimer = setTimeout(function () {
                self._imdbTimer = null;
                self.flushImdb();
            }, delayMs || 160);
        },
        flushImdb: function () {
            if (this.isPaused() || !this._imdbQueue.length || typeof ImdbService === 'undefined')
                return;
            if ((typeof Nav !== 'undefined' && typeof Nav.isBusy === 'function' && Nav.isBusy(450)) ||
                (typeof Home !== 'undefined' && (Home._entering || Home._bgPaused || (typeof Nav !== 'undefined' && Nav.top() !== Home)))) {
                this.scheduleImdbFlush(480);
                return;
            }
            var conc = (typeof TvDevice !== 'undefined' && typeof TvDevice.getUiProfile === 'function')
                ? Math.max(1, Math.min(3, TvDevice.getUiProfile().hydratorConcurrency))
                : 1;
            var self = this;
            while (!this.isPaused() && this._imdbActive < conc && this._imdbQueue.length) {
                var job = this._imdbQueue.shift();
                if (!job || job.gen !== this._gen)
                    continue;
                this._imdbActive++;
                (function (j) {
                    ImdbService.getRating(j.item.title, j.item.year, j.item.type).then(function (r) {
                        if (j.gen !== self._gen)
                            return;
                        if (r && r > 0) {
                            j.item.imdbRating = r;
                            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.setMeta === 'function') {
                                NM.storage.setMeta(j.item.id, { r: r });
                            }
                            self.applyImdbBadge(j.item, j.cardEl, r);
                            if (++self._hydratedSinceSync % 12 === 0 && typeof Home !== 'undefined' && typeof Home.scheduleCuratedTierSync === 'function') {
                                Home.scheduleCuratedTierSync();
                            }
                        }
                    }).catch(function () { }).then(function () {
                        self._imdbActive = Math.max(0, self._imdbActive - 1);
                        if (self._imdbQueue.length && !self.isPaused()) {
                            self.scheduleImdbFlush(50);
                        }
                    });
                })(job);
            }
        },
        applyImdbBadge: function (item, cardEl, r) {
            if (!cardEl || !r || item.isContinueWatching)
                return;
            if (!cardEl._imdbBadgeEl) {
                cardEl._imdbBadgeEl = h('div', { class: 'card-imdb' + (r >= 8.5 ? ' high' : ''), text: '★ ' + r.toFixed(1) });
                (cardEl._mediaEl || cardEl).appendChild(cardEl._imdbBadgeEl);
            }
            else {
                cardEl._imdbBadgeEl.textContent = '★ ' + r.toFixed(1);
                cardEl._imdbBadgeEl.className = 'card-imdb' + (r >= 8.5 ? ' high' : '');
            }
        },
        process: function () {
            if (this.isPaused() || !this.queue.length)
                return;
            if ((typeof Nav !== 'undefined' && typeof Nav.isBusy === 'function' && Nav.isBusy(420)) ||
                (typeof Home !== 'undefined' && (Home._entering || Home._bgPaused || (typeof Nav !== 'undefined' && Nav.top() !== Home)))) {
                clearTimeout(this._deferTimer);
                var deferSelf = this;
                this._deferTimer = setTimeout(function () {
                    deferSelf._deferTimer = null;
                    deferSelf.process();
                }, 460);
                return;
            }
            var conc = (typeof TvDevice !== 'undefined' && typeof TvDevice.getUiProfile === 'function')
                ? TvDevice.getUiProfile().hydratorConcurrency
                : this.maxConcurrent;
            while (!this.isPaused() && this.active < conc && this.queue.length) {
                var task = this.queue.shift();
                var item = task.item;
                var cardEl = task.cardEl;
                this.active++;
                var self = this;
                if (typeof NM === 'undefined' || typeof NM.post !== 'function') {
                    self.active--;
                    continue;
                }
                var ott = (item && item._ott) || (typeof NM.storage !== 'undefined' ? NM.storage.getOtt() : 'nf');
                var gen = this._gen;
                (function (taskItem, taskCard, taskOtt, taskGen) {
                    NM.post(taskItem.id, '', taskOtt, true).then(function (d) {
                        if (taskGen !== self._gen)
                            return;
                        if (d && (d.title || d.title_name)) {
                            var t = String(d.title_name || d.title || '').trim();
                            if (t && !/^#?\d+$/.test(t)) {
                                self.seen[taskItem.id] = t;
                                self.applyTitle(taskItem, taskCard, t);
                                if (d.desc && !taskItem.description)
                                    taskItem.description = d.desc;
                                if (d.year && !taskItem.year)
                                    taskItem.year = d.year;
                                if (d.ua && !taskItem.rating)
                                    taskItem.rating = d.ua;
                                if (d.runtime && !taskItem.duration)
                                    taskItem.duration = d.runtime;
                                if (d.lang)
                                    taskItem._lang = d.lang;
                                if (d.d_lang)
                                    taskItem.d_lang = d.d_lang;
                                if (isTamilAvailableData(d))
                                    taskItem._isTamil = true;
                                var parsed = Api.parsePostResponse(d);
                                if (parsed.type)
                                    taskItem.type = parsed.type;
                                if (Array.isArray(parsed.languages) && parsed.languages.length)
                                    taskItem.languages = parsed.languages;
                                if (Array.isArray(parsed._suggest) && parsed._suggest.length && typeof Api.collectDiscoveredSuggests === 'function') {
                                    Api.collectDiscoveredSuggests(taskOtt, parsed._suggest);
                                }
                                if (parsed.imdbRating && !taskItem.imdbRating) {
                                    taskItem.imdbRating = parsed.imdbRating;
                                    self.applyImdbBadge(taskItem, taskCard, parsed.imdbRating);
                                }
                                else if (!taskItem.imdbRating) {
                                    self.enqueueImdb(taskItem, taskCard);
                                }
                                if (typeof Api._updateLedgerItemMeta === 'function')
                                    Api._updateLedgerItemMeta(taskOtt, taskItem);
                                var yrNum = parseInt(parsed.year || taskItem.year || '0', 10);
                                var curYr = getEffectiveYear();
                                if ((yrNum >= curYr - 1 || taskOtt === 'hs') && (++self._hydratedSinceSync % 10 === 0) && typeof Home !== 'undefined' && typeof Home.scheduleCuratedTierSync === 'function') {
                                    Home.scheduleCuratedTierSync();
                                }
                            }
                        }
                    }).catch(function () {
                        if (taskGen === self._gen) {
                            if (self.seen[taskItem.id] === true)
                                delete self.seen[taskItem.id];
                            self._retryAfter[taskItem.id] = Date.now() + 30000;
                        }
                    }).then(function () {
                        setTimeout(function () {
                            if (taskGen !== self._gen)
                                return;
                            self.active = Math.max(0, self.active - 1);
                            self.process();
                        }, 30);
                    });
                })(item, cardEl, ott, gen);
            }
        },
        applyTitle: function (item, cardEl, title) {
            if (!title)
                return;
            item.title = title;
            if (cardEl && cardEl._titleTextEl) {
                cardEl._titleTextEl.textContent = title;
                if (cardEl._titleContainer) {
                    cardEl._titleContainer.classList.remove('card-title-placeholder');
                }
            }
            if (typeof Home !== 'undefined' && Home.hero && Home.hero.id === item.id) {
                var htEl = Home._getHeroEl ? Home._getHeroEl('_heroTitleEl', 'hero-title') : $('hero-title');
                if (!item.namelogo && htEl) {
                    var tKey = 'txt:' + title;
                    if (Home._lastTitleKey !== tKey) {
                        Home._lastTitleKey = tKey;
                        htEl.textContent = title;
                        animateClassOnce(htEl, 'card-title-reveal', 360);
                    }
                }
            }
        }
    };
    var ContinueWatchingHydrator = {
        hydrate: function (item, cardEl) {
            if (!item || !item.isContinueWatching || item._cwHydrated)
                return;
            item._cwHydrated = true;
            var itemOtt = canonicalOttId((item && (item._ott || item.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
            var cwMeta = (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getContinueWatchingItem === 'function')
                ? NM.storage.getContinueWatchingItem(item.id, itemOtt)
                : null;
            if (cwMeta) {
                this.apply(item, cardEl, cwMeta);
                return;
            }
            if (typeof NM === 'undefined' || typeof NM.player !== 'function')
                return;
            var self = this;
            var ott = itemOtt;
            NM.player(item.id, ott).then(function (pl) {
                if (!pl)
                    return;
                var title = pl.title || '';
                var epTitle = (pl.ep_title || '').trim();
                var epCode = (pl.ep || '').trim();
                var sm = epCode ? epCode.match(/S(\d+)/i) : null;
                var em = epCode ? epCode.match(/E(\d+)/i) : null;
                var isMovie = false;
                if (item.type === 'movie' || item.isMovie || pl.type === 'm' || pl.type === 'movie') {
                    isMovie = true;
                }
                else if (item.type === 'series' || pl.type === 't' || pl.type === 'series') {
                    isMovie = false;
                }
                else {
                    var hasExplicitSeriesClues = (pl.season && pl.season.length > 0) || (pl.episodes && pl.episodes.length > 0) || (sm && em) || (epTitle && !/^(movie|film|part 1|full movie)$/i.test(epTitle));
                    isMovie = !hasExplicitSeriesClues;
                }
                var sNum = (!isMovie && sm) ? parseInt(sm[1], 10) : (!isMovie ? 1 : null);
                var epNum = (!isMovie && em) ? parseInt(em[1], 10) : (!isMovie ? 1 : null);
                var subTitle = isMovie
                    ? ((pl.year ? String(pl.year) + ' • ' : (item.year ? String(item.year) + ' • ' : '')) + 'MOVIE')
                    : (epTitle ? ('S' + sNum + ':E' + epNum + ' · ' + epTitle) : ('S' + sNum + ':E' + epNum));
                var prog = (typeof NM.storage !== 'undefined' && typeof NM.storage.getProgress === 'function')
                    ? NM.storage.getProgress(item.id)
                    : null;
                var pct = (prog && prog.pct) ? prog.pct : 0;
                var remainingMin = (prog && prog.remainingMin) ? prog.remainingMin : 0;
                // Only calculate if the user has actually watched progress (> 10s)
                if (!remainingMin && prog && prog.pos > 10) {
                    var runtimeStr = pl.runtime || item.duration || '';
                    var totalSec = toSec(runtimeStr);
                    if (totalSec > prog.pos) {
                        remainingMin = Math.ceil((totalSec - prog.pos) / 60);
                        pct = Math.min(100, Math.round((prog.pos / totalSec) * 100));
                    }
                }
                var recordImg = pl.img || pl.ep_poster || pl.poster || pl.d_img || item.image || '';
                var recordBackdrop = pl.backdrop || pl.d_img || item.backdrop || '';
                var record = {
                    id: String(item.id),
                    title: title,
                    seriesTitle: isMovie ? '' : title,
                    subTitle: subTitle,
                    episodeTitle: isMovie ? '' : epTitle,
                    season: isMovie ? null : sNum,
                    episode: isMovie ? null : epNum,
                    pct: pct,
                    remainingMin: remainingMin,
                    seriesId: null,
                    type: isMovie ? 'movie' : 'series',
                    image: recordImg,
                    backdrop: recordBackdrop,
                    ott: ott,
                    year: pl.year || item.year || '',
                    updatedAt: Date.now()
                };
                if (typeof NM.storage !== 'undefined') {
                    if (typeof NM.storage.saveContinueWatchingItem === 'function')
                        NM.storage.saveContinueWatchingItem(record);
                    if (title && typeof NM.storage.setTitle === 'function')
                        NM.storage.setTitle(item.id, title);
                }
                self.apply(item, cardEl, record);
                if (!isMovie && title && typeof NM.search === 'function') {
                    NM.search(title, ott).then(function (sr) {
                        var targetT = title.toLowerCase().trim();
                        var m = (sr.searchResult && sr.searchResult.find(function (x) {
                            return x.t && x.t.toLowerCase().trim() === targetT;
                        })) || null;
                        if (m && m.id) {
                            item.seriesId = m.id;
                            record.seriesId = m.id;
                            if (typeof NM.storage !== 'undefined' && typeof NM.storage.saveContinueWatchingItem === 'function') {
                                NM.storage.saveContinueWatchingItem(record);
                            }
                        }
                    }).catch(function () { });
                }
            }).catch(function () { });
        },
        apply: function (item, cardEl, data) {
            if (data.title)
                item.title = data.title;
            if (data.subTitle)
                item.subTitle = data.subTitle;
            item.season = (data.season != null) ? data.season : (data.type === 'movie' ? null : item.season);
            item.episode = (data.episode != null) ? data.episode : (data.type === 'movie' ? null : item.episode);
            if (data.seriesId)
                item.seriesId = data.seriesId;
            if (data.type)
                item.type = data.type;
            if (data.image)
                item.image = data.image;
            if (data.backdrop)
                item.backdrop = data.backdrop;
            if (data.pct !== undefined)
                item.progressPct = data.pct;
            if (data.remainingMin !== undefined)
                item.remainingMin = data.remainingMin;
            if (!cardEl)
                return;
            var mediaBox = cardEl._mediaEl || cardEl;
            attachCardMedia(mediaBox, item, false, { ownerCard: cardEl });
            // Time left badge: display ONLY when remainingMin > 0
            var timeBadge = mediaBox.querySelector('.card-time-left');
            if (item.remainingMin > 0) {
                if (timeBadge) {
                    var span = timeBadge.querySelector('span');
                    if (span)
                        span.textContent = item.remainingMin + 'm left';
                    timeBadge.style.display = 'block';
                }
                else {
                    timeBadge = h('div', { class: 'card-time-left' }, [
                        h('span', { text: item.remainingMin + 'm left' })
                    ]);
                    mediaBox.appendChild(timeBadge);
                }
            }
            else if (timeBadge) {
                timeBadge.style.display = 'none';
            }
            // Progress bar: display ONLY when progressPct > 0
            var progContainer = mediaBox.querySelector('.card-progress');
            if (item.progressPct > 0) {
                if (progContainer) {
                    var bar = progContainer.querySelector('.card-progress-bar');
                    if (bar)
                        bar.style.width = Math.min(100, item.progressPct) + '%';
                    progContainer.style.display = 'block';
                }
                else {
                    progContainer = h('div', { class: 'card-progress' }, [
                        h('div', { class: 'card-progress-bar', style: 'width:' + Math.min(100, item.progressPct) + '%;' })
                    ]);
                    mediaBox.appendChild(progContainer);
                }
            }
            else if (progContainer) {
                progContainer.style.display = 'none';
            }
            // Title & subtitle
            var cwTitleEl = cardEl.querySelector('.card-title-cw');
            if (item.title || item.subTitle) {
                if (cwTitleEl) {
                    var mainEl = cwTitleEl.querySelector('.card-title-main');
                    if (mainEl && item.title)
                        mainEl.textContent = item.title;
                    var subEl = cwTitleEl.querySelector('.card-subtitle');
                    if (subEl && item.subTitle)
                        subEl.textContent = item.subTitle;
                }
                else {
                    var kids = [];
                    if (item.title)
                        kids.push(h('div', { class: 'card-title-main', text: item.title }));
                    if (item.subTitle)
                        kids.push(h('div', { class: 'card-subtitle', text: item.subTitle }));
                    cwTitleEl = h('div', { class: 'card-title card-title-cw' }, kids);
                    cardEl.appendChild(cwTitleEl);
                    animateClassOnce(cwTitleEl, 'card-title-reveal', 600);
                }
            }
            if (typeof Home !== 'undefined' && Home.hero && Home.hero.id === item.id) {
                var htCwEl = Home._getHeroEl ? Home._getHeroEl('_heroTitleEl', 'hero-title') : $('hero-title');
                if (htCwEl && item.title) {
                    var cwTKey = 'txt:' + item.title;
                    if (Home._lastTitleKey !== cwTKey) {
                        Home._lastTitleKey = cwTKey;
                        htCwEl.textContent = item.title;
                    }
                }
                var subText = [item.subTitle, item.description].filter(Boolean).join('  ·  ');
                var hdCwEl = Home._getHeroEl ? Home._getHeroEl('_heroDescEl', 'hero-desc') : $('hero-desc');
                if (subText && hdCwEl && Home._lastDescKey !== subText) {
                    Home._lastDescKey = subText;
                    hdCwEl.textContent = subText;
                }
            }
            // Deduplication check: ensure no two cards in the same rail represent the same show
            if (cardEl && cardEl.parentElement) {
                var rail = cardEl.parentElement;
                var rowEl = rail.closest ? rail.closest('.row') : null;
                function safeRemoveCard(rmCard, preferredFallback) {
                    if (!rmCard)
                        return;
                    if (typeof Nav !== 'undefined' && Nav.focused === rmCard) {
                        var nextFocus = (preferredFallback && preferredFallback.parentNode && !preferredFallback.classList.contains('row-end')) ? preferredFallback : null;
                        if (!nextFocus && rmCard.nextElementSibling && !rmCard.nextElementSibling.classList.contains('row-end'))
                            nextFocus = rmCard.nextElementSibling;
                        if (!nextFocus && rmCard.previousElementSibling)
                            nextFocus = rmCard.previousElementSibling;
                        if (nextFocus)
                            Nav.focus(nextFocus, { noScroll: true });
                    }
                    rmCard.remove();
                    if (rowEl && typeof Home !== 'undefined' && typeof Home.updateRowCount === 'function') {
                        var activeCard = (typeof Nav !== 'undefined' && Nav.focused && rail.contains(Nav.focused)) ? Nav.focused : rail.querySelector('.card');
                        Home.updateRowCount(activeCard, rowEl);
                    }
                }
                var normThis = (item.title || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
                var allCards = rail.querySelectorAll('.card');
                for (var i = 0; i < allCards.length; i++) {
                    var c = allCards[i];
                    if (c === cardEl)
                        continue;
                    var o = c._item;
                    if (!o)
                        continue;
                    var normOther = (o.title || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
                    var sameSeries = (item.seriesId && o.seriesId && item.seriesId === o.seriesId);
                    var sameTitle = (normThis && normOther && normThis === normOther);
                    if (sameSeries || sameTitle) {
                        // If the other card already has episode details and this card doesn't, remove this one
                        if (o.subTitle && !item.subTitle) {
                            safeRemoveCard(cardEl, c);
                            return;
                        }
                        else if (!o.subTitle && item.subTitle) {
                            safeRemoveCard(c, cardEl);
                        }
                        else if (String(item.id) !== String(o.id)) {
                            // Both have subtitles or neither has: remove this duplicate card
                            safeRemoveCard(cardEl, c);
                            return;
                        }
                    }
                }
            }
        }
    };
    function seasonsLabel(item) {
        var n = (item.seasons || []).length;
        return n ? n + (n === 1 ? ' Season' : ' Seasons') : '';
    }
    var ImdbService = {
        cache: {},
        pending: {},
        _paused: false,
        _deferred: [],
        setPaused: function (paused) {
            var p = !!paused;
            this._paused = p;
            if (!p && this._deferred.length) {
                var queue = this._deferred.splice(0, this._deferred.length);
                for (var i = 0; i < queue.length; i++) {
                    try {
                        queue[i]();
                    }
                    catch (e) { }
                }
            }
        },
        getRating: function (rawTitle, year, type) {
            if (!rawTitle)
                return Promise.resolve(null);
            var t = String(rawTitle).split('—')[0].replace(/S\d+.*$/i, '').trim();
            if (!t || /^#?\d+$/.test(t))
                return Promise.resolve(null);
            var stripped = parseTitleLangVariant(t).baseTitle;
            var clean1 = stripped.replace(/\s*[\(\[].*?[\)\]]/g, '').trim();
            var clean2 = clean1.replace(/^(?:Marvel's|Disney's|Pixar's|Star Wars:)\s*/i, '').trim();
            var cacheKey = clean1.toLowerCase();
            if (this.cache[cacheKey] !== undefined) {
                return Promise.resolve(this.cache[cacheKey]);
            }
            if (typeof NM !== 'undefined' && NM.storage) {
                var stored = NM.storage.get('imdb_r_' + cacheKey);
                if (stored) {
                    var num = parseFloat(stored);
                    if (!isNaN(num) && num > 0) {
                        this.cache[cacheKey] = num;
                        return Promise.resolve(num);
                    }
                }
            }
            if (this.pending[cacheKey]) {
                return this.pending[cacheKey];
            }
            var self = this;
            var queries = [clean1];
            if (clean2 && clean2 !== clean1)
                queries.push(clean2);
            this.pending[cacheKey] = new Promise(function (resolve) {
                var started = false;
                var startFetch = function () {
                    if (started)
                        return;
                    started = true;
                    tryOmdb(0, !!yStr);
                };
                var storedKey = (typeof NM !== 'undefined' && NM.storage && NM.storage.get) ? NM.storage.get('omdb_apikey') : '';
                var omdbKeys = storedKey ? [storedKey] : ['trilogy', 'fc1fef96'];
                var key = omdbKeys[Math.floor(Math.random() * omdbKeys.length)];
                var yStr = (year && /^\d{4}$/.test(String(year).trim())) ? String(year).trim() : '';
                function tryOmdb(qIdx, withYear) {
                    if (qIdx >= queries.length)
                        return tryCinemeta();
                    var q = queries[qIdx];
                    var oType = (type === 'series') ? '&type=series' : (type === 'movie' ? '&type=movie' : '');
                    var oYear = (withYear && yStr) ? ('&y=' + yStr) : '';
                    var omdbUrl = 'https://www.omdbapi.com/?t=' + encodeURIComponent(q) + oType + oYear + '&apikey=' + key;
                    var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
                    var timer = controller ? setTimeout(function () { controller.abort(); }, 3500) : null;
                    var opts = controller ? { signal: controller.signal } : {};
                    fetch(omdbUrl, opts)
                        .then(function (res) { return res.json(); })
                        .then(function (data) {
                        if (timer)
                            clearTimeout(timer);
                        if (data && data.Response !== 'False' && data.imdbRating && data.imdbRating !== 'N/A') {
                            var r = parseFloat(data.imdbRating);
                            if (!isNaN(r) && r > 0) {
                                self.save(cacheKey, r);
                                resolve(r);
                                return;
                            }
                        }
                        if (withYear && yStr)
                            tryOmdb(qIdx, false);
                        else
                            tryOmdb(qIdx + 1, !!yStr);
                    })
                        .catch(function () {
                        if (timer)
                            clearTimeout(timer);
                        if (withYear && yStr)
                            tryOmdb(qIdx, false);
                        else
                            tryOmdb(qIdx + 1, !!yStr);
                    });
                }
                function tryCinemeta() {
                    var cType = (type === 'series') ? 'series' : 'movie';
                    var cinemetaSearchUrl = 'https://v3-cinemeta.strem.io/catalog/' + cType + '/top/search=' + encodeURIComponent(clean2 || clean1) + '.json';
                    var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
                    var timer = controller ? setTimeout(function () { controller.abort(); }, 3500) : null;
                    var opts = controller ? { signal: controller.signal } : {};
                    fetch(cinemetaSearchUrl, opts)
                        .then(function (d) { return d.json(); })
                        .then(function (d) {
                        if (timer)
                            clearTimeout(timer);
                        var metas = (d && Array.isArray(d.metas)) ? d.metas : [];
                        var picked = (yStr && metas.find(function (m) {
                            return m && m.releaseInfo && String(m.releaseInfo).indexOf(yStr) !== -1;
                        })) || metas[0];
                        if (picked && picked.imdb_id) {
                            var imdbId = picked.imdb_id;
                            var ctrl2 = (typeof AbortController !== 'undefined') ? new AbortController() : null;
                            var t2 = ctrl2 ? setTimeout(function () { ctrl2.abort(); }, 3500) : null;
                            var opts2 = ctrl2 ? { signal: ctrl2.signal } : {};
                            return fetch('https://v3-cinemeta.strem.io/meta/' + cType + '/' + imdbId + '.json', opts2)
                                .then(function (res2) { return res2.json(); })
                                .then(function (d2) {
                                if (t2)
                                    clearTimeout(t2);
                                var r2 = (d2 && d2.meta && d2.meta.imdbRating) ? parseFloat(d2.meta.imdbRating) : null;
                                if (r2 && !isNaN(r2) && r2 > 0) {
                                    self.save(cacheKey, r2);
                                    resolve(r2);
                                }
                                else {
                                    resolve(null);
                                }
                            }).catch(function () { if (t2)
                                clearTimeout(t2); resolve(null); });
                        }
                        else {
                            resolve(null);
                        }
                    })
                        .catch(function () {
                        if (timer)
                            clearTimeout(timer);
                        resolve(null);
                    });
                }
                if (self._paused && typeof Home !== 'undefined' && typeof Nav !== 'undefined' && Nav.top() === Home) {
                    self._deferred.push(startFetch);
                }
                else {
                    startFetch();
                }
            }).then(function (res) {
                delete self.pending[cacheKey];
                return res;
            });
            return this.pending[cacheKey];
        },
        save: function (cacheKey, rating) {
            this.cache[cacheKey] = rating;
            if (typeof NM !== 'undefined' && NM.storage) {
                try {
                    NM.storage.set('imdb_r_' + cacheKey, String(rating));
                    if (typeof NM.storage.touchCacheKey === 'function')
                        NM.storage.touchCacheKey('imdb_r_' + cacheKey);
                }
                catch (e) { }
            }
        }
    };
    function buildMetaKey(item) {
        if (!item)
            return '';
        var rawLangs = item.languages || item._lang || [];
        var langKey = '';
        if (Array.isArray(rawLangs) && rawLangs.length) {
            var lp = [];
            for (var i = 0; i < rawLangs.length; i++) {
                var x = rawLangs[i];
                if (!x)
                    continue;
                if (typeof x === 'string')
                    lp.push(x.trim());
                else if (typeof x === 'object')
                    lp.push((x.l || x.name || x.label || x.title || x.s || '').trim());
                else
                    lp.push(String(x).trim());
            }
            langKey = lp.join(',');
        }
        else if (typeof item.d_lang === 'string' && item.d_lang) {
            langKey = item.d_lang.toUpperCase();
        }
        var imdbVal = item.imdbRating || '';
        if (!imdbVal && item.title) {
            var cleanT = parseTitleLangVariant(String(item.title).split('—')[0].replace(/S\d+.*$/i, '')).baseTitle.replace(/\s*[\(\[].*?[\)\]]/g, '').trim().toLowerCase();
            var stored = (typeof NM !== 'undefined' && NM.storage) ? NM.storage.get('imdb_r_' + cleanT) : null;
            if (stored)
                imdbVal = stored;
        }
        return [
            item.id || '',
            item.year || '',
            imdbVal,
            item.rating || '',
            item.type || '',
            item.type === 'series' ? (seasonsLabel(item) || item.duration || '') : (item.duration || ''),
            langKey,
            Array.isArray(item.genres) ? item.genres.join(',') : ''
        ].join('\u0001');
    }
    function fillMeta(el, item) {
        var frag = document.createDocumentFragment();
        el._item = item;
        if (item.year)
            frag.appendChild(h('span', { text: String(item.year) }));
        // IMDb rating badge (if rating is >= 8.5 display in green, else yellow)
        var imdbRating = item.imdbRating;
        if (!imdbRating && item.title) {
            var cleanT = parseTitleLangVariant(String(item.title).split('—')[0].replace(/S\d+.*$/i, '')).baseTitle.replace(/\s*[\(\[].*?[\)\]]/g, '').trim().toLowerCase();
            var stored = (typeof NM !== 'undefined' && NM.storage) ? NM.storage.get('imdb_r_' + cleanT) : null;
            if (stored)
                imdbRating = parseFloat(stored);
        }
        if (imdbRating && !isNaN(imdbRating) && imdbRating > 0) {
            var isHigh = imdbRating >= 8.5;
            var badgeClass = 'badge imdb-badge ' + (isHigh ? 'imdb-high' : 'imdb-normal');
            var badge = h('span', { class: badgeClass }, [
                h('span', { class: 'imdb-badge-icon', text: 'IMDb' }),
                h('span', { text: '★ ' + imdbRating.toFixed(1) })
            ]);
            frag.appendChild(badge);
        }
        else if (item.title && typeof ImdbService !== 'undefined') {
            ImdbService.getRating(item.title, item.year, item.type).then(function (r) {
                if (r && !item.imdbRating) {
                    item.imdbRating = r;
                    if (el._item === item || (el.id === 'hero-meta' && Home.hero && (Home.hero === item || Home.hero.id === item.id)) || (el.id === 'detail-meta' && Detail.item && (Detail.item === item || Detail.item.id === item.id))) {
                        fillMeta(el, item);
                    }
                }
            });
        }
        if (item.rating && item.rating !== 'HD')
            frag.appendChild(h('span', { class: 'badge', text: String(item.rating) }));
        if (item.type === 'series') {
            var s = seasonsLabel(item) || item.duration || '';
            if (s)
                frag.appendChild(h('span', { text: s }));
        }
        else if (item.duration) {
            frag.appendChild(h('span', { text: String(item.duration) }));
        }
        frag.appendChild(h('span', { class: 'badge', text: 'HD' }));
        if (el.id === 'detail-meta') {
            var activeOtt = (typeof NM !== 'undefined' && NM.storage) ? NM.storage.getOtt() : 'nf';
            var provId = canonicalOttId(item._ott || item.ott || detectProvider(item.id, activeOtt));
            var pm = getProviderMeta(provId);
            frag.appendChild(h('span', { class: 'badge provider-badge provider-badge-' + pm.id }, [
                h('img', { class: 'provider-badge-icon', src: pm.icon, alt: '' }),
                h('span', { text: pm.short })
            ]));
        }
        // Audio languages listing (guaranteed clean strings, never [object Object])
        var rawLangs = item.languages || item._lang || [];
        var langs = [];
        if (Array.isArray(rawLangs)) {
            langs = rawLangs.map(function (x) {
                if (!x)
                    return '';
                if (typeof x === 'string')
                    return x.trim();
                if (typeof x === 'object')
                    return (x.l || x.name || x.label || x.title || x.s || '').trim();
                return String(x).trim();
            }).filter(Boolean);
        }
        else if (typeof item.d_lang === 'string' && item.d_lang) {
            langs = [item.d_lang.toUpperCase()];
        }
        if (langs.length) {
            var langStr = langs.slice(0, 4).join(', ') + (langs.length > 4 ? ' +' + (langs.length - 4) : '');
            frag.appendChild(h('span', { class: 'badge lang-badge', text: 'Audio: ' + langStr }));
        }
        if (item.genres && item.genres.length)
            frag.appendChild(h('span', { text: item.genres.join(' • ') }));
        el.textContent = '';
        el.appendChild(frag);
        if (el.id === 'hero-meta' && typeof Home !== 'undefined')
            Home._lastMetaKey = buildMetaKey(item);
    }
    // Build a playable object from a series + one episode (used by Player/Api.stream).
    function episodePlayable(series, ep) {
        var sNum = extractNumber(ep.season || series._season, 1);
        var epNum = extractNumber(ep.episode || ep.ep, 1);
        return {
            id: ep.id || (series.id + '-s' + sNum + 'e' + epNum),
            title: series.title + ' — S' + sNum + ':E' + epNum + (ep.title ? ' · ' + ep.title : ''),
            year: series.year, duration: ep.duration || '',
            url: ep.url, demoSubs: ep.demoSubs, headers: ep.headers,
            image: ep.image || series.image || series.backdrop || '',
            backdrop: series.backdrop || series.image || ep.image || '',
            _series: series.id, _season: sNum, _episode: epNum,
            _seriesObj: series,
            _epTitle: ep.title,
            _epDesc: ep.description,
            _epImage: ep.image || series.image || '',
            _ott: series._ott,
            type: 'series'
        };
    }
    function seasonEpisodes(series, seasonIdx) {
        var s = (series.seasons || [])[seasonIdx];
        if (!s || !Array.isArray(s.episodes))
            return [];
        var authSNum = extractNumber(s.season, seasonIdx + 1);
        var seen = {};
        var res = [];
        s.episodes.forEach(function (e) {
            if (!e)
                return;
            var epNum = extractNumber(e.episode || e.ep, 0);
            var epId = (e.id != null && String(e.id).trim()) ? String(e.id).trim() : '';
            var key = epId ? ('id_' + epId) : ('ep_' + epNum);
            if (seen[key])
                return;
            seen[key] = true;
            res.push(Object.assign({}, e, { season: authSNum }));
        });
        return res;
    }
    function firstEpisode(series, seasonIdx) {
        var eps = seasonEpisodes(series, seasonIdx || 0);
        return eps.length ? episodePlayable(series, eps[0]) : series;
    }
    function advanceToNextEpisode(item, autoplay) {
        if (!item)
            return Promise.resolve(null);
        var curOtt = (item && (item._ott || item.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf') || 'nf';
        var isSeries = (item.type === 'series' || !!item._series || !!item.seriesId) && item.type !== 'movie' && !item.isMovie;
        if (!isSeries) {
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.removeContinueWatchingItem === 'function') {
                NM.storage.removeContinueWatchingItem(item.id, curOtt);
                if (typeof Home !== 'undefined' && typeof Home.refreshContinueWatching === 'function') {
                    try {
                        Home.refreshContinueWatching();
                    }
                    catch (e) { }
                }
                if (typeof Detail !== 'undefined' && typeof Detail.refreshContinueWatching === 'function') {
                    try {
                        Detail.refreshContinueWatching();
                    }
                    catch (e) { }
                }
            }
            return Promise.resolve(null);
        }
        var seriesId = item._series || item.seriesId || (item._seriesObj && item._seriesObj.id);
        var curSeason = extractNumber(item._season || item.season, 1);
        var curEp = extractNumber(item._episode || item.episode, 1);
        var getSeriesPromise = (item._seriesObj && Array.isArray(item._seriesObj.seasons) && item._seriesObj.seasons.length)
            ? Promise.resolve(item._seriesObj)
            : (seriesId ? Api.detail(seriesId, curOtt).then(function (sObj) { item._seriesObj = sObj; return sObj; }) : Promise.resolve(null));
        return getSeriesPromise.then(function (seriesObj) {
            if (!seriesObj || !Array.isArray(seriesObj.seasons) || !seriesObj.seasons.length) {
                return null;
            }
            var seasons = seriesObj.seasons;
            var sIdx = seasons.findIndex(function (s) {
                return extractNumber(s.season, 0) === curSeason;
            });
            if (sIdx === -1)
                sIdx = 0;
            var activeSeason = seasons[sIdx];
            var ott = seriesObj._ott || curOtt;
            function ensureSeasonEpisodes(seasonObj, sPosIdx) {
                if (!seasonObj)
                    return Promise.resolve([]);
                var sNum = extractNumber(seasonObj.season, (sPosIdx || 0) + 1);
                var needsFull = !Array.isArray(seasonObj.episodes) || !seasonObj.episodes.length ||
                    (seasonObj._epLoaded !== 'done' && (seasonObj._hasMoreHint || (seasonObj._expectedCount && seasonObj.episodes.length < seasonObj._expectedCount)));
                if (!needsFull) {
                    return Promise.resolve(seasonObj.episodes.map(function (ep) { return Object.assign({}, ep, { season: sNum }); }));
                }
                var sId = seasonObj.id || seriesObj.id;
                return Api.loadAllEpisodes(sId, ott, { expectedCount: seasonObj._expectedCount || 0, seasonNum: sNum }).then(function (eps) {
                    var list = Array.isArray(eps) ? eps : [];
                    if (list.length >= (seasonObj.episodes || []).length || !list._partial) {
                        seasonObj.episodes = list.map(function (ep) { return Object.assign({}, ep, { season: sNum }); });
                    }
                    seasonObj._hasMoreHint = !!list._partial;
                    seasonObj._epLoaded = list._partial ? 'partial' : 'done';
                    return seasonObj.episodes;
                }).catch(function () {
                    return (seasonObj.episodes || []).map(function (ep) { return Object.assign({}, ep, { season: sNum }); });
                });
            }
            return ensureSeasonEpisodes(activeSeason, sIdx).then(function (eps) {
                var epIdx = eps.findIndex(function (e) {
                    return extractNumber(e.episode || e.ep, 0) === curEp;
                });
                if (epIdx > -1 && epIdx < eps.length - 1) {
                    var nextEp = eps[epIdx + 1];
                    var nextSNum = extractNumber(activeSeason.season, curSeason);
                    return finishAdvancing(seriesObj, nextEp, nextSNum, ott);
                }
                if (sIdx < seasons.length - 1) {
                    var nextSeason = seasons[sIdx + 1];
                    return ensureSeasonEpisodes(nextSeason, sIdx + 1).then(function (nextEps) {
                        if (nextEps && nextEps.length > 0) {
                            var nextEp = nextEps[0];
                            var nextSNum = extractNumber(nextSeason.season, curSeason + 1);
                            return finishAdvancing(seriesObj, nextEp, nextSNum, ott);
                        }
                        return finishAdvancing(seriesObj, null, null, ott);
                    });
                }
                return finishAdvancing(seriesObj, null, null, ott);
            });
        }).catch(function (err) {
            console.error('[advanceToNextEpisode] error:', err);
            return null;
        });
        function finishAdvancing(seriesObj, nextEp, nextSNum, ott) {
            if (nextEp) {
                var nextEpNum = extractNumber(nextEp.episode || nextEp.ep, curEp + 1);
                var nextEpTitle = nextEp.title || nextEp.ep_title || ('Episode ' + nextEpNum);
                var nextSubTitle = 'S' + nextSNum + ':E' + nextEpNum + (nextEpTitle ? ' · ' + nextEpTitle : '');
                var sTitle = seriesObj.title || item.seriesTitle || item.title || '';
                var nextRecord = {
                    id: String(nextEp.id || (seriesId + '-s' + nextSNum + 'e' + nextEpNum)),
                    seriesId: String(seriesId),
                    seriesTitle: sTitle,
                    title: sTitle,
                    subTitle: nextSubTitle,
                    episodeTitle: nextEpTitle,
                    season: nextSNum,
                    episode: nextEpNum,
                    image: nextEp.image || seriesObj.backdrop || seriesObj.image || item.image,
                    backdrop: seriesObj.backdrop || seriesObj.image || nextEp.image || item.backdrop,
                    description: nextEp.description || seriesObj.description || '',
                    pos: 0,
                    dur: nextEp.duration ? Math.round(toSec(nextEp.duration)) : 0,
                    pct: 0,
                    remainingMin: 0,
                    isNextEpisode: true,
                    type: 'series',
                    ott: ott,
                    updatedAt: Date.now()
                };
                if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.saveContinueWatchingItem === 'function') {
                    NM.storage.saveContinueWatchingItem(nextRecord);
                }
                if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.setSeriesSeason === 'function') {
                    NM.storage.setSeriesSeason(seriesId, nextSNum, nextEpNum, nextRecord.id, ott, 'watch');
                }
                if (typeof Home !== 'undefined' && typeof Home.refreshContinueWatching === 'function') {
                    try {
                        Home.refreshContinueWatching(false, { preserveFocus: true });
                    }
                    catch (e) { }
                }
                if (typeof Detail !== 'undefined' && typeof Detail.refreshContinueWatching === 'function') {
                    try {
                        Detail.refreshContinueWatching();
                    }
                    catch (e) { }
                }
                var playableNext = episodePlayable(seriesObj, Object.assign({}, nextEp, { season: nextSNum }));
                return playableNext;
            }
            else {
                // Completed series finale!
                if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.removeContinueWatchingItem === 'function') {
                    NM.storage.removeContinueWatchingItem(item.id, ott || curOtt);
                    if (seriesId)
                        NM.storage.removeContinueWatchingItem(seriesId, ott || curOtt);
                }
                if (typeof Home !== 'undefined' && typeof Home.refreshContinueWatching === 'function') {
                    try {
                        Home.refreshContinueWatching(false, { preserveFocus: true });
                    }
                    catch (e) { }
                }
                if (typeof Detail !== 'undefined' && typeof Detail.refreshContinueWatching === 'function') {
                    try {
                        Detail.refreshContinueWatching();
                    }
                    catch (e) { }
                }
                return null;
            }
        }
    }
    /* =====================================================================
     * Screens & layers
     * ===================================================================== */
    function makeRowHead(cat) {
        return h('div', { class: 'row-head' }, [
            h('div', { class: 'row-title', text: cat }),
            h('span', { class: 'row-count' })
        ]);
    }
    var NAV_TABS = [
        { id: 'nav-home', label: 'Home', mode: 'all' },
        { id: 'nav-movies', label: 'Movies', mode: 'movie' },
        { id: 'nav-series', label: 'TV Series', mode: 'series' }
    ];
    var Home = {
        el: $('home'), full: true, items: [], hero: null, filterMode: 'all', bgT: null, _loadSeq: 0, _suppressEmptyState: false, _entering: false, _bgPaused: false, _bgResumeT: null, _enterRaf: null, _lastHeroAnimAt: 0,
        _hdrNode: null, _rowsEl: null, _hdrFocusables: null, _lastTitleKey: null, _lastMetaKey: null, _lastDescKey: null, _lastHintKey: null,
        _getRowsEl: function () {
            if (!this._rowsEl || !this._rowsEl.parentNode)
                this._rowsEl = $('rows');
            return this._rowsEl;
        },
        _getHdrNode: function () {
            if (!this._hdrNode || !this._hdrNode.parentNode)
                this._hdrNode = (this.el && this.el.querySelector) ? this.el.querySelector('.home-header') : null;
            return this._hdrNode;
        },
        _getHeroEl: function (prop, id) {
            var el = this[prop];
            if (!el || !el.parentNode) {
                el = $(id);
                this[prop] = el;
            }
            return el;
        },
        _getHeroInfoEl: function () {
            if (!this._heroInfoEl || !this._heroInfoEl.parentNode)
                this._heroInfoEl = document.querySelector('#home-hero .hero-info');
            return this._heroInfoEl;
        },
        _getHdrFocusables: function () {
            var hdr = this._getHdrNode();
            if (!this._hdrFocusables || !this._hdrFocusables.length || (hdr && !hdr.contains(this._hdrFocusables[0]))) {
                this._hdrFocusables = hdr ? Array.prototype.slice.call(hdr.querySelectorAll('.focusable')) : [];
            }
            return this._hdrFocusables;
        },
        _getRowRail: function (rowEl) {
            if (!rowEl)
                return null;
            var rail = rowEl._railEl;
            if (!rail || !rowEl.contains(rail)) {
                rail = rowEl.querySelector('.row-rail');
                rowEl._railEl = rail;
            }
            return rail;
        },
        init: function () {
            var _this = this;
            this._inited = true;
            this._rowsEl = $('rows');
            this._hdrNode = (this.el && this.el.querySelector) ? this.el.querySelector('.home-header') : null;
            this._hdrFocusables = this._hdrNode ? Array.prototype.slice.call(this._hdrNode.querySelectorAll('.focusable')) : [];
            this._heroTitleEl = $('hero-title');
            this._heroMetaEl = $('hero-meta');
            this._heroDescEl = $('hero-desc');
            this._heroHintEl = $('hero-hint');
            this._heroBgEl = $('hero-bg');
            this._heroInfoEl = document.querySelector('#home-hero .hero-info');
            renderBrandLogo($('logo'));
            $('nav-search').innerHTML = icon('search') + 'Search';
            $('hdr-settings').innerHTML = icon('gear');
            NAV_TABS.forEach(function (t) { return $(t.id).addEventListener('click', function () { return _this.setFilter(t.mode); }); });
            $('nav-search').addEventListener('click', function () { return Search.open(); });
            $('hdr-profile').addEventListener('click', function () { return Profiles.open(false); });
            $('hdr-settings').addEventListener('click', function () { return Nav.push(SettingsModal); });
            $('hdr-ott').addEventListener('click', function () { return Nav.push(OttModal); });
            if (typeof App !== 'undefined' && typeof App.applyProviderTheme === 'function') {
                App.applyProviderTheme(typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf');
            }
            // Billboard & active-row highlight follow focused card with O(1) synchronous path + settled background loads.
            Nav.focusHook = function (el) {
                if (Nav.top() !== _this || !el)
                    return;
                var hdrNode = _this._getHdrNode();
                var inHeader = !!(hdrNode ? hdrNode.contains(el) : (el.closest && el.closest('.home-header')));
                if (hdrNode && hdrNode.classList)
                    hdrNode.classList.toggle('has-focus', inHeader);
                if (inHeader)
                    _this.lastHeader = el;
                var rows = _this._getRowsEl();
                if (el.classList && el.classList.contains('card') && el._item) {
                    _this.setHero(el._item, false, el);
                    var curRow_1 = el._rowEl && el._rowEl.parentNode ? el._rowEl : el.closest('.row');
                    if (curRow_1 && !el._rowEl)
                        el._rowEl = curRow_1;
                    if (rows && _this._activeRowEl !== curRow_1) {
                        if (_this._activeRowEl)
                            _this._activeRowEl.classList.remove('active-row');
                        _this._activeRowEl = curRow_1;
                        if (curRow_1)
                            curRow_1.classList.add('active-row');
                    }
                    _this.updateRowCount(el, curRow_1);
                    clearTimeout(_this._focusSettleT);
                    _this._focusSettleT = setTimeout(function () {
                        if (Nav.top() !== _this || Nav.focused !== el)
                            return;
                        if (rows && curRow_1) {
                            var rowIdx = (typeof curRow_1._rowIdx === 'number') ? curRow_1._rowIdx : Array.prototype.indexOf.call(rows.children, curRow_1);
                            if (rowIdx > -1 && typeof RowMediaLoader !== 'undefined')
                                RowMediaLoader.activateAround(rowIdx);
                        }
                        if (typeof TitleHydrator !== 'undefined')
                            TitleHydrator.prioritizeRow(curRow_1, el);
                    }, 70);
                }
                else if (inHeader) {
                    if (_this._activeRowEl) {
                        _this._activeRowEl.classList.remove('active-row');
                        _this._activeRowEl = null;
                    }
                }
            };
        },
        onBack: function () { Confirm.open('Exit ' + CONFIG.APP_NAME + '?', 'Exit', function () { return App.exit(); }); return true; },
        // Explicit row-based vertical navigation directly between header bar and rows.
        rowTarget: function (rail) {
            if (!rail)
                return null;
            var last = rail._last;
            if (last && last.parentNode === rail && !last.classList.contains('disabled'))
                return last;
            var firstEl = rail.firstElementChild;
            if (firstEl && firstEl.classList && firstEl.classList.contains('card') && !firstEl.classList.contains('disabled'))
                return firstEl;
            return rail.querySelector('.card');
        },
        onKey: function (key) {
            var _this = this;
            if (key !== 'UP' && key !== 'DOWN' && key !== 'LEFT' && key !== 'RIGHT')
                return false;
            var f = Nav.focused;
            if (!f)
                return false;
            var headerTarget = function () { return (_this.lastHeader && !_this.lastHeader.classList.contains('disabled') ? _this.lastHeader : $('nav-home')); };
            var hdrNode = this._getHdrNode();
            if (hdrNode ? hdrNode.contains(f) : f.closest('.home-header')) {
                if (key === 'DOWN') {
                    var rowsEl = this._getRowsEl();
                    var firstRow = rowsEl ? rowsEl.firstElementChild : null;
                    while (firstRow && !(firstRow.classList && firstRow.classList.contains('row')))
                        firstRow = firstRow.nextElementSibling;
                    var r = firstRow ? this._getRowRail(firstRow) : (rowsEl ? rowsEl.querySelector('.row-rail') : null);
                    if (r) {
                        Nav.focus(this.rowTarget(r));
                        return true;
                    }
                    var eb = rowsEl ? rowsEl.querySelector('.empty-box .focusable') : null;
                    if (eb) {
                        Nav.focus(eb);
                        return true;
                    }
                    return true;
                }
                if (key === 'LEFT' || key === 'RIGHT') {
                    var cachedHdr = this._getHdrFocusables();
                    var hdrEls = [];
                    for (var hci = 0; hci < cachedHdr.length; hci++) {
                        var hx = cachedHdr[hci];
                        if (hx && hx.classList && !hx.classList.contains('disabled') && !hx.classList.contains('hidden'))
                            hdrEls.push(hx);
                    }
                    var hi = hdrEls.indexOf(f);
                    if (hi > -1) {
                        var nextHi = key === 'RIGHT' ? Math.min(hdrEls.length - 1, hi + 1) : Math.max(0, hi - 1);
                        if (nextHi !== hi)
                            Nav.focus(hdrEls[nextHi]);
                    }
                }
                return true;
            }
            if (f.closest('.empty-box')) {
                if (key === 'UP') {
                    Nav.focus(headerTarget());
                    return true;
                }
                if (key === 'LEFT' || key === 'RIGHT') {
                    var sib = key === 'RIGHT' ? f.nextElementSibling : f.previousElementSibling;
                    while (sib && !(sib.classList && sib.classList.contains('focusable')))
                        sib = key === 'RIGHT' ? sib.nextElementSibling : sib.previousElementSibling;
                    if (sib)
                        Nav.focus(sib);
                }
                return true;
            }
            var curRow = (f._rowEl && f._rowEl.parentNode) ? f._rowEl : f.closest('.row');
            if (curRow) {
                if (!f._rowEl)
                    f._rowEl = curRow;
                if (key === 'LEFT' || key === 'RIGHT') {
                    var sib = key === 'RIGHT' ? f.nextElementSibling : f.previousElementSibling;
                    while (sib && !(sib.classList && sib.classList.contains('focusable') && !sib.classList.contains('disabled'))) {
                        sib = key === 'RIGHT' ? sib.nextElementSibling : sib.previousElementSibling;
                    }
                    if (sib)
                        Nav.focus(sib);
                    return true;
                }
                if (key === 'UP') {
                    var prevRow = curRow.previousElementSibling;
                    while (prevRow && !(prevRow.classList && prevRow.classList.contains('row')))
                        prevRow = prevRow.previousElementSibling;
                    Nav.focus(prevRow ? this.rowTarget(this._getRowRail(prevRow)) : headerTarget());
                    return true;
                }
                var nextRow = curRow.nextElementSibling;
                while (nextRow && !(nextRow.classList && nextRow.classList.contains('row')))
                    nextRow = nextRow.nextElementSibling;
                if (nextRow)
                    Nav.focus(this.rowTarget(this._getRowRail(nextRow)));
                return true;
            }
            return false;
        },
        refreshHeader: function () {
            var p = Store.profile;
            $('hdr-name').textContent = p ? capitalizeFirstLetter(p.name) : 'Guest';
            fillAvatarEl($('hdr-avatar'), p || { name: 'Guest', color: '#555', avatar: 'initial' });
            var ottBtn = $('hdr-ott');
            if (ottBtn) {
                var ottId = typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf';
                var pm = getProviderMeta(ottId);
                ottBtn.textContent = '';
                ottBtn.appendChild(h('img', { class: 'hdr-ott-icon', src: pm.icon, alt: '' }));
                ottBtn.appendChild(h('span', { class: 'hdr-ott-label', text: pm.short }));
                if (typeof App !== 'undefined' && typeof App.applyProviderTheme === 'function') {
                    App.applyProviderTheme(pm.id);
                }
            }
            if (typeof TvDevice !== 'undefined')
                TvDevice.updateBadges();
        },
        pauseBackgroundTransient: function (idleMs) {
            if (this._bgPaused || (typeof Nav !== 'undefined' && Nav.top() && Nav.top() !== this))
                return;
            clearTimeout(this._bgResumeT);
            this._bgResumeT = null;
            if (typeof TitleHydrator !== 'undefined') {
                TitleHydrator._navPaused = true;
                if (typeof TitleHydrator.cancelTimers === 'function')
                    TitleHydrator.cancelTimers();
            }
            if (typeof ImdbService !== 'undefined' && typeof ImdbService.setPaused === 'function') {
                ImdbService.setPaused(true);
            }
            if (typeof RowMediaLoader !== 'undefined' && typeof RowMediaLoader.pause === 'function') {
                RowMediaLoader.pause();
            }
            var self = this;
            this._bgResumeT = setTimeout(function () {
                self._bgResumeT = null;
                if (self._bgPaused || self._entering)
                    return;
                if (typeof Nav !== 'undefined' && Nav.top() !== self)
                    return;
                if (typeof TitleHydrator !== 'undefined') {
                    TitleHydrator._navPaused = false;
                    TitleHydrator.process();
                    if (typeof TitleHydrator.scheduleImdbFlush === 'function')
                        TitleHydrator.scheduleImdbFlush(180);
                }
                if (typeof ImdbService !== 'undefined' && typeof ImdbService.setPaused === 'function') {
                    ImdbService.setPaused(false);
                }
                if (typeof RowMediaLoader !== 'undefined') {
                    RowMediaLoader.scheduleIdleSweep(500);
                }
            }, idleMs || 480);
        },
        setBackgroundPaused: function (paused) {
            var p = !!paused;
            this._bgPaused = p;
            if (p) {
                clearTimeout(this._bgResumeT);
                this._bgResumeT = null;
                clearTimeout(this._focusSettleT);
            }
            if (typeof TitleHydrator !== 'undefined') {
                TitleHydrator.paused = p;
                if (p) {
                    if (typeof TitleHydrator.cancelTimers === 'function')
                        TitleHydrator.cancelTimers();
                }
                else {
                    TitleHydrator._navPaused = false;
                    TitleHydrator.process();
                    if (typeof TitleHydrator.scheduleImdbFlush === 'function')
                        TitleHydrator.scheduleImdbFlush(240);
                }
            }
            if (typeof ImdbService !== 'undefined' && typeof ImdbService.setPaused === 'function') {
                ImdbService.setPaused(p);
            }
            if (typeof RowMediaLoader !== 'undefined') {
                if (p) {
                    if (typeof RowMediaLoader.pause === 'function')
                        RowMediaLoader.pause();
                }
                else {
                    RowMediaLoader.scheduleIdleSweep();
                }
            }
        },
        playEntrance: function () {
            var _this = this;
            if (!this.el || !this.el.classList)
                return;
            this._entering = true;
            clearTimeout(this._enterT);
            cancelAnimRaf(this, '_enterRaf');
            if (typeof TitleHydrator !== 'undefined' && typeof TitleHydrator.cancelTimers === 'function')
                TitleHydrator.cancelTimers();
            if (typeof ImdbService !== 'undefined' && typeof ImdbService.setPaused === 'function')
                ImdbService.setPaused(true);
            if (typeof RowMediaLoader !== 'undefined' && typeof RowMediaLoader.pause === 'function')
                RowMediaLoader.pause();
            var startEnter = function () {
                if (!_this.el || !_this.el.classList)
                    return;
                _this.el.classList.add('home-entering');
                _this._enterT = setTimeout(function () {
                    _this._entering = false;
                    if (_this.el && _this.el.classList)
                        _this.el.classList.remove('home-entering');
                    if (!_this._bgPaused && (typeof Nav === 'undefined' || Nav.top() === _this)) {
                        if (typeof TitleHydrator !== 'undefined') {
                            TitleHydrator._navPaused = false;
                            TitleHydrator.process();
                            if (typeof TitleHydrator.scheduleImdbFlush === 'function')
                                TitleHydrator.scheduleImdbFlush(140);
                        }
                        if (typeof ImdbService !== 'undefined' && typeof ImdbService.setPaused === 'function')
                            ImdbService.setPaused(false);
                        if (typeof RowMediaLoader !== 'undefined')
                            RowMediaLoader.scheduleIdleSweep();
                    }
                }, 560);
            };
            if (this.el.classList.contains('home-entering')) {
                this.el.classList.remove('home-entering');
                scheduleAnimRaf(this, '_enterRaf', startEnter);
                return;
            }
            startEnter();
        },
        updateRowCount: function (cardEl, rowEl) {
            if (!rowEl || !cardEl)
                return;
            var countEl = rowEl._countEl;
            if (!countEl || !rowEl.contains(countEl)) {
                countEl = rowEl.querySelector ? rowEl.querySelector('.row-count') : null;
                rowEl._countEl = countEl;
            }
            var rail = this._getRowRail(rowEl);
            if (!countEl || !rail || !rail.children)
                return;
            var chLen = rail.children.length;
            if (rail._cachedChildrenLen !== chLen || typeof rail._cardCount !== 'number' || typeof cardEl._cardIdx !== 'number') {
                var idxCount = 0;
                for (var i = 0; i < chLen; i++) {
                    var ch = rail.children[i];
                    if (ch && ch.classList && ch.classList.contains('card')) {
                        ch._cardIdx = idxCount++;
                    }
                }
                rail._cardCount = idxCount;
                rail._cachedChildrenLen = chLen;
            }
            var total = rail._cardCount;
            if (!total) {
                countEl.textContent = '';
                return;
            }
            var idx = (typeof cardEl._cardIdx === 'number') ? cardEl._cardIdx : 0;
            var nextText = (idx + 1) + ' / ' + total;
            if (countEl.textContent !== nextText)
                countEl.textContent = nextText;
        },
        onResume: function () {
            this.setBackgroundPaused(false);
            if (this._switchingProvider) {
                this._switchingProvider = false;
                return;
            }
            this.refreshContinueWatching();
        },
        refreshContinueWatching: function (forceRender, opts) {
            if (!this.items)
                return;
            opts = opts || {};
            var preserveFocus = !!opts.preserveFocus;
            var ott = canonicalOttId((typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf') || 'nf');
            var cwMap = (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getContinueWatchingMap === 'function')
                ? NM.storage.getContinueWatchingMap(ott)
                : {};
            var cwList = [];
            var seenShows = {};
            var keys = Object.keys(cwMap).sort(function (a, b) {
                var tA = (cwMap[a] && cwMap[a].updatedAt) || 0;
                var tB = (cwMap[b] && cwMap[b].updatedAt) || 0;
                return tB - tA;
            });
            keys.forEach(function (k) {
                var r = cwMap[k];
                if (!r || !r.id)
                    return;
                // Provider consistency: ONLY display items matching the current OTT provider!
                var rawOtt = r.ott || (typeof NM !== 'undefined' && NM.detectOttFromId ? NM.detectOttFromId(r.id, ott) : ott);
                var itemOtt = (typeof NM !== 'undefined' && typeof NM.normalizeOtt === 'function')
                    ? NM.normalizeOtt(rawOtt)
                    : canonicalOttId(rawOtt);
                if (itemOtt !== ott)
                    return;
                // Cross-provider CDN mismatch guard: block legacy misclassified thumbnails belonging to another provider
                var rawImgCheck = String(r.image || r.backdrop || '').toLowerCase();
                if (rawImgCheck.indexOf('imgcdn.kim/') !== -1) {
                    if (ott === 'hs' && /\/(?:poster|epimg|pv|pvepimg)\//.test(rawImgCheck))
                        return;
                    if (ott === 'pv' && /\/(?:poster|epimg|hs|hsepimg)\//.test(rawImgCheck))
                        return;
                    if (ott === 'nf' && /\/(?:pv|pvepimg|hs|hsepimg)\//.test(rawImgCheck))
                        return;
                }
                // Check if finished (unless it's an explicit "Watch Next" episode queue)
                if (!r.isNextEpisode) {
                    if (r.completed || (r.pct && r.pct >= 95) || (r.dur > 0 && r.remainingMin != null && r.remainingMin <= 0)) {
                        return;
                    }
                    if (r.pos && r.dur && ((r.pos / r.dur) > 0.95 || (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.isProgressFinished === 'function' && NM.storage.isProgressFinished(r.pos, r.dur))))
                        return;
                }
                var sKey = r.seriesId ? ('sid_' + r.seriesId) : (r.seriesTitle ? ('t_' + r.seriesTitle.toLowerCase()) : ('id_' + r.id));
                if (seenShows[sKey])
                    return;
                seenShows[sKey] = true;
                var isSeries = (r.type === 'series' || (!!r.seriesId && (r.season != null || r.episode != null))) && r.type !== 'movie';
                if (r.type === 'movie')
                    isSeries = false;
                var sTitle = (isSeries && r.seriesTitle) ? r.seriesTitle : (r.title || '');
                var sNum = isSeries ? (r.season || 1) : null;
                var eNum = isSeries ? (r.episode || 1) : null;
                var epTitle = isSeries ? (r.episodeTitle || '') : '';
                var subTitle = isSeries
                    ? (r.subTitle || ('S' + sNum + ':E' + eNum + (epTitle ? ' · ' + epTitle : '')))
                    : ((r.year ? String(r.year) + ' • ' : '') + 'MOVIE');
                var remMin = r.isNextEpisode ? 0 : (r.remainingMin || (r.dur > r.pos ? Math.ceil((r.dur - r.pos) / 60) : 0));
                var progPct = r.isNextEpisode ? 0 : (r.pct || (r.dur > 0 ? Math.round((r.pos / r.dur) * 100) : 0));
                var itemCdnH = (itemOtt === 'hs') ? 'https://imgcdn.kim/hs/h/341/------------------.jpg' :
                    (itemOtt === 'pv') ? 'https://imgcdn.kim/pv/341/------------------.jpg' :
                        'https://imgcdn.kim/poster/341/------------------.jpg';
                var itemBackdropCdn = (itemOtt === 'hs') ? 'https://imgcdn.kim/hs/h/------------------.jpg' :
                    (itemOtt === 'pv') ? 'https://imgcdn.kim/pv/h/------------------.jpg' :
                        'https://imgcdn.kim/poster/h/------------------.jpg';
                var img = r.image || normalizeImageUrl(r.id + '.jpg', itemCdnH, r.id, itemOtt);
                var backdrop = r.backdrop || normalizeImageUrl(r.id + '.jpg', itemBackdropCdn, r.id, itemOtt);
                cwList.push({
                    id: String(r.id),
                    title: sTitle,
                    subTitle: subTitle,
                    description: r.description || '',
                    image: img,
                    backdrop: backdrop,
                    year: r.year || '',
                    duration: r.duration || '',
                    rating: r.rating || '',
                    genres: r.genres || [],
                    category: 'Continue Watching for You',
                    type: isSeries ? 'series' : 'movie',
                    seasons: [],
                    vertical: false,
                    isContinueWatching: true,
                    progressPct: progPct,
                    remainingMin: remMin,
                    seriesId: r.seriesId || null,
                    season: sNum,
                    episode: eNum,
                    isNextEpisode: !!r.isNextEpisode,
                    _ott: itemOtt,
                    updatedAt: r.updatedAt || 0
                });
            });
            var cwFingerprint = cwList.map(function (x) {
                return x.id + ':' + (x.episode || '') + ':' + (x.progressPct || 0) + ':' + (x.isNextEpisode ? 1 : 0) + ':' + (x.updatedAt || 0);
            }).join('|') + '@' + ott;
            if (!forceRender && this._lastCwFingerprint === cwFingerprint && document.querySelector('#rows .row')) {
                return;
            }
            this._lastCwFingerprint = cwFingerprint;
            var otherItems = this.items.filter(function (it) {
                return !it.isContinueWatching && !/continue/i.test(it.category || '');
            });
            this.items = cwList.concat(otherItems);
            var mode = this.filterMode || 'all';
            var visibleCw = (mode === 'movie')
                ? cwList.filter(function (x) { return x.type !== 'series'; })
                : (mode === 'series' ? cwList.filter(function (x) { return x.type === 'series'; }) : cwList);
            var rowsEl = $('rows');
            var firstRow = (rowsEl && typeof rowsEl.querySelector === 'function') ? rowsEl.querySelector('.row') : null;
            var firstTitleEl = firstRow ? firstRow.querySelector('.row-title') : null;
            var hadCwRow = !!(firstTitleEl && /Continue Watching/i.test(firstTitleEl.textContent));
            if (rowsEl && (preserveFocus || (Nav.top() && Nav.top() !== this && !forceRender))) {
                if (visibleCw.length > 0) {
                    var cwRowEl = hadCwRow ? firstRow : h('div', { class: 'row', 'data-anchor': '' }, [
                        makeRowHead('Continue Watching for You'),
                        h('div', { class: 'row-track', 'data-railx': '80' }, [h('div', { class: 'row-rail', 'data-group': '', 'data-hbound': '' })])
                    ]);
                    var rail = cwRowEl.querySelector('.row-rail');
                    if (rail) {
                        rail.textContent = '';
                        rail.__off = 0;
                        rail.__appliedX = 0;
                        rail.style.webkitTransform = rail.style.transform = 'translateX(0)';
                        var cwFrag = document.createDocumentFragment();
                        visibleCw.forEach(function (it, ci) {
                            var card = makeCard(it, { defer: false, rowEl: cwRowEl });
                            card._rowEl = cwRowEl;
                            card._cardIdx = ci;
                            cwFrag.appendChild(card);
                            ContinueWatchingHydrator.hydrate(it, card);
                        });
                        cwFrag.appendChild(h('div', { class: 'row-end' }));
                        rail.appendChild(cwFrag);
                        rail._cardCount = visibleCw.length;
                        rail._cachedChildrenLen = visibleCw.length + 1;
                        cwRowEl._railEl = rail;
                    }
                    if (!hadCwRow && rowsEl.insertBefore) {
                        rowsEl.insertBefore(cwRowEl, rowsEl.firstChild);
                    }
                    if (typeof RowMediaLoader !== 'undefined' && typeof rowsEl.querySelectorAll === 'function') {
                        RowMediaLoader.rows = Array.prototype.slice.call(rowsEl.querySelectorAll('.row'));
                        RowMediaLoader.activateRow(cwRowEl);
                    }
                    if (Nav.top() === this && Nav.focused && !this.el.contains(Nav.focused)) {
                        Nav.focus((rail && rail.querySelector('.card')) || $('nav-home'));
                    }
                    return;
                }
                else if (hadCwRow && firstRow.parentNode) {
                    firstRow.parentNode.removeChild(firstRow);
                    if (typeof RowMediaLoader !== 'undefined' && typeof rowsEl.querySelectorAll === 'function') {
                        RowMediaLoader.rows = Array.prototype.slice.call(rowsEl.querySelectorAll('.row'));
                    }
                    if (Nav.top() === this && Nav.focused && !this.el.contains(Nav.focused)) {
                        Nav.focus(this.rowTarget(document.querySelector('#rows .row-rail')) || $('nav-home'));
                    }
                    return;
                }
            }
            this.render();
            if (visibleCw.length > 0 && (!Nav.top() || Nav.top() === this)) {
                this.setHero(visibleCw[0], true);
            }
        },
        load: function (opts) {
            var _this = this;
            opts = opts || {};
            this._switchingProvider = false;
            var seq = ++this._loadSeq;
            var ottId = opts.ottId || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf');
            var pm = getProviderMeta(ottId);
            UI.loading(true, opts.entrance ? ('Loading ' + pm.name + '…') : 'Loading catalog…', opts.entrance ? pm.id : '');
            this.lastError = '';
            var mode = this.filterMode || 'all';
            return Api.catalog(mode)
                .then(function (items) {
                if (seq !== _this._loadSeq)
                    return;
                _this._suppressEmptyState = false;
                _this.items = items;
                _this.lastError = '';
                _this.refreshContinueWatching(true);
            })
                .catch(function (e) {
                if (seq !== _this._loadSeq)
                    return;
                _this._suppressEmptyState = false;
                _this.lastError = e ? e.message : 'Unknown error';
                if (e && e.isOtp) {
                    _this.lastError = 'OTP verification required';
                }
                else {
                    UI.toast('Could not load catalog: ' + _this.lastError, 'error');
                }
                _this.items = [];
            })
                .then(function () {
                if (seq !== _this._loadSeq)
                    return;
                _this._suppressEmptyState = false;
                if (!_this.items || !_this.items.length) {
                    _this.render();
                }
                if (opts.entrance || opts.animate || (_this.items && _this.items.length)) {
                    afterTwoFrames(function () {
                        if (seq !== _this._loadSeq)
                            return;
                        UI.loading(false);
                        _this.playEntrance();
                    });
                }
                else {
                    UI.loading(false);
                }
            });
        },
        visibleItems: function () {
            if (this.filterMode === 'movie')
                return this.items.filter(function (it) { return it.type !== 'series'; });
            if (this.filterMode === 'series')
                return this.items.filter(function (it) { return it.type === 'series'; });
            return this.items;
        },
        setFilter: function (mode) {
            if (this.filterMode !== mode) {
                this.filterMode = mode;
                this.load({ animate: true });
            }
            else if (Nav.top() === this) {
                var target = this.rowTarget(document.querySelector('#rows .row-rail')) || document.querySelector('#rows .empty-box .focusable') || $('nav-home');
                Nav.focus(target);
            }
        },
        confirmRemoveContinueWatching: function (cardOrItem) {
            var _this = this;
            var it = cardOrItem && cardOrItem._item ? cardOrItem._item : cardOrItem;
            if (!it || !it.id)
                return;
            var label = (it.title || 'this title').trim();
            Confirm.open('Remove "' + label + '" from Continue Watching?', 'Remove', function () {
                _this.removeContinueWatching(it);
            });
        },
        removeContinueWatching: function (it) {
            if (!it || !it.id)
                return;
            var remOtt = canonicalOttId((it && (it._ott || it.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.removeContinueWatchingItem === 'function') {
                NM.storage.removeContinueWatchingItem(it.id, remOtt);
                if (it.seriesId)
                    NM.storage.removeContinueWatchingItem(it.seriesId, remOtt);
            }
            this._lastCwFingerprint = null;
            this.refreshContinueWatching(true);
            if (typeof Detail !== 'undefined' && Detail.item && (String(Detail.item.id) === String(it.id) || (it.seriesId && String(Detail.item.seriesId) === String(it.seriesId)))) {
                Detail.hasResume = false;
                Detail.cwMeta = null;
                Detail.savedEpisodeId = null;
                Detail.savedRemainingMin = 0;
                Detail.savedPct = 0;
                if (Nav.top() === Detail)
                    Detail.render();
            }
            UI.toast('Removed from Continue Watching');
        },
        // Updates the fixed billboard cleanly with zero forced synchronous layout reflows.
        setHero: function (item, immediate, cardEl) {
            var _this = this;
            if (!item)
                return;
            var changed = this.hero !== item;
            this.hero = item;
            var heroTitleEl = this._getHeroEl('_heroTitleEl', 'hero-title');
            var heroMetaEl = this._getHeroEl('_heroMetaEl', 'hero-meta');
            var heroDescEl = this._getHeroEl('_heroDescEl', 'hero-desc');
            var heroHintEl = this._getHeroEl('_heroHintEl', 'hero-hint');
            var title = (item.title || '').trim();
            var isNumeric = !title || /^#?\d+$/.test(title);
            if (heroTitleEl) {
                if (item.namelogo) {
                    var logoSrc = typeof NM !== 'undefined' && typeof NM.proxyMediaUrl === 'function' ? NM.proxyMediaUrl(item.namelogo, item._imgRef) : item.namelogo;
                    var isImgLogo = /^(?:https?:|data:|blob:)/i.test(logoSrc) || logoSrc.indexOf('/') === 0;
                    var logoKey = isImgLogo ? ('logo:' + logoSrc + '|' + title) : ('txt:' + title);
                    if (this._lastTitleKey !== logoKey) {
                        this._lastTitleKey = logoKey;
                        heroTitleEl.textContent = '';
                        if (isImgLogo) {
                            heroTitleEl.appendChild(h('img', { src: logoSrc, style: 'max-height:100px;max-width:550px;object-fit:contain;', alt: title || '' }));
                        }
                        else {
                            heroTitleEl.textContent = title;
                        }
                    }
                }
                else {
                    var nextTitle = item.isContinueWatching && item.title ? item.title : (isNumeric ? '' : title);
                    var txtKey = 'txt:' + nextTitle;
                    if (this._lastTitleKey !== txtKey) {
                        this._lastTitleKey = txtKey;
                        heroTitleEl.textContent = nextTitle;
                    }
                }
            }
            var applyHeroMeta = function () {
                if (Home.hero !== item)
                    return;
                if (heroMetaEl) {
                    var mKey = buildMetaKey(item);
                    if (_this._lastMetaKey !== mKey) {
                        fillMeta(heroMetaEl, item);
                    }
                }
                var nowHeroAnim = Date.now();
                var heroCooldown = 180;
                var heroAnimDur = 240;
                if ((changed || immediate) && (immediate || !_this._lastHeroAnimAt || (nowHeroAnim - _this._lastHeroAnimAt) > heroCooldown)) {
                    _this._lastHeroAnimAt = nowHeroAnim;
                    animateClassOnce(_this._getHeroInfoEl(), 'hero-animate', heroAnimDur);
                }
                var hintEl = heroHintEl;
                if (item.isContinueWatching) {
                    if (heroTitleEl && item.title) {
                        var cwTKey = 'txt:' + item.title;
                        if (_this._lastTitleKey !== cwTKey) {
                            _this._lastTitleKey = cwTKey;
                            heroTitleEl.textContent = item.title;
                        }
                    }
                    var sub = item.subTitle || '';
                    var d = item.description || '';
                    var cwDesc = [sub, d].filter(Boolean).join('  ·  ');
                    if (heroDescEl && _this._lastDescKey !== cwDesc) {
                        _this._lastDescKey = cwDesc;
                        heroDescEl.textContent = cwDesc;
                    }
                    if (hintEl) {
                        var hk = item.isNextEpisode ? ('cw_next_' + (item.season || 1) + '_' + (item.episode || 1)) : 'cw_res';
                        if (_this._lastHintKey !== hk) {
                            _this._lastHintKey = hk;
                            var cwRKeys = '<span class="rkey-dot red"></span>Provider<span class="rkey-dot green"></span>Search<span class="rkey-dot yellow"></span>Remove<span class="rkey-dot blue"></span>Debug';
                            hintEl.innerHTML = (item.isNextEpisode
                                ? 'Press <strong>OK</strong> for Episodes &amp; Play Next (S' + (item.season || 1) + ' E' + (item.episode || 1) + ')'
                                : 'Press <strong>OK</strong> to open Preview &amp; Resume') + cwRKeys;
                        }
                    }
                }
                else if (!item.id) {
                    var empDesc = item.description || '';
                    if (heroDescEl && _this._lastDescKey !== empDesc) {
                        _this._lastDescKey = empDesc;
                        heroDescEl.textContent = empDesc;
                    }
                    if (hintEl && _this._lastHintKey !== 'empty') {
                        _this._lastHintKey = 'empty';
                        hintEl.innerHTML = 'Select <strong>Retry</strong> or adjust <strong>Proxy / Provider</strong> below';
                    }
                }
                else {
                    var normDesc = item.description || '';
                    if (heroDescEl && _this._lastDescKey !== normDesc) {
                        _this._lastDescKey = normDesc;
                        heroDescEl.textContent = normDesc;
                    }
                    if (hintEl) {
                        var thk = item.type === 'series' ? 'series' : 'movie';
                        if (_this._lastHintKey !== thk) {
                            _this._lastHintKey = thk;
                            var rHints = '<span class="rkey-dot red"></span>Provider<span class="rkey-dot green"></span>Search<span class="rkey-dot yellow"></span>Profile<span class="rkey-dot blue"></span>Debug';
                            hintEl.innerHTML = (item.type === 'series'
                                ? 'Press <strong>OK</strong> for Episodes &amp; Audio'
                                : 'Press <strong>OK</strong> for Preview &amp; Play') + rHints;
                        }
                    }
                }
            };
            clearTimeout(this._heroMetaT);
            if (immediate) {
                applyHeroMeta();
            }
            else {
                this._heroMetaT = setTimeout(applyHeroMeta, 75);
            }
            clearTimeout(this._heroHydrateTimer);
            this._heroHydrateTimer = setTimeout(function () {
                if (Home.hero !== item)
                    return;
                var nowTs = Date.now();
                if (item.isContinueWatching && (!item.title || isNumeric) && !item._fetchedCw && !item._fetchingCw && (!item._cwRetryAfter || nowTs >= item._cwRetryAfter)) {
                    item._fetchingCw = true;
                    var cwId = item.id;
                    if (typeof NM !== 'undefined' && typeof NM.player === 'function') {
                        var activeCwOtt = (typeof NM.storage !== 'undefined' ? NM.storage.getOtt() : 'nf');
                        var cwOtt = (item && item._ott) || (typeof NM.detectOttFromId === 'function' ? NM.detectOttFromId(cwId, activeCwOtt) : activeCwOtt);
                        NM.player(cwId, cwOtt).then(function (pl) {
                            item._fetchingCw = false;
                            if (!pl || !pl.title)
                                return;
                            item._fetchedCw = true;
                            item.title = pl.title;
                            if (pl.ep)
                                item.subTitle = pl.ep;
                            var sm = pl.ep ? pl.ep.match(/S(\d+)/i) : null;
                            var em = pl.ep ? pl.ep.match(/E(\d+)/i) : null;
                            if (sm)
                                item.season = parseInt(sm[1], 10);
                            if (em)
                                item.episode = parseInt(em[1], 10);
                            if (Home.hero && Home.hero.id === cwId) {
                                if (heroTitleEl && item.title) {
                                    var cwUpdTKey = 'txt:' + item.title;
                                    if (_this._lastTitleKey !== cwUpdTKey) {
                                        _this._lastTitleKey = cwUpdTKey;
                                        heroTitleEl.textContent = item.title;
                                    }
                                }
                                var subText = [item.subTitle, item.description].filter(Boolean).join('  ·  ');
                                if (subText && heroDescEl && _this._lastDescKey !== subText) {
                                    _this._lastDescKey = subText;
                                    heroDescEl.textContent = subText;
                                }
                                if (heroMetaEl)
                                    fillMeta(heroMetaEl, item);
                            }
                            if (typeof NM.search === 'function') {
                                NM.search(pl.title, cwOtt).then(function (sr) {
                                    var m = sr.searchResult && sr.searchResult.find(function (x) {
                                        return x.t && x.t.toLowerCase() === pl.title.toLowerCase();
                                    }) || (sr.searchResult && sr.searchResult[0]);
                                    if (m && m.id)
                                        item.seriesId = m.id;
                                }).catch(function () { });
                            }
                        }).catch(function () {
                            item._fetchingCw = false;
                            item._cwRetryAfter = Date.now() + 30000;
                        });
                    }
                    else {
                        item._fetchingCw = false;
                    }
                }
                if (item.id && !item.isContinueWatching && (!item.description || isNumeric) && !item._fetchedDetails && !item._fetchingDetails && (!item._detailsRetryAfter || nowTs >= item._detailsRetryAfter)) {
                    item._fetchingDetails = true;
                    var curId = item.id;
                    if (typeof NM !== 'undefined' && typeof NM.post === 'function') {
                        var activeDetOtt = (typeof NM.storage !== 'undefined' ? NM.storage.getOtt() : 'nf');
                        var postOtt = (item && item._ott) || (typeof NM.detectOttFromId === 'function' ? NM.detectOttFromId(curId, activeDetOtt) : activeDetOtt);
                        NM.post(curId, '', postOtt).then(function (d) {
                            item._fetchingDetails = false;
                            if (!d)
                                return;
                            item._fetchedDetails = true;
                            if (d.title && isNumeric) {
                                item.title = d.title;
                                if (typeof TitleHydrator !== 'undefined') {
                                    var fCard = document.querySelector('.card.focused');
                                    if (fCard && fCard._item && fCard._item.id === curId) {
                                        TitleHydrator.applyTitle(item, fCard, d.title);
                                    }
                                }
                            }
                            if (d.desc && !item.description)
                                item.description = d.desc;
                            if (d.year && !item.year)
                                item.year = d.year;
                            if (d.ua && !item.rating)
                                item.rating = d.ua;
                            if (d.runtime && !item.duration)
                                item.duration = d.runtime;
                            if (d.lang) {
                                item._lang = d.lang;
                                item.languages = (Array.isArray(d.lang) ? d.lang : [d.lang]).map(function (x) {
                                    if (!x)
                                        return '';
                                    if (typeof x === 'string')
                                        return x.trim();
                                    if (typeof x === 'object')
                                        return (x.l || x.name || x.label || x.title || x.s || '').trim();
                                    return String(x).trim();
                                }).filter(Boolean);
                            }
                            else if (d.d_lang) {
                                item.d_lang = d.d_lang;
                                item.languages = [d.d_lang.toUpperCase()];
                            }
                            if (Home.hero && Home.hero.id === curId) {
                                if (!item.namelogo && item.title && heroTitleEl) {
                                    var detUpdTKey = 'txt:' + item.title;
                                    if (_this._lastTitleKey !== detUpdTKey) {
                                        _this._lastTitleKey = detUpdTKey;
                                        heroTitleEl.textContent = item.title;
                                    }
                                }
                                if (item.description && heroDescEl && _this._lastDescKey !== item.description) {
                                    _this._lastDescKey = item.description;
                                    heroDescEl.textContent = item.description;
                                }
                                if (heroMetaEl)
                                    fillMeta(heroMetaEl, item);
                            }
                        }).catch(function () {
                            item._fetchingDetails = false;
                            item._detailsRetryAfter = Date.now() + 30000;
                        });
                    }
                    else {
                        item._fetchingDetails = false;
                    }
                }
            }, 520);
            if (!changed && !immediate)
                return;
            clearTimeout(this.bgT);
            var activeCard = cardEl || document.querySelector('.card.focused');
            var instantUrl = (activeCard && activeCard._item && activeCard._item.id === item.id && activeCard._loadedImgSrc) ? activeCard._loadedImgSrc : '';
            var paint = function () { setBackdropImage(_this._getHeroEl('_heroBgEl', 'hero-bg'), item, instantUrl); };
            var bgDelay = (typeof TvDevice !== 'undefined' && typeof TvDevice.getUiProfile === 'function')
                ? TvDevice.getUiProfile().heroBackdropDelayMs
                : 300;
            if (immediate)
                paint();
            else
                this.bgT = setTimeout(paint, bgDelay);
        },
        scheduleCuratedTierSync: function () {
            clearTimeout(this._tierSyncTimer);
            var self = this;
            this._tierSyncTimer = setTimeout(function () {
                if ((typeof Nav !== 'undefined' && typeof Nav.isBusy === 'function' && Nav.isBusy(1500)) ||
                    (typeof Nav !== 'undefined' && Nav.top() !== self) ||
                    self._entering) {
                    self.scheduleCuratedTierSync();
                    return;
                }
                self.syncCuratedTiersNonDisruptive();
            }, 2000);
        },
        syncCuratedTiersNonDisruptive: function () {
            if (!Api._lastCatalogRaw || Nav.top() !== this)
                return;
            var raw = Api._lastCatalogRaw;
            if ((this.filterMode || 'all') !== raw.mode)
                return;
            var rebuilt = Api.organizeCatalogTiers(raw.mainItems, raw.tamilSearchItems, raw.mode, raw.ott, raw.extraCandidates);
            if (!rebuilt || !rebuilt.length)
                return;
            var cwItems = (this.items || []).filter(function (it) { return it && it.isContinueWatching; });
            this.items = cwItems.concat(rebuilt);
            var rowsEl = $('rows');
            if (!rowsEl)
                return;
            var groups = {};
            var order = [];
            this.items.forEach(function (it) {
                var c = it.category || 'Featured';
                if (!groups[c]) {
                    groups[c] = [];
                    order.push(c);
                }
                groups[c].push(it);
            });
            var existingByTitle = {};
            var focusedRowEl = Nav.focused && Nav.focused.closest ? Nav.focused.closest('.row') : null;
            Array.prototype.forEach.call(rowsEl.querySelectorAll('.row'), function (rEl) {
                var rt = rEl.querySelector('.row-title');
                if (rt)
                    existingByTitle[rt.textContent] = rEl;
            });
            var focusedCardIdx = focusedRowEl && focusedRowEl.querySelector('.row-rail') ? Array.prototype.indexOf.call(rowsEl.children, focusedRowEl) : -1;
            var self = this;
            order.forEach(function (cat, rIdx) {
                var existingRow = existingByTitle[cat];
                if (existingRow) {
                    if (existingRow === focusedRowEl && !(rIdx === 0 && groups[cat].length > existingRow.querySelectorAll('.card').length))
                        return;
                    if (existingRow !== focusedRowEl && rIdx <= focusedCardIdx)
                        return;
                    var oldRail = existingRow.querySelector('.row-rail');
                    if (oldRail && groups[cat].length) {
                        if (existingRow === focusedRowEl) {
                            // Append newly discovered cards to the tail of Row 0 cleanly without disrupting current card focus!
                            var curCards = {};
                            Array.prototype.forEach.call(oldRail.querySelectorAll('.card'), function (c) {
                                if (c._item && c._item.id)
                                    curCards[String(c._item.id)] = true;
                            });
                            var isNewlyRow = /^NEWLY added \(/i.test(cat);
                            var endSpacer = oldRail.querySelector('.row-end');
                            var curCount = oldRail.querySelectorAll('.card').length;
                            groups[cat].forEach(function (it) {
                                if (!it || !it.id || curCards[String(it.id)])
                                    return;
                                if (isNewlyRow && curCount >= 10)
                                    return;
                                curCards[String(it.id)] = true;
                                curCount++;
                                var card = makeCard(it, { defer: false, rowEl: existingRow });
                                if (endSpacer)
                                    oldRail.insertBefore(card, endSpacer);
                                else
                                    oldRail.appendChild(card);
                                if (!it.isContinueWatching)
                                    TitleHydrator.enqueue(it, card, existingRow);
                            });
                            if (typeof Nav !== 'undefined' && Nav.focused && existingRow.contains(Nav.focused)) {
                                self.updateRowCount(Nav.focused, existingRow);
                            }
                            return;
                        }
                        oldRail.textContent = '';
                        oldRail.__off = 0;
                        oldRail.__appliedX = 0;
                        oldRail.style.webkitTransform = oldRail.style.transform = 'translateX(0)';
                        var oldFrag = document.createDocumentFragment();
                        groups[cat].forEach(function (it, ci) {
                            var card = makeCard(it, { defer: rIdx >= 4, rowEl: existingRow });
                            card._rowEl = existingRow;
                            card._cardIdx = ci;
                            oldFrag.appendChild(card);
                            if (!it.isContinueWatching)
                                TitleHydrator.enqueue(it, card, existingRow);
                        });
                        oldFrag.appendChild(h('div', { class: 'row-end' }));
                        oldRail.appendChild(oldFrag);
                        oldRail._cardCount = groups[cat].length;
                        oldRail._cachedChildrenLen = groups[cat].length + 1;
                        existingRow._railEl = oldRail;
                        if (existingRow._mediaActivated) {
                            existingRow._mediaActivated = false;
                            if (typeof RowMediaLoader !== 'undefined')
                                RowMediaLoader.activateRow(existingRow);
                        }
                    }
                }
                else if (rIdx > Math.max(0, focusedCardIdx)) {
                    var rail_1 = h('div', { class: 'row-rail', 'data-group': '', 'data-hbound': '' });
                    var track = h('div', { class: 'row-track', 'data-railx': '80' }, [rail_1]);
                    var newRow_1 = h('div', { class: 'row', 'data-anchor': '' }, [makeRowHead(cat), track]);
                    newRow_1._railEl = rail_1;
                    track._railEl = rail_1;
                    var newRailFrag = document.createDocumentFragment();
                    groups[cat].forEach(function (it, ci) {
                        var card = makeCard(it, { defer: rIdx >= 2, rowEl: newRow_1 });
                        card._rowEl = newRow_1;
                        card._cardIdx = ci;
                        newRailFrag.appendChild(card);
                        if (!it.isContinueWatching)
                            TitleHydrator.enqueue(it, card, newRow_1);
                    });
                    newRailFrag.appendChild(h('div', { class: 'row-end' }));
                    rail_1.appendChild(newRailFrag);
                    rail_1._cardCount = groups[cat].length;
                    rail_1._cachedChildrenLen = groups[cat].length + 1;
                    var insertBeforeEl = null;
                    for (var nx = rIdx + 1; nx < order.length; nx++) {
                        if (existingByTitle[order[nx]] && existingByTitle[order[nx]].parentNode === rowsEl) {
                            insertBeforeEl = existingByTitle[order[nx]];
                            break;
                        }
                    }
                    if (insertBeforeEl)
                        rowsEl.insertBefore(newRow_1, insertBeforeEl);
                    else
                        rowsEl.appendChild(newRow_1);
                    existingByTitle[cat] = newRow_1;
                }
            });
            if (typeof RowMediaLoader !== 'undefined') {
                var syncedRows = Array.prototype.slice.call(rowsEl.querySelectorAll('.row'));
                for (var sri = 0; sri < syncedRows.length; sri++)
                    syncedRows[sri]._rowIdx = sri;
                RowMediaLoader.rows = syncedRows;
                RowMediaLoader.activateAround(Math.max(0, focusedCardIdx));
                RowMediaLoader.scheduleIdleSweep();
            }
        },
        render: function () {
            var _this = this;
            NAV_TABS.forEach(function (t) { return $(t.id).classList.toggle('active', t.mode === _this.filterMode); });
            var items = this.visibleItems();
            var rows = this._getRowsEl();
            rows.textContent = '';
            rows.__off = 0;
            rows.__appliedY = 0;
            this._activeRowEl = null;
            rows.style.webkitTransform = rows.style.transform = 'translateY(0)';
            if (typeof TitleHydrator !== 'undefined')
                TitleHydrator.clear();
            if (typeof RowMediaLoader !== 'undefined')
                RowMediaLoader.reset();
            var order = [], groups = {};
            items.forEach(function (it) {
                var c = it.category || 'Featured';
                if (!groups[c]) {
                    groups[c] = [];
                    order.push(c);
                }
                groups[c].push(it);
            });
            var rowsFrag = document.createDocumentFragment();
            order.forEach(function (cat, rIdx) {
                var rail = h('div', { class: 'row-rail', 'data-group': '', 'data-hbound': '' });
                var track = h('div', { class: 'row-track', 'data-railx': '80' }, [rail]);
                var rowHead = makeRowHead(cat);
                var rowEl = h('div', { class: 'row', 'data-anchor': '' }, [rowHead, track]);
                rowEl._railEl = rail;
                rowEl._countEl = rowHead.querySelector ? rowHead.querySelector('.row-count') : null;
                rowEl._rowIdx = rIdx;
                track._railEl = rail;
                var railFrag = document.createDocumentFragment();
                var catItems = groups[cat];
                for (var ci = 0; ci < catItems.length; ci++) {
                    var it = catItems[ci];
                    var card = makeCard(it, { defer: rIdx >= 2 && !it.isContinueWatching, rowEl: rowEl });
                    card._rowEl = rowEl;
                    card._cardIdx = ci;
                    railFrag.appendChild(card);
                    if (it.isContinueWatching) {
                        ContinueWatchingHydrator.hydrate(it, card);
                    }
                    else {
                        TitleHydrator.enqueue(it, card, rowEl);
                    }
                }
                railFrag.appendChild(h('div', { class: 'row-end' }));
                rail.appendChild(railFrag);
                rail._cardCount = catItems.length;
                rail._cachedChildrenLen = catItems.length + 1;
                rowsFrag.appendChild(rowEl);
                if (typeof RowMediaLoader !== 'undefined')
                    RowMediaLoader.registerRow(rowEl);
            });
            rows.appendChild(rowsFrag);
            if (typeof RowMediaLoader !== 'undefined') {
                RowMediaLoader.activateAround(0);
                RowMediaLoader.scheduleIdleSweep();
            }
            if (!items.length && !this._suppressEmptyState) {
                var emptyMsg = this.lastError ? ('Catalog notice: ' + this.lastError) : (this.filterMode === 'series' ? 'No series available.' : 'Nothing to show yet.');
                var emptyBox = h('div', { class: 'empty-box' }, [
                    h('div', { class: 'empty-title', text: emptyMsg }),
                    h('div', { class: 'empty-sub', text: 'Check your connection, verify OTP, switch provider, or view live server diagnostics.' }),
                    h('div', { class: 'empty-actions' }, [
                        h('div', { class: 'btn primary focusable', text: 'Retry', onclick: function () {
                                UI.loading(true, 'Detecting server & connecting…');
                                NM.detectProxy(4)
                                    .then(function () { return NM.resolve(); })
                                    .then(function () { return Home.load(); })
                                    .catch(function (err) {
                                    UI.loading(false);
                                    UI.toast('Retry failed: ' + (err ? err.message : 'No connection'), 'error');
                                });
                            } }),
                        h('div', { class: 'btn focusable', text: 'Proxy Settings', onclick: function () { return ProxyModal.open(); } }),
                        h('div', { class: 'btn focusable', text: 'Switch Provider', onclick: function () { return Nav.push(OttModal); } }),
                        h('div', { class: 'btn focusable', text: 'Enter OTP', onclick: function () { return OtpScreen.open(); } }),
                        h('div', { class: 'btn focusable', text: 'Diagnostics', onclick: function () { return DebugDrawer.toggle(); } })
                    ])
                ]);
                rows.appendChild(emptyBox);
                this.setHero({
                    title: CONFIG.APP_NAME,
                    description: this.lastError ? ('Notice: ' + this.lastError + '. Use buttons below to retry or switch provider.') : 'Select an OTT provider or browse categories once loaded.',
                    year: 'TV',
                    rating: '',
                    category: 'Welcome',
                    type: 'movie'
                }, true);
                var firstEmptyBtn = emptyBox.querySelector('.focusable');
                var target = firstEmptyBtn || $('nav-home');
                this.savedFocus = target;
                if (Nav.top() === this)
                    Nav.focus(target);
            }
            else {
                this.setHero(items[0], true);
                var firstRowEl = document.querySelector('#rows .row');
                var target_1 = this.rowTarget(document.querySelector('#rows .row-rail')) || $('nav-home');
                this.savedFocus = target_1;
                if (firstRowEl && target_1 && target_1.classList && target_1.classList.contains('card')) {
                    firstRowEl.classList.add('active-row');
                    this._activeRowEl = firstRowEl;
                    this.updateRowCount(target_1, firstRowEl);
                }
                if (Nav.top() === this)
                    Nav.focus(target_1);
            }
        }
    };
    var SEARCH_CHIPS = ['Action', 'Hindi', 'English', 'Punjabi', 'Sci-Fi', 'Comedy', 'Thriller'];
    var Search = {
        el: $('search'), full: true, seq: 0, _staggerTimers: [],
        clearStagger: function () {
            this._staggerTimers.forEach(function (t) { return clearTimeout(t); });
            this._staggerTimers = [];
        },
        onClose: function () { this.clearStagger(); },
        renderChips: function () {
            var _this = this;
            var box = $('search-chips');
            if (!box)
                return;
            box.textContent = '';
            SEARCH_CHIPS.forEach(function (term) {
                var chip = h('div', { class: 'search-chip focusable', role: 'button', tabindex: '0', text: term });
                chip._term = term;
                chip.addEventListener('click', function () {
                    var input = $('search-input');
                    var nextQ = (input.value || '').trim().toLowerCase() === term.toLowerCase() ? '' : term;
                    input.value = nextQ;
                    _this.run(nextQ);
                });
                box.appendChild(chip);
            });
        },
        syncChips: function (q) {
            var box = $('search-chips');
            if (!box || !box.children)
                return;
            var norm = String(q || '').trim().toLowerCase();
            Array.prototype.forEach.call(box.children, function (c) {
                if (c && c.classList)
                    c.classList.toggle('active', !!norm && String(c._term || '').toLowerCase() === norm);
            });
        },
        init: function () {
            var _this = this;
            this._inited = true;
            renderBrandLogo($('search-logo'));
            var input = $('search-input');
            $('search-osk').appendChild(Keyboard(input));
            this.renderChips();
            input.addEventListener('input', debounce(function () { return _this.run(input.value); }, CONFIG.SEARCH_DEBOUNCE_MS));
            input._onSubmit = function () { return _this.run(input.value); };
        },
        open: function () { ensureLayerInit(this); Nav.push(this); animateClassOnce(this.el, 'search-entering', 450); this.run($('search-input').value); },
        run: function (q) {
            var _this = this;
            q = (q || '').trim();
            var seq = ++this.seq;
            this.clearStagger();
            this.syncChips(q);
            if (!q) {
                this.show(Home.items.slice(0, 24), 'Popular titles');
                return;
            }
            $('search-title').textContent = 'Searching…';
            Api.search(q)
                .then(function (items) { if (seq === _this.seq)
                _this.show(items, items.length ? 'Results for "' + q + '"' : 'No results for "' + q + '"'); })
                .catch(function (e) { if (seq === _this.seq)
                $('search-title').textContent = 'Search failed: ' + e.message; });
        },
        show: function (items, title) {
            var _this = this;
            items = consolidateLanguageVariants(items || []);
            this.clearStagger();
            var showSeq = this.seq;
            $('search-title').textContent = title;
            var box = $('search-results');
            var hadFocus = Nav.focused && box.contains(Nav.focused);
            box.textContent = '';
            box._last = null;
            var buckets = {};
            var frag = document.createDocumentFragment();
            items.forEach(function (it, idx) {
                var batch = Math.floor(idx / 6);
                if (batch === 0) {
                    frag.appendChild(makeCard(it, { defer: false }));
                }
                else {
                    if (!buckets[batch])
                        buckets[batch] = { _mediaActivated: false, _pendingMedia: [] };
                    frag.appendChild(makeCard(it, { defer: true, rowEl: buckets[batch] }));
                }
            });
            box.appendChild(frag);
            Object.keys(buckets).forEach(function (k) {
                var batchNum = Number(k);
                var bucket = buckets[k];
                var t = setTimeout(function () {
                    if (showSeq !== _this.seq || !Nav.has(_this))
                        return;
                    RowMediaLoader.activateRow(bucket);
                }, batchNum * 110);
                _this._staggerTimers.push(t);
            });
            $('search-scroll').scrollTop = 0;
            if (hadFocus && Nav.top() === this)
                Nav.focus(box.firstChild || Nav.first(this.el));
        }
    };
    var Detail = {
        el: $('detail'), full: true, item: null, season: 0,
        targetEpisodeId: null, targetEpisodeNum: null, targetSeasonNum: null,
        savedEpisodeId: null, savedEpisodeNum: null, savedSeasonNum: null,
        savedRemainingMin: 0, savedPct: 0, cwMeta: null,
        needsInitialFocus: false,
        fromCwRoute: false,
        hasResume: false,
        _openSeq: 0,
        _navSeq: 0,
        _wlBusy: false,
        openSeriesWithEpisode: function (seriesId, seasonNum, epNum, epId) {
            var navSeq = ++this._navSeq;
            UI.loading(true, 'Opening series…');
            var self = this;
            this.targetEpisodeId = epId ? String(epId) : null;
            this.targetEpisodeNum = epNum || 1;
            this.targetSeasonNum = seasonNum || 1;
            this.savedEpisodeId = this.targetEpisodeId;
            this.savedEpisodeNum = this.targetEpisodeNum;
            this.savedSeasonNum = this.targetSeasonNum;
            this.needsInitialFocus = true;
            this.fromCwRoute = true;
            this.hasResume = true;
            // Check storage for saved continue watching item to get accurate remainingMin and pct
            var activeOtt = (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : '');
            var cw = null;
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getContinueWatchingItem === 'function') {
                cw = (epId ? NM.storage.getContinueWatchingItem(epId, activeOtt) : null) ||
                    NM.storage.getContinueWatchingItem(seriesId, activeOtt);
            }
            if (cw) {
                this.cwMeta = cw;
                this.savedRemainingMin = cw.remainingMin || (cw.dur > cw.pos ? Math.ceil((cw.dur - cw.pos) / 60) : 0);
                this.savedPct = cw.pct || (cw.dur > 0 ? Math.round((cw.pos / cw.dur) * 100) : 0);
            }
            var cwOtt = (cw && cw.ott) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : '');
            Api.detail(seriesId, cwOtt).then(function (seriesItem) {
                if (navSeq !== self._navSeq)
                    return;
                UI.loading(false);
                if (!seriesItem)
                    return;
                var seasons = seriesItem.seasons || [];
                var targetSeasonIdx = 0;
                if (seasons.length > 0) {
                    var foundIdx = seasons.findIndex(function (s) {
                        return s.season === self.targetSeasonNum || (s.title && s.title.indexOf('Season ' + self.targetSeasonNum) > -1);
                    });
                    if (foundIdx > -1)
                        targetSeasonIdx = foundIdx;
                }
                seriesItem._initialSeasonIdx = targetSeasonIdx;
                self.open(seriesItem, { keepNavSeq: true });
            }).catch(function (e) {
                if (navSeq !== self._navSeq)
                    return;
                UI.loading(false);
                UI.toast('Failed to load series: ' + (e ? e.message : 'Unknown error'), 'error');
            });
        },
        init: function () {
            var _this = this;
            this._inited = true;
            $('detail-lang').innerHTML = icon('cc') + 'Audio &amp; Subtitles';
            $('detail-play').addEventListener('click', function () { return _this.play(); });
            $('detail-lang').addEventListener('click', function () { return Nav.push(SettingsModal); });
            $('detail-season').addEventListener('click', function () {
                if (_this.item && _this.item.seasons && _this.item.seasons.length > 1) {
                    SeasonModal.open();
                }
            });
            $('detail-watchlist').addEventListener('click', function () { return _this.toggleWatchlist(); });
            if ($('detail-remove-cw'))
                $('detail-remove-cw').addEventListener('click', function () { return _this.removeFromContinueWatching(); });
        },
        onKey: function (key) {
            var f = Nav.focused;
            if (!f)
                return false;
            if (f.closest && f.closest('#detail-more')) {
                if (key === 'LEFT' || key === 'RIGHT') {
                    var sib = key === 'RIGHT' ? f.nextElementSibling : f.previousElementSibling;
                    while (sib && !(sib.classList && sib.classList.contains('focusable') && !sib.classList.contains('disabled'))) {
                        sib = key === 'RIGHT' ? sib.nextElementSibling : sib.previousElementSibling;
                    }
                    if (sib)
                        Nav.focus(sib);
                    return true;
                }
                if (key === 'UP') {
                    Nav.focus($('detail-play'));
                    return true;
                }
            }
            return false;
        },
        _pickInitialSeasonIdx: function (seasons, cw, memS, hasCwRoute, targetSNum) {
            if (!Array.isArray(seasons) || !seasons.length)
                return 0;
            function findByNum(n) {
                var target = extractNumber(n, 0);
                if (!target)
                    return -1;
                return seasons.findIndex(function (s) {
                    return extractNumber(s.season, 0) === target || (s.title && new RegExp('(?:Season|Part|S)\\s*0*' + target + '\\b', 'i').test(s.title));
                });
            }
            var desired = 0;
            if (hasCwRoute && targetSNum) {
                desired = targetSNum;
            }
            else if (cw && cw.season && !(memS && memS.source === 'select' && (memS.updatedAt || 0) > (cw.updatedAt || 0))) {
                desired = cw.season;
            }
            else if (memS && memS.season) {
                desired = memS.season;
            }
            else if (cw && cw.season) {
                desired = cw.season;
            }
            if (desired) {
                var matched = findByNum(desired);
                if (matched > -1)
                    return matched;
            }
            return 0;
        },
        _seasonNeedsLoad: function (s) {
            if (!s || !s.id)
                return false;
            var count = Array.isArray(s.episodes) ? s.episodes.length : 0;
            if (!count)
                return true;
            if (s._epLoaded === 'done' && !s._hasMoreHint) {
                return !!(s._expectedCount && count < s._expectedCount && s._epLoaded !== 'verified');
            }
            if (s._hasMoreHint || s._epLoaded === 'partial' || s._epLoaded === 'error' || !s._epLoaded) {
                if (s._expectedCount && count < s._expectedCount)
                    return true;
                if (s._hasMoreHint)
                    return true;
            }
            return false;
        },
        ensureSeasonLoaded: function (it, idx, opts) {
            opts = opts || {};
            if (!it || !Array.isArray(it.seasons) || !it.seasons[idx])
                return Promise.resolve(false);
            var s = it.seasons[idx];
            if (!s.id)
                return Promise.resolve(false);
            if (!this._seasonNeedsLoad(s))
                return Promise.resolve(false);
            if (s._epPromise)
                return s._epPromise;
            var curOtt = canonicalOttId(opts.ott || (it && (it._ott || it.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
            var authSNum = extractNumber(s.season, idx + 1);
            s._epLoaded = 'loading';
            var p = Api.loadAllEpisodes(s.id, curOtt, {
                expectedCount: s._expectedCount || 0,
                seasonNum: authSNum
            }).then(function (allEps) {
                var rawList = Array.isArray(allEps) ? allEps : [];
                var isPartial = !!rawList._partial;
                var tagged = rawList.map(function (ep) {
                    return Object.assign({}, ep, { season: authSNum });
                });
                var prevLen = Array.isArray(s.episodes) ? s.episodes.length : 0;
                if (!isPartial || tagged.length >= prevLen) {
                    s.episodes = tagged;
                }
                var belowExpected = !!(s._expectedCount && s.episodes.length < s._expectedCount);
                if (!isPartial && !belowExpected) {
                    s._epLoaded = 'done';
                    s._hasMoreHint = false;
                    if (s._expectedCount && s.episodes.length > s._expectedCount && s.title) {
                        s._expectedCount = s.episodes.length;
                        s.title = s.title.replace(/\(\d+\s*EP\)/i, '(' + s.episodes.length + ' EP)');
                    }
                }
                else if (!isPartial && belowExpected && s.episodes.length > 0) {
                    // Upstream returned clean end-of-pagination with fewer than badge stated: keep complete unless empty/10-page truncation
                    var suspectTrunc = (s.episodes.length === 10 && s._expectedCount > 10);
                    s._epLoaded = suspectTrunc ? 'partial' : 'verified';
                    s._hasMoreHint = suspectTrunc;
                }
                else {
                    s._epLoaded = 'partial';
                    s._hasMoreHint = true;
                }
                s._epPromise = null;
                return true;
            }).catch(function (err) {
                s._epLoaded = 'error';
                s._epPromise = null;
                if (opts.rethrow)
                    throw err;
                return false;
            });
            s._epPromise = p;
            return p;
        },
        focusEpisodeRail: function () {
            if (Nav.top() !== this)
                return;
            var more = $('detail-more');
            if (!more)
                return;
            var target = more.querySelector('.ep-card.ep-resume-target.focusable') ||
                more.querySelector('.ep-card.focusable');
            if (target) {
                Nav.focus(target);
                try {
                    if (target === more.querySelector('.ep-card.focusable')) {
                        more.scrollLeft = 0;
                    }
                    else {
                        more.scrollLeft = Math.max(0, target.offsetLeft - Math.round((more.clientWidth - target.offsetWidth) / 2));
                    }
                }
                catch (e) { }
            }
            else {
                Nav.focus($('detail-season') && !$('detail-season').classList.contains('hidden') ? $('detail-season') : $('detail-play'));
            }
        },
        isSeries: function () { return this.item && (this.item.type === 'series' || ((this.item.seasons || []).length > 0)); },
        open: function (item, opts) {
            ensureLayerInit(this);
            if (typeof TitleHydrator !== 'undefined')
                TitleHydrator.paused = true;
            var openSeq = ++this._openSeq;
            if (!(opts && opts.keepNavSeq))
                ++this._navSeq;
            clearTimeout(this._relFetchTimer);
            clearTimeout(this._relMediaTimer);
            clearTimeout(this._epMediaTimer);
            var initMemS = (!this.fromCwRoute && item && item.id && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getSeriesSeason === 'function')
                ? NM.storage.getSeriesSeason(item.id, detOtt) : null;
            this.lastWatchedEpId = (!this.hasResume && initMemS && initMemS.epId) ? initMemS.epId : null;
            this.lastWatchedEpNum = (!this.hasResume && initMemS && initMemS.ep) ? initMemS.ep : null;
            this.season = this._pickInitialSeasonIdx(item && item.seasons, initCw, initMemS, this.fromCwRoute, this.targetSeasonNum);
            var self = this;
            if (!this.fromCwRoute) {
                this.targetEpisodeId = null;
                this.targetEpisodeNum = null;
                this.targetSeasonNum = null;
                this.savedEpisodeId = null;
                this.savedEpisodeNum = null;
                this.savedSeasonNum = null;
                this.savedRemainingMin = 0;
                this.savedPct = 0;
                this.cwMeta = null;
                this.hasResume = false;
                this.needsInitialFocus = false;
            }
            this.fromCwRoute = false;
            // Check CW metadata immediately so initial render shows accurate resume button
            var detOtt = canonicalOttId((item && (item._ott || item.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
            var initCw = null;
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getContinueWatchingItem === 'function') {
                initCw = (item && item.id ? NM.storage.getContinueWatchingItem(item.id, detOtt) : null) ||
                    (item && item.seriesId ? NM.storage.getContinueWatchingItem(item.seriesId, detOtt) : null);
            }
            if (initCw) {
                this.cwMeta = initCw;
                this.hasResume = true;
            }
            var isSer = (item && item.type === 'series') || ((item && item.seasons || []).length > 0);
            if (isSer) {
                if (this.hasResume || (item && (item.isContinueWatching || item.season))) {
                    this.hasResume = true;
                    this.savedSeasonNum = this.savedSeasonNum || (initCw && initCw.season) || (item && item.season) || 1;
                    this.savedEpisodeNum = this.savedEpisodeNum || (initCw && initCw.episode) || (item && item.episode) || 1;
                    this.savedEpisodeId = this.savedEpisodeId || (initCw && initCw.id) || (item && item.id) || null;
                    this.savedRemainingMin = this.savedRemainingMin || (initCw && initCw.remainingMin) || (item && item.remainingMin) || 0;
                    this.savedPct = this.savedPct || (initCw && initCw.pct) || (item && item.progressPct) || 0;
                }
            }
            else {
                if (initCw) {
                    this.hasResume = true;
                    this.savedRemainingMin = initCw.remainingMin || (initCw.dur > initCw.pos ? Math.ceil((initCw.dur - initCw.pos) / 60) : 0);
                    this.savedPct = initCw.pct || (initCw.dur > 0 ? Math.round((initCw.pos / initCw.dur) * 100) : 0);
                }
                else if (item && item.isContinueWatching) {
                    this.hasResume = true;
                    this.savedRemainingMin = item.remainingMin || 0;
                    this.savedPct = item.progressPct || 0;
                }
                if (!this.savedRemainingMin && item && item.id && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getProgress === 'function') {
                    var initProg = NM.storage.getProgress(item.id);
                    if (initProg && initProg.remainingMin > 0) {
                        this.hasResume = true;
                        this.savedRemainingMin = initProg.remainingMin;
                        this.savedPct = initProg.pct || 0;
                    }
                }
            }
            var load = function (full) {
                self.item = full;
                self.season = full._initialSeasonIdx || 0;
                // Extract saved CW state if available
                var loadOtt = canonicalOttId((full && (full._ott || full.ott)) || detOtt);
                var cw = null;
                if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getContinueWatchingItem === 'function') {
                    cw = NM.storage.getContinueWatchingItem(full.id, loadOtt) ||
                        (full.seriesId ? NM.storage.getContinueWatchingItem(full.seriesId, loadOtt) : null) ||
                        (item && item.seriesId ? NM.storage.getContinueWatchingItem(item.seriesId, loadOtt) : null) ||
                        (item && item.id ? NM.storage.getContinueWatchingItem(item.id, loadOtt) : null);
                }
                if (cw) {
                    self.cwMeta = cw;
                    self.hasResume = true;
                }
                var memSeason = (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getSeriesSeason === 'function')
                    ? (NM.storage.getSeriesSeason(full.id, loadOtt) || (full.seriesId ? NM.storage.getSeriesSeason(full.seriesId, loadOtt) : null))
                    : null;
                var fullIsSer = full.type === 'series' || ((full.seasons || []).length > 0) || isSer;
                if (fullIsSer) {
                    if (self.hasResume || (item && (item.isContinueWatching || item.season))) {
                        self.hasResume = true;
                        self.savedSeasonNum = self.savedSeasonNum || (cw && cw.season) || (item && item.season) || 1;
                        self.savedEpisodeNum = self.savedEpisodeNum || (cw && cw.episode) || (item && item.episode) || 1;
                        self.savedEpisodeId = self.savedEpisodeId || (cw && cw.id) || (item && item.id) || null;
                        self.savedRemainingMin = self.savedRemainingMin || (cw && cw.remainingMin) || (item && item.remainingMin) || 0;
                        self.savedPct = self.savedPct || (cw && cw.pct) || (item && item.progressPct) || 0;
                    }
                    self.lastWatchedEpId = (!self.hasResume && memSeason && memSeason.epId) ? memSeason.epId : null;
                    self.lastWatchedEpNum = (!self.hasResume && memSeason && memSeason.ep) ? memSeason.ep : null;
                    if (full.seasons && full.seasons.length > 0) {
                        self.season = self._pickInitialSeasonIdx(full.seasons, cw, memSeason, !!self.targetSeasonNum, self.targetSeasonNum || self.savedSeasonNum);
                    }
                }
                else {
                    if (cw) {
                        self.hasResume = true;
                        self.savedRemainingMin = cw.remainingMin || (cw.dur > cw.pos ? Math.ceil((cw.dur - cw.pos) / 60) : 0);
                        self.savedPct = cw.pct || (cw.dur > 0 ? Math.round((cw.pos / cw.dur) * 100) : 0);
                    }
                    else if (item && item.isContinueWatching) {
                        self.hasResume = true;
                        self.savedRemainingMin = item.remainingMin || 0;
                        self.savedPct = item.progressPct || 0;
                    }
                    if (!self.savedRemainingMin && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getProgress === 'function') {
                        var prog = NM.storage.getProgress(full.id);
                        if (prog && prog.remainingMin > 0) {
                            self.hasResume = true;
                            self.savedRemainingMin = prog.remainingMin;
                            self.savedPct = prog.pct || 0;
                        }
                    }
                }
                var hadRailCards = !!document.querySelector('#detail-more .card, #detail-more .ep-card');
                self.render();
                if (!Nav.has(self)) {
                    Nav.push(self, $('detail-play'));
                }
                else {
                    Nav.closeAbove(self);
                    Nav.focus($('detail-play'));
                }
                if (self._animatedOpenSeq !== openSeq) {
                    self._animatedOpenSeq = openSeq;
                    self.playEntrance();
                }
                else if (hadRailCards) {
                    animateClassOnce($('detail-more'), 'rail-refresh', 520);
                }
                // Auto-paginate / load remaining episodes if active season is empty or partial
                if (full.type === 'series' && full.seasons && full.seasons[self.season]) {
                    self.ensureSeasonLoaded(full, self.season, { ott: loadOtt }).then(function (loaded) {
                        if (loaded && openSeq === self._openSeq && self.item === full) {
                            self.renderSeason();
                        }
                    }).catch(function () { });
                }
                else if (full.type === 'series' && !(full.seasons && full.seasons.length)) {
                    Api.loadAllEpisodes(full.id, loadOtt, { seasonNum: 1 }).then(function (allEps) {
                        if (openSeq !== self._openSeq || self.item !== full)
                            return;
                        if (allEps && allEps.length) {
                            full.seasons = [{ season: 1, title: 'Season 1', id: full.id, episodes: allEps, _epLoaded: allEps._partial ? 'partial' : 'done' }];
                            self.render();
                        }
                    }).catch(function () { });
                }
            };
            if (item._lastEp !== undefined) {
                delete item._awaitingDetail;
                load(item);
            }
            else {
                item._awaitingDetail = true;
                this.item = item;
                this.render();
                if (!Nav.has(this))
                    Nav.push(this, $('detail-play'));
                else {
                    Nav.closeAbove(this);
                    Nav.focus($('detail-play'));
                }
                if (this._animatedOpenSeq !== openSeq) {
                    this._animatedOpenSeq = openSeq;
                    this.playEntrance();
                }
                var detOtt = (item && (item._ott || item.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : '');
                Api.detail(item.id, detOtt).then(function (full) {
                    delete item._awaitingDetail;
                    if (openSeq !== self._openSeq || !Nav.has(self))
                        return;
                    delete full._awaitingDetail;
                    full.category = full.category || item.category;
                    full.title = item.title && item._langVariants && item._langVariants.length > 1 ? item.title : (full.title || item.title);
                    full.description = full.description || item.description;
                    full.image = full.image || item.image;
                    full.backdrop = full.backdrop || item.backdrop;
                    full._ott = full._ott || item._ott;
                    full._imgRef = full._imgRef || item._imgRef;
                    if (item.imdbRating && !full.imdbRating)
                        full.imdbRating = item.imdbRating;
                    if (item._isTamil)
                        full._isTamil = true;
                    if (item._langVariants && item._langVariants.length > 1) {
                        full._langVariants = item._langVariants;
                        full._rawTitle = item._rawTitle || full.title;
                        full._activeLangLabel = item._activeLangLabel || '';
                        full._activeLangCode = item._activeLangCode || '';
                        full.languages = item._langVariants.map(function (v) { return v.langLabel; });
                    }
                    load(full);
                }).catch(function (e) {
                    delete item._awaitingDetail;
                    if (openSeq !== self._openSeq || !Nav.has(self))
                        return;
                    if (e && e.message && e.message.indexOf('OTP') > -1)
                        return;
                    load(item);
                });
            }
        },
        play: function () {
            var _this = this;
            if (!this.item)
                return;
            if (this.isSeries()) {
                var activeSeasonObj = (this.item.seasons || [])[this.season];
                var fallbackSNum = activeSeasonObj ? extractNumber(activeSeasonObj.season, this.season + 1) : (this.season + 1);
                var sNum = extractNumber((this.hasResume && this.savedSeasonNum) ? this.savedSeasonNum : fallbackSNum, 1);
                var eNum = extractNumber((this.hasResume && this.savedEpisodeNum) ? this.savedEpisodeNum : 1, 1);
                var sIdx = (this.item.seasons || []).findIndex(function (s) { return extractNumber(s.season || 1) === sNum; });
                if (sIdx < 0)
                    sIdx = this.season >= 0 ? this.season : 0;
                var curSeasonObj = (this.item.seasons || [])[sIdx];
                var curSNum = curSeasonObj ? extractNumber(curSeasonObj.season, sIdx + 1) : sNum;
                var eps = seasonEpisodes(this.item, sIdx);
                if (eps.length > 0) {
                    var ep = (this.savedEpisodeId && eps.find(function (e) { return String(e.id) === String(_this.savedEpisodeId); })) ||
                        eps.find(function (e) { return extractNumber(e.episode || e.ep) === eNum; }) ||
                        eps[0];
                    if (ep) {
                        Player.open(episodePlayable(this.item, Object.assign({}, ep, { season: curSNum })));
                        return;
                    }
                }
                if (curSeasonObj && curSeasonObj.id) {
                    UI.loading(true, 'Loading episode…');
                    var curOtt = (this.item && this.item._ott) || NM.storage.getOtt();
                    var self = this;
                    Api.loadAllEpisodes(curSeasonObj.id, curOtt, { expectedCount: curSeasonObj._expectedCount || 0, seasonNum: curSNum }).then(function (loadedEps) {
                        UI.loading(false);
                        var list = (Array.isArray(loadedEps) ? loadedEps : []).map(function (ep) { return Object.assign({}, ep, { season: curSNum }); });
                        curSeasonObj.episodes = list;
                        curSeasonObj._epLoaded = (loadedEps && loadedEps._partial) ? 'partial' : 'done';
                        var found = (self.savedEpisodeId && list.find(function (e) { return String(e.id) === String(self.savedEpisodeId); })) ||
                            list.find(function (e) { return extractNumber(e.episode || e.ep) === eNum; }) ||
                            list[0];
                        if (found) {
                            Player.open(episodePlayable(self.item, Object.assign({}, found, { season: curSNum })));
                        }
                        else {
                            Player.open(firstEpisode(self.item, sIdx));
                        }
                    }).catch(function () {
                        UI.loading(false);
                        Player.open(firstEpisode(self.item, sIdx));
                    });
                    return;
                }
                Player.open(firstEpisode(this.item, this.season));
            }
            else {
                var targetPlayItem = this.item;
                if (this.item && Array.isArray(this.item._langVariants) && this.item._langVariants.length > 1) {
                    var prefCode = (typeof Settings !== 'undefined' ? Settings.get('audioLang') : '') || this.item._activeLangCode || 'ta';
                    var chosen = this.item._langVariants.find(function (v) { return v.langCode === prefCode; }) ||
                        this.item._langVariants.find(function (v) { return v.langCode === (this.item._activeLangCode || 'ta'); }.bind(this)) ||
                        this.item._langVariants[0];
                    if (chosen) {
                        targetPlayItem = Object.assign({}, this.item, {
                            id: chosen.id,
                            _ott: chosen._ott || this.item._ott,
                            _activeLangLabel: chosen.langLabel,
                            _activeLangCode: chosen.langCode,
                            _rawTitle: chosen.rawTitle
                        });
                    }
                }
                Player.open(targetPlayItem);
            }
        },
        render: function () {
            var it = this.item;
            setBackdropImage($('detail-bg'), it);
            $('detail-title').textContent = it.title;
            fillMeta($('detail-meta'), it);
            $('detail-desc').textContent = it.description || 'No description available.';
            // Dynamic Continue Watching play button label
            var playBtn = $('detail-play');
            var isSer = this.isSeries();
            if (isSer) {
                if (this.hasResume && (this.savedEpisodeNum || this.savedSeasonNum)) {
                    var sNum = this.savedSeasonNum || (this.season + 1);
                    var eNum = this.savedEpisodeNum || 1;
                    var isNext = this.cwMeta && this.cwMeta.isNextEpisode;
                    if (isNext) {
                        playBtn.innerHTML = icon('play') + 'Play Next: S ' + sNum + ' Ep ' + eNum;
                    }
                    else {
                        playBtn.innerHTML = icon('play') + 'Continue Watching S ' + sNum + ' Ep ' + eNum;
                    }
                }
                else {
                    playBtn.innerHTML = icon('play') + 'Play';
                }
            }
            else {
                var rem = this.savedRemainingMin || 0;
                if (this.hasResume) {
                    if (rem > 0) {
                        var minText = rem === 1 ? '1 min left' : (rem + ' mins left');
                        playBtn.innerHTML = icon('play') + 'Continue Watching ( ' + minText + ' )';
                    }
                    else {
                        playBtn.innerHTML = icon('play') + 'Continue Watching';
                    }
                }
                else {
                    playBtn.innerHTML = icon('play') + 'Play';
                }
            }
            this.updateHint();
            this.updateWatchlistBtn();
            this.updateRemoveCwBtn();
            if (isSer)
                this.renderSeason();
            else
                this.renderRelated();
        },
        playEntrance: function () {
            animateClassOnce(this.el, 'detail-entering', 480);
        },
        updateRemoveCwBtn: function () {
            var btn = $('detail-remove-cw');
            if (!btn)
                return;
            var it = this.item;
            var curOtt = canonicalOttId((it && (it._ott || it.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
            var hasCw = !!this.hasResume || !!(it && it.isContinueWatching);
            if (!hasCw && it && it.id && typeof NM !== 'undefined' && NM.storage) {
                if (typeof NM.storage.getContinueWatchingItem === 'function') {
                    hasCw = !!(NM.storage.getContinueWatchingItem(it.id, curOtt) || (it.seriesId && NM.storage.getContinueWatchingItem(it.seriesId, curOtt)));
                }
                if (!hasCw && typeof NM.storage.getProgress === 'function') {
                    var pr = NM.storage.getProgress(it.id);
                    hasCw = !!(pr && pr.pos > 10 && !pr.finished);
                }
            }
            btn.innerHTML = icon('trash') + 'Remove from Continue Watching';
            btn.classList.toggle('hidden', !hasCw);
        },
        removeFromContinueWatching: function () {
            var it = this.item;
            if (!it || !it.id)
                return;
            var remOtt = canonicalOttId((it && (it._ott || it.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.removeContinueWatchingItem === 'function') {
                NM.storage.removeContinueWatchingItem(it.id, remOtt);
                if (it.seriesId)
                    NM.storage.removeContinueWatchingItem(it.seriesId, remOtt);
                if (this.savedEpisodeId)
                    NM.storage.removeContinueWatchingItem(this.savedEpisodeId, remOtt);
            }
            this.hasResume = false;
            this.cwMeta = null;
            this.savedEpisodeId = null;
            this.savedRemainingMin = 0;
            this.savedPct = 0;
            this.render();
            if ($('detail-play') && Nav.top() === this)
                Nav.focus($('detail-play'));
            if (typeof Home !== 'undefined') {
                Home._lastCwFingerprint = null;
                Home.refreshContinueWatching(true);
            }
            UI.toast('Removed from Continue Watching');
        },
        onClose: function () {
            this._openSeq++;
            this._navSeq++;
            this._relSeq = (this._relSeq || 0) + 1;
            clearTimeout(this._relFetchTimer);
            clearTimeout(this._relMediaTimer);
            clearTimeout(this._epMediaTimer);
            if (this.item)
                delete this.item._awaitingDetail;
            UI.loading(false);
            if (typeof TitleHydrator !== 'undefined' && typeof Home !== 'undefined' && Nav.top() === Home) {
                TitleHydrator.paused = false;
                TitleHydrator.process();
            }
        },
        renderRelated: function () {
            $('detail-season').classList.add('hidden');
            $('detail-more-title').textContent = 'More Like This';
            var more = $('detail-more');
            more.textContent = '';
            more._last = null;
            more.scrollLeft = 0;
            clearTimeout(this._relFetchTimer);
            clearTimeout(this._relMediaTimer);
            var it = this.item;
            if (!it)
                return;
            if (it._awaitingDetail) {
                more.appendChild(h('div', { class: 'empty', text: 'Loading details…' }));
                return;
            }
            this._suggestCache = this._suggestCache || {};
            this._relSeq = (this._relSeq || 0) + 1;
            var seq = this._relSeq;
            var curKey = baseTitleKey(it._rawTitle || it.title);
            var ott = (it._ott || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf') || 'nf').toLowerCase();
            var self = this;
            function isUniqueNonSelf(cand) {
                if (!cand || !cand.id || String(cand.id) === String(it.id))
                    return false;
                var k = baseTitleKey(cand._rawTitle || cand.title);
                if (curKey && k && k === curKey)
                    return false;
                return true;
            }
            function prioritizeTamilRecs(list) {
                var tamilFirst = [];
                var others = [];
                (list || []).forEach(function (rec) {
                    if (!rec || !isUniqueNonSelf(rec))
                        return;
                    if (isTamilAvailableData(rec))
                        tamilFirst.push(rec);
                    else
                        others.push(rec);
                });
                return tamilFirst.concat(others);
            }
            function renderList(list) {
                if (seq !== self._relSeq || self.item !== it)
                    return;
                more.textContent = '';
                var cleaned = prioritizeTamilRecs(consolidateLanguageVariants((list || []).filter(isUniqueNonSelf)));
                var seenIds = {};
                var finalRecs = [];
                cleaned.forEach(function (rec) {
                    if (!rec || !rec.id || seenIds[rec.id])
                        return;
                    seenIds[rec.id] = true;
                    finalRecs.push(rec);
                });
                if (!finalRecs.length) {
                    more.appendChild(h('div', { class: 'empty', text: 'No recommendations found for this title.' }));
                    return;
                }
                var relBucket = { _mediaActivated: false, _pendingMedia: [] };
                var relFrag = document.createDocumentFragment();
                finalRecs.slice(0, 15).forEach(function (x, idx) {
                    relFrag.appendChild(makeCard(x, idx >= 6 ? { defer: true, rowEl: relBucket } : undefined));
                });
                relFrag.appendChild(h('div', { class: 'row-end' }));
                more.appendChild(relFrag);
                if (relBucket._pendingMedia.length && typeof RowMediaLoader !== 'undefined') {
                    self._relMediaTimer = setTimeout(function () {
                        if (seq !== self._relSeq || self.item !== it)
                            return;
                        RowMediaLoader.activateRow(relBucket);
                    }, 360);
                }
            }
            var fallbackHomeRecs = (typeof Home !== 'undefined' && Array.isArray(Home.items) ? Home.items : [])
                .filter(function (x) { return x && !x.isContinueWatching && isUniqueNonSelf(x); });
            if (Array.isArray(it._suggest) && it._suggest.length && typeof NM !== 'undefined' && typeof NM.post === 'function') {
                var cachedImmediate = [];
                var toFetch = [];
                it._suggest.slice(0, 12).forEach(function (s) {
                    if (!s || !s.id)
                        return;
                    var cKey = ott + ':' + s.id;
                    if (self._suggestCache[cKey]) {
                        cachedImmediate.push(self._suggestCache[cKey]);
                    }
                    else {
                        toFetch.push(s);
                    }
                });
                if (!toFetch.length && cachedImmediate.length) {
                    renderList(cachedImmediate);
                    return;
                }
                more.appendChild(h('div', { class: 'empty', text: 'Loading recommendations…' }));
                self._relFetchTimer = setTimeout(function () {
                    if (seq !== self._relSeq || self.item !== it)
                        return;
                    var checks = it._suggest.slice(0, 12).map(function (s) {
                        if (!s || !s.id)
                            return Promise.resolve(null);
                        var cKey = ott + ':' + s.id;
                        if (self._suggestCache[cKey] !== undefined) {
                            return Promise.resolve(self._suggestCache[cKey]);
                        }
                        return NM.post(s.id, '', ott, false).then(function (d) {
                            if (!d || (!d.title && !d.title_name)) {
                                self._suggestCache[cKey] = null;
                                return null;
                            }
                            var parsed = Api.parsePostResponse(d);
                            parsed.image = s.image || parsed._cardImage || parsed.image;
                            parsed.backdrop = parsed.backdrop || s.backdrop || parsed.image;
                            parsed.category = 'More Like This';
                            parsed._ott = parsed._ott || ott;
                            self._suggestCache[cKey] = parsed;
                            return parsed;
                        }).catch(function () {
                            return Object.assign({}, s, { _ott: ott });
                        });
                    });
                    Promise.all(checks).then(function (resolved) {
                        var validRecs = resolved.filter(Boolean);
                        if (!validRecs.length)
                            validRecs = fallbackHomeRecs;
                        renderList(validRecs);
                    });
                }, 180);
                return;
            }
            renderList(fallbackHomeRecs);
        },
        selectSeason: function (idx, opts) {
            this.season = idx;
            var it = this.item;
            if (!it || !it.seasons || !it.seasons[idx])
                return;
            var s = it.seasons[idx];
            var authSNum = extractNumber(s.season, idx + 1);
            var sb = $('detail-season');
            sb.textContent = (s.title || ('Season ' + authSNum)) + '  ▾';
            var ott = canonicalOttId((it && (it._ott || it.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
            if (it.id && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.setSeriesSeason === 'function') {
                NM.storage.setSeriesSeason(it.id, authSNum, null, null, ott, 'select');
            }
            if (!this._seasonNeedsLoad(s) && s.episodes && s.episodes.length) {
                this.renderSeason();
                animateClassOnce($('detail-more'), 'rail-refresh', 360);
                if (opts && opts.focusEpisodes)
                    this.focusEpisodeRail();
                return;
            }
            UI.loading(true, 'Loading ' + (s.title || 'Season') + ' episodes…');
            var self = this;
            this.ensureSeasonLoaded(it, idx, { ott: ott, rethrow: true }).then(function () {
                UI.loading(false);
                if (self.item === it && self.season === idx) {
                    self.renderSeason();
                    animateClassOnce($('detail-more'), 'rail-refresh', 360);
                    if (opts && opts.focusEpisodes)
                        self.focusEpisodeRail();
                }
            }).catch(function (e) {
                UI.loading(false);
                if (self.item === it && self.season === idx) {
                    self.renderSeason();
                    if (opts && opts.focusEpisodes)
                        self.focusEpisodeRail();
                }
                UI.toast('Failed to load episodes: ' + (e && e.message ? e.message : 'Network error'), 'error');
            });
        },
        renderSeason: function () {
            var _this = this;
            var it = this.item, seasons = it.seasons || [];
            var sb = $('detail-season');
            if (seasons.length > 1) {
                sb.classList.remove('hidden');
                var sTitle = (seasons[this.season] && seasons[this.season].title) || ('Season ' + (this.season + 1));
                sb.textContent = sTitle + '  ▾';
            }
            else {
                sb.classList.add('hidden');
            }
            $('detail-more-title').textContent = seasons.length > 1 ? '' : 'Episodes';
            var more = $('detail-more');
            more.textContent = '';
            more._last = null;
            more.scrollLeft = 0;
            clearTimeout(this._epMediaTimer);
            var eps = seasonEpisodes(it, this.season);
            var targetCardEl = null;
            var self = this;
            var sIdxCur = this.season;
            if (it._awaitingDetail && !eps.length) {
                more.appendChild(h('div', { class: 'empty', text: 'Loading episodes…' }));
                return;
            }
            var curS = seasons[this.season];
            var curSeasonNum = (curS && curS.season) || (this.season + 1);
            var isCurrentSavedSeason = self.savedSeasonNum != null && (Number(curSeasonNum) === Number(self.savedSeasonNum));
            // Re-verify CW metadata so switching seasons and returning never loses the highlight
            if (it && it.id && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getContinueWatchingItem === 'function') {
                var rsOtt = canonicalOttId((it && (it._ott || it.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
                var freshCw = NM.storage.getContinueWatchingItem(it.id, rsOtt) || (it.seriesId ? NM.storage.getContinueWatchingItem(it.seriesId, rsOtt) : null);
                if (freshCw) {
                    self.hasResume = true;
                    self.cwMeta = freshCw;
                    self.savedSeasonNum = freshCw.season || self.savedSeasonNum || 1;
                    self.savedEpisodeNum = freshCw.episode || self.savedEpisodeNum || 1;
                    self.savedEpisodeId = freshCw.id || self.savedEpisodeId;
                    self.savedRemainingMin = freshCw.remainingMin || 0;
                    self.savedPct = freshCw.pct || 0;
                }
            }
            var epBucket = { _mediaActivated: false, _pendingMedia: [] };
            var epFrag = document.createDocumentFragment();
            eps.forEach(function (ep, epIdx) {
                var epNum = extractNumber(ep.episode != null ? ep.episode : ep.ep, 0);
                var epSNum = extractNumber(ep.season != null ? ep.season : curSeasonNum, 0);
                var targetSNum = extractNumber(self.savedSeasonNum, 0);
                var matchesSeason = (targetSNum > 0) ? (targetSNum === epSNum) : isCurrentSavedSeason;
                var targetEpNum = extractNumber(self.savedEpisodeNum, -1);
                var isResumeEp = !!(self.hasResume && matchesSeason && ((self.savedEpisodeId && String(ep.id) === String(self.savedEpisodeId)) ||
                    (targetEpNum > 0 && epNum === targetEpNum)));
                var remMin = isResumeEp ? self.savedRemainingMin : 0;
                var progPct = isResumeEp ? self.savedPct : 0;
                var isFinished = false;
                if (ep.id && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getProgress === 'function') {
                    var epProg = NM.storage.getProgress(ep.id);
                    if (epProg) {
                        var progFin = !!epProg.finished || (epProg.dur > 0 && ((typeof NM.storage.isProgressFinished === 'function' && NM.storage.isProgressFinished(epProg.pos, epProg.dur)) || epProg.pct >= 95 || (epProg.dur >= 300 && epProg.pos >= 30 && epProg.remainingMin <= 4)));
                        if (progFin) {
                            isFinished = true;
                            remMin = 0;
                            progPct = 100;
                        }
                        else if (!remMin && epProg.remainingMin > 0) {
                            remMin = epProg.remainingMin;
                            progPct = epProg.pct || 0;
                        }
                    }
                }
                var deferEp = epIdx >= 6 && !isResumeEp;
                var card = _this.episodeCard(it, ep, isResumeEp, remMin, progPct, isFinished, deferEp ? { defer: true, rowEl: epBucket } : undefined);
                if (isResumeEp) {
                    targetCardEl = card;
                }
                epFrag.appendChild(card);
            });
            epFrag.appendChild(h('div', { class: 'row-end' }));
            more.appendChild(epFrag);
            if (epBucket._pendingMedia.length && typeof RowMediaLoader !== 'undefined') {
                self._epMediaTimer = setTimeout(function () {
                    if (self.item !== it || self.season !== sIdxCur)
                        return;
                    RowMediaLoader.activateRow(epBucket);
                }, 360);
            }
            if (targetCardEl) {
                if (self.needsInitialFocus) {
                    setTimeout(function () {
                        Nav.focus(targetCardEl);
                        try {
                            more.scrollLeft = Math.max(0, targetCardEl.offsetLeft - Math.round((more.clientWidth - targetCardEl.offsetWidth) / 2));
                        }
                        catch (e) { }
                        self.needsInitialFocus = false;
                        self.targetEpisodeId = null;
                        self.targetEpisodeNum = null;
                    }, 150);
                }
                else if (isCurrentSavedSeason) {
                    setTimeout(function () {
                        try {
                            more.scrollLeft = Math.max(0, targetCardEl.offsetLeft - Math.round((more.clientWidth - targetCardEl.offsetWidth) / 2));
                        }
                        catch (e) { }
                    }, 100);
                }
            }
            if (!eps.length) {
                curS = seasons[this.season];
                if (curS && curS.id && (curS._epPromise || curS._epLoaded !== 'done')) {
                    more.appendChild(h('div', { class: 'empty', text: 'Loading episodes…' }));
                    var curOtt = (it && it._ott) || NM.storage.getOtt();
                    var sIdxSnap = this.season;
                    this.ensureSeasonLoaded(it, sIdxSnap, { ott: curOtt }).then(function () {
                        if (self.item !== it || self.season !== sIdxSnap)
                            return;
                        if (curS.episodes && curS.episodes.length) {
                            self.renderSeason();
                        }
                        else {
                            more.textContent = '';
                            more.appendChild(h('div', { class: 'empty', text: curS._epLoaded === 'error' ? 'Could not load episodes.' : 'No episodes available for this season.' }));
                        }
                    }).catch(function () {
                        if (self.item === it && self.season === sIdxSnap) {
                            more.textContent = '';
                            more.appendChild(h('div', { class: 'empty', text: 'Could not load episodes.' }));
                        }
                    });
                }
                else {
                    more.appendChild(h('div', { class: 'empty', text: 'No episodes available for this season.' }));
                }
            }
        },
        episodeCard: function (series, ep, isResumeEp, remMin, progPct, isFinished, mediaOpts) {
            var thumbKids = [
                h('div', { class: 'ep-num', text: 'E' + (ep.episode || ep.ep || 1) }),
                h('div', { class: 'ep-play', html: icon('play') })
            ];
            if (isFinished) {
                thumbKids.push(h('div', { class: 'ep-time-left ep-finished' }, [
                    h('span', { text: 'Finished' })
                ]));
            }
            else if (remMin && remMin > 0) {
                var minStr = remMin === 1 ? '1 min left' : (remMin + ' mins left');
                thumbKids.push(h('div', { class: 'ep-time-left' }, [
                    h('span', { text: minStr })
                ]));
            }
            if (isFinished || (progPct && progPct > 0)) {
                var barW = isFinished ? 100 : Math.min(100, progPct);
                thumbKids.push(h('div', { class: 'ep-progress' }, [
                    h('div', { class: 'ep-progress-bar' + (isFinished ? ' finished' : ''), style: 'width:' + barW + '%;' })
                ]));
            }
            var thumb = h('div', { class: 'ep-thumb' }, thumbKids);
            attachCardMedia(thumb, { id: ep.id, image: ep.image, seriesId: series.id, title: series.title + (ep.episode || ''), _imgRef: series._imgRef, _ott: series._ott, type: 'series', season: ep.season }, false, mediaOpts);
            var card = h('div', { class: 'ep-card focusable' + (isResumeEp ? ' ep-resume-target' : '') }, [
                thumb,
                h('div', { class: 'ep-title', text: (ep.episode || 1) + '. ' + (ep.title || 'Episode ' + (ep.episode || 1)) }),
                h('div', { class: 'ep-sub', text: [ep.duration, ep.description].filter(Boolean).join('  ·  ') })
            ]);
            card.addEventListener('click', function () { return Player.open(episodePlayable(series, ep)); });
            return card;
        },
        updateHint: function () {
            $('detail-hint').textContent = 'Audio: ' + Lang.chainText(Settings.get('audioLang')) +
                '     ·     Subtitles: ' + Lang.chainText(Settings.get('subLang'));
        },
        toggleWatchlist: function () {
            var it = this.item;
            if (!it || !it.id || this._wlBusy)
                return;
            this._wlBusy = true;
            var btn = $('detail-watchlist');
            if (btn)
                btn.classList.add('disabled');
            var key = 'wl_' + it.id;
            var isInWl = !!NM.storage.get(key);
            var self = this;
            function done() {
                self._wlBusy = false;
                if (btn)
                    btn.classList.remove('disabled');
            }
            var wlOtt = (it._ott || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
            if (isInWl) {
                NM.watchlist({ videoid: it.id, deleteid: it.id, type: it.type === 'series' ? 't' : 'm', ott: wlOtt })
                    .then(function (resp) {
                    if (resp && resp.key && resp.status !== 'skipped' && (resp.value || isInWl))
                        NM.storage.set(resp.key, resp.value || '');
                    NM.storage.set(key, '');
                    self.updateWatchlistBtn();
                    UI.toast('Removed from Watchlist');
                    done();
                })
                    .catch(function (e) { done(); UI.toast('Could not update watchlist: ' + e.message, 'error'); });
            }
            else {
                NM.watchlist({ videoid: it.id, type: it.type === 'series' ? 't' : 'm', sid: it._sid || it.id, ott: wlOtt })
                    .then(function (resp) {
                    if (resp && resp.key && resp.value)
                        NM.storage.set(resp.key, resp.value);
                    NM.storage.set(key, '1');
                    self.updateWatchlistBtn();
                    UI.toast('Added to Watchlist');
                    done();
                })
                    .catch(function (e) { done(); UI.toast('Could not update watchlist: ' + e.message, 'error'); });
            }
        },
        updateWatchlistBtn: function () {
            var it = this.item;
            var btn = $('detail-watchlist');
            if (!btn || !it)
                return;
            var isInWl = !!NM.storage.get('wl_' + it.id);
            btn.innerHTML = icon(isInWl ? 'check' : 'plus') + (isInWl ? 'In Watchlist' : 'Add to Watchlist');
            btn.classList.toggle('active', isInWl);
        },
        onResume: function () {
            this.refreshContinueWatching();
        },
        refreshContinueWatching: function () {
            if (!this.item)
                return;
            var it = this.item;
            var prevFocusedBtnId = (Nav.focused && this.el.contains(Nav.focused) && Nav.focused.id) ? Nav.focused.id : '';
            var cw = null;
            if (typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getContinueWatchingItem === 'function') {
                var rcOtt = canonicalOttId((it && (it._ott || it.ott)) || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf'));
                cw = NM.storage.getContinueWatchingItem(it.id, rcOtt) ||
                    (it.seriesId ? NM.storage.getContinueWatchingItem(it.seriesId, rcOtt) : null);
            }
            if (cw) {
                this.cwMeta = cw;
                this.hasResume = true;
                if (this.isSeries()) {
                    this.savedSeasonNum = cw.season || 1;
                    this.savedEpisodeNum = cw.episode || 1;
                    this.savedEpisodeId = cw.id || null;
                    this.savedRemainingMin = cw.remainingMin || (cw.dur > cw.pos ? Math.ceil((cw.dur - cw.pos) / 60) : 0);
                    this.savedPct = cw.pct || (cw.dur > 0 ? Math.round((cw.pos / cw.dur) * 100) : 0);
                    if (it.seasons && it.seasons.length > 0) {
                        var targetSNum = Number(this.savedSeasonNum);
                        var sIdx = it.seasons.findIndex(function (s) {
                            return Number(s.season || 1) === targetSNum || (s.title && s.title.indexOf('Season ' + targetSNum) > -1);
                        });
                        if (sIdx > -1) {
                            this.season = sIdx;
                        }
                    }
                }
                else {
                    this.savedRemainingMin = cw.remainingMin || (cw.dur > cw.pos ? Math.ceil((cw.dur - cw.pos) / 60) : 0);
                    this.savedPct = cw.pct || (cw.dur > 0 ? Math.round((cw.pos / cw.dur) * 100) : 0);
                }
            }
            else {
                this.hasResume = false;
                this.cwMeta = null;
                this.savedEpisodeId = null;
                this.savedRemainingMin = 0;
                this.savedPct = 0;
                if (!this.isSeries() && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.getProgress === 'function') {
                    var prog = NM.storage.getProgress(it.id);
                    if (prog && prog.remainingMin > 0) {
                        this.hasResume = true;
                        this.savedRemainingMin = prog.remainingMin;
                        this.savedPct = prog.pct || 0;
                    }
                }
            }
            this.render();
            if (this.isSeries()) {
                var more = $('detail-more');
                var targetCard = more ? more.querySelector('.ep-card.ep-resume-target') : null;
                if (targetCard && more) {
                    if (Nav.top() === this && !prevFocusedBtnId) {
                        this.savedFocus = targetCard;
                        Nav.focus(targetCard);
                    }
                    setTimeout(function () {
                        try {
                            more.scrollLeft = Math.max(0, targetCard.offsetLeft - Math.round((more.clientWidth - targetCard.offsetWidth) / 2));
                        }
                        catch (e) { }
                    }, 100);
                }
            }
            else if (prevFocusedBtnId && $(prevFocusedBtnId) && Nav.top() === this) {
                this.savedFocus = $(prevFocusedBtnId);
                Nav.focus($(prevFocusedBtnId));
            }
        },
    };
    function resolveAndOpenSeries(item) {
        if (!item)
            return;
        if (item.seriesId) {
            Detail.openSeriesWithEpisode(item.seriesId, item.season || 1, item.episode || 1, item.id);
            return;
        }
        var navSeq = ++Detail._navSeq;
        UI.loading(true, 'Finding series…');
        var fallback = function () {
            if (navSeq !== Detail._navSeq)
                return;
            UI.loading(false);
            Detail.open(item, { keepNavSeq: true });
        };
        if (typeof NM === 'undefined' || typeof NM.player !== 'function') {
            fallback();
            return;
        }
        var ott = (item && item._ott) || (typeof NM.storage !== 'undefined' ? NM.storage.getOtt() : 'nf');
        // First check if item.id itself is a series in post.php!
        NM.post(item.id, '', ott).then(function (d) {
            if (navSeq !== Detail._navSeq)
                return;
            if (d && ((d.season && d.season.length > 0) || (d.episodes && d.episodes.length > 0))) {
                UI.loading(false);
                item.seriesId = item.id;
                Detail.openSeriesWithEpisode(item.id, item.season || 1, item.episode || 1, item.lastEpId || item.id);
                return;
            }
            // Otherwise query player to get series title and search
            return NM.player(item.id, ott).then(function (pl) {
                if (navSeq !== Detail._navSeq)
                    return;
                if (pl && pl.title) {
                    return NM.search(pl.title, ott).then(function (s) {
                        if (navSeq !== Detail._navSeq)
                            return;
                        UI.loading(false);
                        var match = (s.searchResult && s.searchResult.find(function (x) {
                            return x.t && x.t.toLowerCase() === pl.title.toLowerCase();
                        })) || (s.searchResult && s.searchResult[0]);
                        if (match && match.id) {
                            var sNum = 1, epNum = 1;
                            if (pl.ep) {
                                var sm = pl.ep.match(/S(\d+)/i);
                                var em = pl.ep.match(/E(\d+)/i);
                                if (sm)
                                    sNum = parseInt(sm[1], 10);
                                if (em)
                                    epNum = parseInt(em[1], 10);
                            }
                            item.seriesId = match.id;
                            item.season = sNum;
                            item.episode = epNum;
                            Detail.openSeriesWithEpisode(match.id, sNum, epNum, item.id);
                        }
                        else {
                            Detail.open(item, { keepNavSeq: true });
                        }
                    });
                }
                else {
                    fallback();
                }
            });
        }).catch(fallback);
    }
    var SettingsModal = {
        el: $('settings'),
        onOpen: function () { this.render(); },
        onKey: function (key) { return moveLinearVertical(key, $('set-list'), '.cycler.focusable'); },
        render: function () {
            var _this = this;
            var list = $('set-list');
            list.textContent = '';
            $('set-profile').textContent = Store.profile ? Store.profile.name : 'Guest';
            var langOpts = LANGS.map(function (l) { return ({ v: l[0], l: l[1] }); });
            var hint = h('div', { class: 'set-hint' });
            var updateHint = function () {
                hint.textContent = 'Fallback — Audio: ' + Lang.chainText(Settings.get('audioLang')) +
                    '.  Subtitles: ' + Lang.chainText(Settings.get('subLang')) + '.';
            };
            var inPlayer = Nav.has(Player);
            var tvSum = TvDevice.summaryText();
            var setFrag = document.createDocumentFragment();
            [
                h('div', { class: 'set-section', text: 'Language (applies to every title)' }),
                Cycler('Preferred audio language', langOpts, function () { return Settings.get('audioLang'); }, function (v) { Settings.set('audioLang', v); updateHint(); }),
                Cycler('Preferred subtitle language', [{ v: 'off', l: 'Off' }].concat(langOpts), function () { return Settings.get('subLang'); }, function (v) { Settings.set('subLang', v); updateHint(); }),
                hint,
                h('div', { class: 'set-section', text: 'Playback' }),
                Cycler('Video quality', [{ v: 'auto', l: 'Auto (adaptive)' }, { v: 'high', l: 'Highest available' }, { v: 'saver', l: 'Data saver (≤ 480p)' }], function () { return Settings.get('quality'); }, function (v) { return Settings.set('quality', v); }),
                Cycler('Picture aspect', ASPECT_MODES.map(function (a) { return ({ v: a.v, l: a.l }); }), function () { return Settings.get('aspect') || 'contain'; }, function (v) { return Settings.set('aspect', v); }),
                Cycler('Default playback speed', SPEEDS.map(function (s) { return ({ v: s, l: s + 'x' }); }), function () { return Settings.get('speed'); }, function (v) { return Settings.set('speed', v); }),
                Cycler('Skip interval', [10, 15, 30].map(function (s) { return ({ v: s, l: s + ' seconds' }); }), function () { return Settings.get('seekStep'); }, function (v) { return Settings.set('seekStep', v); }),
                h('div', { class: 'set-section', text: 'Subtitles' }),
                ActionRow('Subtitle appearance', 'Size, color, background', function () { return Nav.push(SubDrawer); }),
                h('div', { class: 'set-section', text: 'TV & Capabilities' }),
                h('div', { class: 'set-info' }, [h('span', { text: 'Device Model' }), h('span', { text: tvSum.model })]),
                h('div', { class: 'set-info' }, [h('span', { text: 'System & Engine' }), h('span', { text: tvSum.engine })]),
                h('div', { class: 'set-info' }, [h('span', { text: 'Network Profile' }), h('span', { text: tvSum.connection })]),
                h('div', { class: 'set-info' }, [h('span', { text: 'Supported Codecs' }), h('span', { text: tvSum.codecs })]),
                h('div', { class: 'set-section', text: 'Account' }),
                inPlayer ? null : ActionRow('Switch profile', Store.profile ? Store.profile.name : 'Guest', function () { return Profiles.open(false); }),
                h('div', { class: 'set-info' }, [h('span', { text: 'Server' }), h('span', { text: NM.storage.apiUrl() ? NM.storage.apiUrl().replace(/^https?:\/\//, '') : 'Connecting…' })]),
                h('div', { class: 'set-info' }, [h('span', { text: 'Provider' }), h('span', { text: ({ nf: 'Netflix', pv: 'Prime Video', hs: 'Disney+ Hotstar' }[(NM.storage.getOtt() || 'nf').toLowerCase()]) || 'Netflix' })]),
                h('div', { class: 'set-section', text: 'Diagnostics' }),
                (function () {
                    var dbgRow = ActionRow('Open Debug Diagnostics', 'Logs, API, Token & Proxy', function () { return DebugDrawer.open(); });
                    dbgRow.id = 'set-debug';
                    return dbgRow;
                })(),
                ActionRow('Done', '', function () { return Nav.close(_this); })
            ].forEach(function (el) { if (el)
                setFrag.appendChild(el); });
            list.appendChild(setFrag);
            updateHint();
            $('set-scroll').scrollTop = 0;
            staggerMenuList(list, '.cycler, .set-section, .set-info', 8, 34, 40);
        }
    };
    var SubDrawer = {
        el: $('sub-drawer'),
        onOpen: function () { this.render(); },
        onKey: function (key) { return moveLinearVertical(key, $('sd-list'), '.cycler.focusable'); },
        render: function () {
            var _this = this;
            var pv = $('sd-preview');
            pv.textContent = '';
            var cue = h('div', { class: 'sub-cue' });
            SubText.renderInto(cue, 'Subtitles will look like this.\nவசனங்கள் இப்படித் தோன்றும்.');
            pv.appendChild(cue);
            var list = $('sd-list');
            list.textContent = '';
            var sdFrag = document.createDocumentFragment();
            [
                Cycler('Font size', [{ v: 'small', l: 'Small' }, { v: 'medium', l: 'Medium' }, { v: 'large', l: 'Large' }], function () { return Settings.get('sub.size'); }, function (v) { return Settings.set('sub.size', v); }),
                Cycler('Text color', Object.keys(SUB_COLORS).map(function (k) { return ({ v: k, l: k.charAt(0).toUpperCase() + k.slice(1) }); }), function () { return Settings.get('sub.color'); }, function (v) { return Settings.set('sub.color', v); }),
                Cycler('Background', [{ v: true, l: 'On' }, { v: false, l: 'Off (outline)' }], function () { return Settings.get('sub.bg'); }, function (v) { return Settings.set('sub.bg', v); }),
                Cycler('Background opacity', [0.25, 0.5, 0.75, 1].map(function (o) { return ({ v: o, l: Math.round(o * 100) + '%' }); }), function () { return Settings.get('sub.bgOpacity'); }, function (v) { return Settings.set('sub.bgOpacity', v); }),
                ActionRow('Reset to default', '', function () { Settings.resetSub(); _this.render(); Nav.focus(Nav.first(_this.el)); })
            ].forEach(function (el) { return sdFrag.appendChild(el); });
            list.appendChild(sdFrag);
            staggerMenuList(list, '.cycler', 5, 36, 40);
        }
    };
    var Profiles = {
        el: $('profiles'), full: true, managing: false, startup: false, _enterT: null, _enterRaf: null, _selecting: false, _selectT: null, _selectRaf: null,
        init: function () {
            var _this = this;
            this._inited = true;
            $('prof-manage').addEventListener('click', function () {
                if (_this._selecting)
                    return;
                clearTimeout(_this._enterT);
                cancelAnimRaf(_this, '_enterRaf');
                if (_this.el && _this.el.classList)
                    _this.el.classList.remove('prof-entering', 'prof-exiting');
                _this.managing = !_this.managing;
                _this.render();
            });
        },
        open: function (startup, opts) {
            ensureLayerInit(this);
            this.startup = !!startup;
            this.managing = false;
            this._selecting = false;
            clearTimeout(this._selectT);
            var animate = !opts || opts.animate !== false;
            var prepOnly = !!(opts && opts.prepOnly);
            if (this.el && this.el.classList) {
                clearTimeout(this._enterT);
                this.el.classList.remove('prof-exiting');
                if (prepOnly) {
                    this.el.classList.remove('prof-entering');
                    this.el.classList.add('prof-prep');
                }
                else if (animate) {
                    this.el.classList.remove('prof-prep');
                    this.el.classList.add('prof-entering');
                }
                else {
                    this.el.classList.remove('prof-prep', 'prof-entering');
                }
            }
            Nav.push(this);
            this.render();
            if (animate && !prepOnly)
                this.playEntrance();
        },
        onClose: function () {
            this._selecting = false;
            clearTimeout(this._enterT);
            clearTimeout(this._selectT);
            cancelAnimRaf(this, '_enterRaf');
            cancelAnimRaf(this, '_selectRaf');
            if (this.el && this.el.classList)
                this.el.classList.remove('prof-entering', 'prof-prep', 'prof-exiting');
            var box = $('prof-tiles');
            if (box && box.children) {
                for (var i = 0; i < box.children.length; i++) {
                    var tile = box.children[i];
                    if (tile && tile.classList)
                        tile.classList.remove('prof-selected');
                    if (tile && tile.style) {
                        tile.style.webkitAnimationDelay = '';
                        tile.style.animationDelay = '';
                    }
                }
            }
        },
        playEntrance: function () {
            if (!this.el || !this.el.classList)
                return;
            clearTimeout(this._enterT);
            clearTimeout(this._selectT);
            cancelAnimRaf(this, '_enterRaf');
            cancelAnimRaf(this, '_selectRaf');
            this._selecting = false;
            var hadEnter = this.el.classList.contains('prof-entering');
            this.el.classList.remove('prof-entering', 'prof-prep', 'prof-exiting');
            var box = $('prof-tiles');
            if (box && box.children) {
                for (var i = 0; i < box.children.length; i++) {
                    var tile = box.children[i];
                    if (tile && tile.classList)
                        tile.classList.remove('prof-selected');
                    var delayMs = 180 + Math.min(i, 5) * 40;
                    if (tile && tile.style) {
                        tile.style.webkitAnimationDelay = delayMs + 'ms';
                        tile.style.animationDelay = delayMs + 'ms';
                    }
                }
            }
            var self = this;
            var startProfEnter = function () {
                if (!self.el || !self.el.classList)
                    return;
                self.el.classList.add('prof-entering');
                self._enterT = setTimeout(function () {
                    if (self.el && self.el.classList)
                        self.el.classList.remove('prof-entering');
                    if (box && box.children) {
                        for (var j = 0; j < box.children.length; j++) {
                            var t = box.children[j];
                            if (t && t.style) {
                                t.style.webkitAnimationDelay = '';
                                t.style.animationDelay = '';
                            }
                        }
                    }
                }, 960);
            };
            if (hadEnter) {
                scheduleAnimRaf(this, '_enterRaf', startProfEnter);
                return;
            }
            startProfEnter();
        },
        onBack: function () {
            if (this._selecting)
                return true;
            if (this.managing) {
                this.managing = false;
                this.render();
                return true;
            }
            if (!this.startup && (Store.profile || Nav.has(Home)))
                return false;
            Confirm.open('Exit ' + CONFIG.APP_NAME + '?', 'Exit', function () { return App.exit(); });
            return true;
        },
        render: function (focusId) {
            var _this = this;
            var box = $('prof-tiles');
            box.textContent = '';
            box._last = null;
            var ps = Store.data.profiles;
            if (!ps.length)
                this.managing = false;
            this.el.classList.toggle('managing', this.managing);
            $('prof-h').textContent = this.managing ? 'Manage Profiles' : "Who's watching?";
            var want = focusId || (Store.profile && Store.profile.id) || Store.data.lastProfileId;
            var focusEl = null;
            ps.forEach(function (p) {
                p.name = capitalizeFirstLetter(p.name);
                var badge = h('div', { class: 'prof-edit-badge', html: icon('edit') });
                var av = h('div', { class: 'prof-av' });
                fillAvatarEl(av, p, badge);
                var tile = h('div', { class: 'prof-tile focusable' }, [av, h('div', { class: 'prof-name', text: p.name })]);
                tile.addEventListener('click', function () { return (_this.managing ? ProfileEdit.open(p) : _this.select(p, tile)); });
                box.appendChild(tile);
                if (p.id === want)
                    focusEl = tile;
            });
            if (!this.managing && ps.length < CONFIG.MAX_PROFILES) {
                var add = h('div', { class: 'prof-tile prof-add focusable' }, [h('div', { class: 'prof-av', html: icon('plus') }), h('div', { class: 'prof-name', text: 'Add Profile' })]);
                add.addEventListener('click', function () { return ProfileEdit.open(null); });
                box.appendChild(add);
            }
            $('prof-manage').style.display = ps.length ? '' : 'none';
            $('prof-manage').textContent = this.managing ? 'Done' : 'Manage Profiles';
            if (Nav.top() === this)
                Nav.focus(focusEl || box.firstChild);
        },
        select: function (p, tileEl) {
            if (this._selecting)
                return;
            var isStartup = this.startup;
            Store.setActive(p);
            this.startup = false;
            var self = this;
            var chosen = tileEl || (Nav.focused && Nav.focused.classList && Nav.focused.classList.contains('prof-tile') ? Nav.focused : null);
            if (this.el && this.el.classList && typeof Nav !== 'undefined' && Nav.has(this)) {
                this._selecting = true;
                clearTimeout(this._enterT);
                clearTimeout(this._selectT);
                cancelAnimRaf(this, '_enterRaf');
                cancelAnimRaf(this, '_selectRaf');
                var hadExit = this.el.classList.contains('prof-exiting');
                this.el.classList.remove('prof-entering', 'prof-prep');
                var box = $('prof-tiles');
                if (box && box.children) {
                    Array.prototype.forEach.call(box.children, function (c) {
                        if (c && c.classList)
                            c.classList.remove('prof-selected');
                    });
                }
                if (chosen && chosen.classList)
                    chosen.classList.add('prof-selected');
                var startProfExit = function () {
                    if (!self.el || !self.el.classList)
                        return;
                    self.el.classList.add('prof-exiting');
                    self._selectT = setTimeout(function () {
                        self._selecting = false;
                        if (isStartup && typeof OttModal !== 'undefined' && typeof OttModal.openStartup === 'function') {
                            Home._suppressEmptyState = true;
                            Nav.closeAbove(Home);
                            Home.refreshHeader();
                            SubStyle.apply();
                            OttModal.openStartup();
                        }
                        else {
                            Nav.closeAbove(Home);
                            App.onProfileChanged();
                        }
                    }, 360);
                };
                if (hadExit) {
                    scheduleAnimRaf(this, '_selectRaf', startProfExit);
                    return;
                }
                startProfExit();
            }
            else {
                if (isStartup && typeof OttModal !== 'undefined' && typeof OttModal.openStartup === 'function') {
                    Home._suppressEmptyState = true;
                    Nav.closeAbove(Home);
                    Home.refreshHeader();
                    SubStyle.apply();
                    OttModal.openStartup();
                }
                else {
                    Nav.closeAbove(Home);
                    App.onProfileChanged();
                }
            }
        }
    };
    var ProfileEdit = {
        el: $('profile-edit'), profile: null, color: AVATAR_COLORS[0][0], avatar: DEFAULT_AVATAR_BY_INDEX[0],
        init: function () {
            var _this = this;
            this._inited = true;
            var input = $('pe-name');
            if (input.setAttribute)
                input.setAttribute('autocapitalize', 'sentences');
            $('pe-osk').appendChild(Keyboard(input));
            input.addEventListener('input', function () {
                var raw = String(input.value || '');
                var cap = capitalizeFirstLetter(raw);
                if (cap !== raw)
                    input.value = cap;
                _this.updateAvatar();
            });
        },
        renderAvatarPicker: function () {
            var _this = this;
            var box = $('pe-avatars');
            if (!box)
                return;
            box.textContent = '';
            var rawName = capitalizeFirstLetter(String($('pe-name').value || '').trim());
            PROFILE_AVATARS.forEach(function (av) {
                var active = _this.avatar === av.id;
                var opt = h('div', {
                    class: 'pe-av-opt focusable' + (active ? ' selected' : ''),
                    role: 'button',
                    tabindex: '0',
                    'aria-label': av.label,
                    title: av.label
                });
                if (av.src) {
                    opt.appendChild(h('img', { src: av.src, alt: av.label }));
                }
                else {
                    opt.classList.add('pe-av-initial');
                    opt.style.background = safeColor(_this.color);
                    opt.textContent = rawName ? firstGrapheme(rawName) : 'A';
                }
                opt.addEventListener('click', function () {
                    _this.avatar = av.id;
                    _this.updateAvatar();
                    Array.prototype.forEach.call(box.children, function (c) { if (c.classList)
                        c.classList.remove('selected'); });
                    opt.classList.add('selected');
                });
                box.appendChild(opt);
            });
        },
        open: function (p) {
            var _this = this;
            ensureLayerInit(this);
            this.profile = p;
            this.color = p ? p.color : AVATAR_COLORS[Store.data.profiles.length % AVATAR_COLORS.length][0];
            this.avatar = p ? findAvatarDef(p.avatar).id : DEFAULT_AVATAR_BY_INDEX[Store.data.profiles.length % DEFAULT_AVATAR_BY_INDEX.length];
            $('pe-name').value = p ? capitalizeFirstLetter(p.name) : '';
            $('pe-title').textContent = p ? 'Edit Profile' : 'Add Profile';
            this.renderAvatarPicker();
            var act = $('pe-actions');
            act.textContent = '';
            act.appendChild(h('div', { class: 'btn primary focusable', text: 'Save', onclick: function () { return _this.save(); } }));
            if (p)
                act.appendChild(h('div', { class: 'btn focusable', text: 'Delete', onclick: function () { return _this.del(); } }));
            act.appendChild(h('div', { class: 'btn focusable', text: 'Cancel', onclick: function () { return Nav.close(_this); } }));
            this.updateAvatar();
            Nav.push(this);
            staggerMenuList(act, '.btn', 4, 65, 90);
        },
        updateAvatar: function () {
            var n = capitalizeFirstLetter(String($('pe-name').value || '').trim());
            fillAvatarEl($('pe-avatar'), { name: n || '?', color: this.color, avatar: this.avatar });
            var initOpt = $('pe-avatars') && $('pe-avatars').querySelector ? $('pe-avatars').querySelector('.pe-av-initial') : null;
            if (initOpt) {
                initOpt.style.background = safeColor(this.color);
                initOpt.textContent = n ? firstGrapheme(n) : 'A';
            }
        },
        save: function () {
            var n = capitalizeFirstLetter(String($('pe-name').value || '').trim()).slice(0, 16);
            if (!n) {
                UI.toast('Please enter a profile name', 'error');
                Nav.focus($('pe-name'));
                return;
            }
            var p = this.profile;
            if (p) {
                p.name = n;
                p.color = this.color;
                p.avatar = findAvatarDef(this.avatar).id;
                Store.save();
                if (Store.profile === p)
                    Home.refreshHeader();
            }
            else {
                p = Store.addProfile(n, this.color, this.avatar);
            }
            Nav.close(this);
            Profiles.managing = false;
            Profiles.render(p.id);
        },
        del: function () {
            var _this = this;
            var p = this.profile;
            Confirm.open('Delete profile "' + p.name + '"? Its settings will be lost.', 'Delete', function () {
                var wasActive = (Store.profile === p);
                Store.removeProfile(p);
                Nav.close(_this);
                Profiles.render();
                if (wasActive && typeof App !== 'undefined' && typeof App.onProfileChanged === 'function') {
                    App.onProfileChanged();
                }
                else {
                    Home.refreshHeader();
                }
            });
        }
    };
    var Confirm = {
        el: $('confirm'), cb: null, keepZ: true,
        init: function () {
            var _this = this;
            this._inited = true;
            $('confirm-yes').addEventListener('click', function () { var cb = _this.cb; Nav.close(_this); if (cb)
                cb(); });
            $('confirm-no').addEventListener('click', function () { return Nav.close(_this); });
        },
        open: function (msg, yesLabel, cb) {
            ensureLayerInit(this);
            $('confirm-msg').textContent = msg;
            $('confirm-yes').textContent = yesLabel || 'OK';
            this.cb = cb;
            Nav.push(this, $('confirm-no'));
        }
    };
    /* =====================================================================
     * Player
     * ===================================================================== */
    var SeekInd = {
        acc: 0, dir: 0, at: 0, timer: null,
        show: function (delta) {
            var el = $('seek-ind');
            var dir = delta < 0 ? -1 : 1, now = Date.now();
            this.acc = (dir === this.dir && now - this.at < 1200) ? this.acc + Math.abs(delta) : Math.abs(delta);
            this.dir = dir;
            this.at = now;
            var side = dir < 0 ? 'left' : 'right';
            $('seek-ind-icon').innerHTML = icon(dir < 0 ? 'rew' : 'fwd');
            $('seek-ind-text').textContent = (dir < 0 ? '-' : '+') + this.acc + 's';
            el.className = side + ' show';
            clearTimeout(this.timer);
            this.timer = setTimeout(function () { el.className = side; }, 900);
        }
    };
    var Player = {
        el: $('player'), full: true, video: null, hls: null, item: null, stream: null,
        ext: [], subSel: null, speed: 1, session: 0, closing: false,
        userPicked: { audio: false, sub: false }, fb: { audio: '', sub: '' }, fbTimer: null, lastFbToast: '',
        osdVisible: false, osdTimer: null,
        scrubPos: null, scrubTimer: null, scrubAt: 0, scrubRep: 0,
        netErr: 0, mediaErr: 0, loadTimeout: null, _stallWatchTimer: null,
        bindVideo: function (v) {
            var _this = this;
            if (!v)
                return;
            v.addEventListener('timeupdate', function () {
                if (_this.video !== v)
                    return;
                if (v.currentTime > 0)
                    _this._hasPlayableMedia = true;
                clearTimeout(_this.loadTimeout);
                _this.spin(false);
                _this.updateTime();
                _this.saveProgress();
            });
            v.addEventListener('progress', function () { if (_this.video === v)
                _this.updateTime(); });
            v.addEventListener('play', function () {
                if (_this.video !== v)
                    return;
                _this._userPaused = false;
                clearTimeout(_this.loadTimeout);
                _this.spin(false);
                _this.setPaused(false);
                if (typeof TvDevice !== 'undefined')
                    TvDevice.setScreenKeepAlive(true);
            });
            v.addEventListener('pause', function () {
                if (_this.video !== v)
                    return;
                if (_this._userPaused)
                    clearTimeout(_this.loadTimeout);
                if (_this.item && !_this.closing && !v.ended)
                    _this.setPaused(true);
                if (typeof TvDevice !== 'undefined')
                    TvDevice.setScreenKeepAlive(false);
            });
            v.addEventListener('waiting', function () { if (_this.video === v)
                _this.spin(true); });
            ['loadeddata', 'playing', 'canplay', 'seeked'].forEach(function (ev) { return v.addEventListener(ev, function () {
                if (_this.video !== v)
                    return;
                if (ev === 'playing' || ev === 'canplay' || (ev === 'loadeddata' && v.readyState >= 2)) {
                    _this._hasPlayableMedia = true;
                }
                if (ev === 'seeked')
                    _this._lastSeekAt = Date.now();
                clearTimeout(_this.loadTimeout);
                _this.spin(false);
                if (ev === 'playing' && typeof TvDevice !== 'undefined')
                    TvDevice.setScreenKeepAlive(true);
            }); });
            v.addEventListener('ended', function () {
                if (_this.video !== v)
                    return;
                if (typeof TvDevice !== 'undefined')
                    TvDevice.setScreenKeepAlive(false);
                var curItem = _this.item;
                var endedSess = _this.session;
                if (curItem && curItem.id && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.setProgress === 'function') {
                    var endedOtt = (curItem && (curItem._ott || curItem.ott)) || NM.storage.getOtt();
                    NM.storage.setProgress(curItem.id, v.duration || 1, v.duration || 1, true);
                    if (typeof NM.storage.removeContinueWatchingItem === 'function') {
                        NM.storage.removeContinueWatchingItem(curItem.id, endedOtt);
                    }
                    _this._advancedItemId = String(curItem.id);
                }
                _this.item = null;
                advanceToNextEpisode(curItem, true).then(function (nextEp) {
                    if (endedSess !== _this.session || _this.closing || !Nav.has(_this))
                        return;
                    if (nextEp) {
                        UI.toast('Playing next: ' + (nextEp.title || 'Next Episode'));
                        _this.open(nextEp);
                    }
                    else {
                        UI.toast('Series completed!');
                        if (Nav.has(_this))
                            Nav.close(_this);
                    }
                }).catch(function () {
                    if (endedSess === _this.session && !_this.closing && Nav.has(_this))
                        Nav.close(_this);
                });
            });
            v.addEventListener('error', function () {
                if (_this.video !== v)
                    return;
                if (_this.item && !_this.closing) {
                    clearTimeout(_this.loadTimeout);
                    _this.spin(false);
                    var err = v.error;
                    var desc = 'Playback error';
                    if (err) {
                        if (err.code === 1)
                            desc = 'Playback aborted';
                        else if (err.code === 2)
                            desc = 'Network connection failed while streaming';
                        else if (err.code === 3)
                            desc = 'Media decoding failed';
                        else if (err.code === 4)
                            desc = 'Video format not supported or stream link expired';
                    }
                    _this.fail(desc);
                }
            });
            v.addEventListener('loadedmetadata', function () {
                if (_this.video !== v)
                    return;
                clearTimeout(_this.loadTimeout);
                _this.spin(false);
                if (!_this.hls) {
                    _this.applyAudioPref();
                    _this.applySubPref();
                }
                _this.applySpeed();
                _this.refreshStatus();
            });
            if (v.audioTracks && v.audioTracks.addEventListener)
                v.audioTracks.addEventListener('change', function () {
                    if (_this.video === v)
                        _this.refreshStatus();
                });
            SubRenderer.bind(v);
        },
        _recycleVideoElement: function (preserveExt) {
            var oldV = this.video;
            if (!oldV || !oldV.parentNode || typeof document === 'undefined' || typeof document.createElement !== 'function')
                return;
            try {
                oldV.pause();
                oldV.removeAttribute('src');
                oldV.load();
            }
            catch (e0) { }
            var fresh = document.createElement('video');
            fresh.id = 'video';
            fresh.playsInline = true;
            fresh.setAttribute('playsinline', '');
            if (oldV.style && oldV.style.objectFit)
                fresh.style.objectFit = oldV.style.objectFit;
            try {
                oldV.parentNode.replaceChild(fresh, oldV);
                this.video = fresh;
                this.bindVideo(fresh);
                if (preserveExt && Array.isArray(this.ext)) {
                    this.ext.forEach(function (e) {
                        if (e && e.el) {
                            try {
                                fresh.appendChild(e.el);
                                if (e.el.track) {
                                    e.track = e.el.track;
                                    e.track.mode = (Player.subSel && Player.subSel === e) ? 'hidden' : 'disabled';
                                }
                            }
                            catch (ex) { }
                        }
                    });
                }
            }
            catch (e1) { }
        },
        _stopStallWatch: function () {
            clearInterval(this._stallWatchTimer);
            this._stallWatchTimer = null;
        },
        _startStallWatch: function (sess) {
            this._stopStallWatch();
            var self = this;
            var v = this.video;
            if (!v)
                return;
            var readFrames = function () {
                var curV = self.video;
                if (!curV)
                    return 0;
                try {
                    if (typeof curV.getVideoPlaybackQuality === 'function') {
                        var q = curV.getVideoPlaybackQuality();
                        if (q && typeof q.totalVideoFrames === 'number')
                            return q.totalVideoFrames;
                    }
                }
                catch (e0) { }
                return typeof curV.webkitDecodedFrameCount === 'number' ? curV.webkitDecodedFrameCount : 0;
            };
            this._watchLastCt = v.currentTime || 0;
            this._watchLastFrames = readFrames();
            this._watchSawFrames = this._watchLastFrames >= 10;
            this._watchFreezeTicks = 0;
            this._watchWaitTicks = 0;
            this._stallHistory = this._stallHistory || [];
            this._stallWatchTimer = setInterval(function () {
                var curV = self.video;
                if (self.session !== sess || !self.item || self.closing || !curV || !Nav.has(self)) {
                    self._stopStallWatch();
                    return;
                }
                var curCt = curV.currentTime || 0;
                if (curV.paused || curV.ended || curV.seeking || self._userPaused || !self._hasPlayableMedia || (self._lastSeekAt && (Date.now() - self._lastSeekAt) < 4000)) {
                    self._watchLastCt = curCt;
                    self._watchLastFrames = readFrames();
                    self._watchFreezeTicks = 0;
                    self._watchWaitTicks = 0;
                    return;
                }
                var dt = curCt - self._watchLastCt;
                var curF = readFrames();
                var df = curF - self._watchLastFrames;
                if (curF >= 10)
                    self._watchSawFrames = true;
                if (curCt > 2 && self._watchSawFrames && dt >= 1.6 && dt <= 4.2 && df === 0) {
                    self._watchFreezeTicks++;
                }
                else {
                    self._watchFreezeTicks = 0;
                }
                var spinning = !!(self.el && self.el.classList && self.el.classList.contains('buffering'));
                if ((spinning || curV.readyState < 3) && dt < 0.25) {
                    self._watchWaitTicks++;
                }
                else {
                    self._watchWaitTicks = 0;
                }
                self._watchLastCt = curCt;
                self._watchLastFrames = curF;
                if (self._watchFreezeTicks >= 3) {
                    self._watchFreezeTicks = 0;
                    self._recoverVideoStall('video-frame-freeze');
                }
                else if (self._watchWaitTicks >= 4) {
                    self._watchWaitTicks = 0;
                    self._recoverVideoStall('buffer-stall-timeout');
                }
            }, 2000);
        },
        _recoverVideoStall: function (reason) {
            if (!this.item || this.closing || !this.video)
                return;
            var now = Date.now();
            if (this._lastStallRecoverAt && (now - this._lastStallRecoverAt) < 4000)
                return;
            this._lastStallRecoverAt = now;
            var v = this.video;
            var ct = (v && isFinite(v.currentTime)) ? v.currentTime : 0;
            this._stallHistory = (this._stallHistory || []).filter(function (t) { return (now - t) < 60000; });
            this._stallHistory.push(now);
            if (this.hls) {
                try {
                    this.hls.config.backBufferLength = 4;
                    var flushEnd = Math.max(0, ct - 5);
                    if (flushEnd > 1) {
                        this.hls.trigger(Hls.Events.BUFFER_FLUSHING, { startOffset: 0, endOffset: flushEnd, type: 'video' });
                        this.hls.trigger(Hls.Events.BUFFER_FLUSHING, { startOffset: 0, endOffset: flushEnd, type: 'audio' });
                    }
                }
                catch (e0) { }
            }
            if (this._stallHistory.length >= 3 && this.stream) {
                this._stallHistory = [];
                var resumePos = Math.max(0, ct);
                var capNow = (this.hls && this.hls.levels && this.hls.levels.length > 1)
                    ? Math.max(0, (this.hls.currentLevel >= 0 ? this.hls.currentLevel : 1) - 1)
                    : undefined;
                this._overrideStartPos = resumePos;
                this._autoRecoverCap = capNow;
                if (this.hls) {
                    try {
                        this.hls.detachMedia();
                    }
                    catch (e0) { }
                    try {
                        this.hls.destroy();
                    }
                    catch (e1) { }
                    this.hls = null;
                }
                this._recycleVideoElement(true);
                this.attach(this.stream);
                return;
            }
            if (this._stallHistory.length >= 2 && this.hls && this.hls.levels && this.hls.levels.length > 1) {
                var curLv = this.hls.currentLevel >= 0 ? this.hls.currentLevel : (this.hls.nextLoadLevel >= 0 ? this.hls.nextLoadLevel : this.hls.levels.length - 1);
                if (curLv > 0) {
                    var nextCap = curLv - 1;
                    this.hls.autoLevelCapping = nextCap;
                    if (this.hls.currentLevel > nextCap)
                        this.hls.nextLevel = nextCap;
                }
                this.hls.config.maxBufferLength = Math.max(12, Math.min(this.hls.config.maxBufferLength || 16, 16));
                this.hls.config.maxMaxBufferLength = Math.max(22, Math.min(this.hls.config.maxMaxBufferLength || 26, 26));
            }
            // Only nudge across verified buffered ahead range — never skip blindly into unbuffered space
            if (reason === 'video-frame-freeze' || reason === 'bufferStalledError') {
                try {
                    var buf = v.buffered;
                    if (buf && buf.length) {
                        for (var i = 0; i < buf.length; i++) {
                            var bs = buf.start(i), be = buf.end(i);
                            if (bs > ct && (bs - ct) <= 2.5 && be > bs + 0.35) {
                                this._lastSeekAt = Date.now();
                                v.currentTime = bs + 0.05;
                                break;
                            }
                        }
                    }
                }
                catch (e1) { }
            }
            if (this.hls) {
                try {
                    this.hls.startLoad(ct);
                }
                catch (e2) { }
            }
        },
        _refreshStreamAndAttach: function (resumePos) {
            if (!this.item || this.closing || !Nav.has(this))
                return Promise.resolve(false);
            var now = Date.now();
            if (this._refreshInFlight)
                return this._refreshInFlight;
            if ((this._tokenRefreshCount || 0) >= 3)
                return Promise.resolve(false);
            if (this._lastTokenRefreshAt && (now - this._lastTokenRefreshAt) < 8000)
                return Promise.resolve(false);
            this._lastTokenRefreshAt = now;
            this._tokenRefreshCount = (this._tokenRefreshCount || 0) + 1;
            var sess = this.session;
            var targetItem = this.item;
            var v = this.video;
            var pos = (typeof resumePos === 'number' && isFinite(resumePos)) ? resumePos : ((v && isFinite(v.currentTime)) ? v.currentTime : 0);
            var self = this;
            this._refreshInFlight = Api.stream(targetItem).then(function (freshStream) {
                self._refreshInFlight = null;
                if (sess !== self.session || self.closing || !self.item || self.item !== targetItem || !Nav.has(self))
                    return false;
                if (!freshStream || !freshStream.url)
                    return false;
                freshStream._fetchedAt = Date.now();
                self.stream = freshStream;
                self._overrideStartPos = Math.max(0, pos);
                self.netErr = 0;
                self._stallHistory = [];
                self._recycleVideoElement(true);
                self.attach(freshStream);
                return true;
            }).catch(function () {
                self._refreshInFlight = null;
                return false;
            });
            return this._refreshInFlight;
        },
        init: function () {
            var _this = this;
            this._inited = true;
            var v = this.video = $('video');
            $('pl-back').innerHTML = icon('back');
            $('pl-rew').innerHTML = icon('rew') + '<span class="ctrl-n">10</span>';
            $('pl-fwd').innerHTML = icon('fwd') + '<span class="ctrl-n">10</span>';
            $('pl-cc').innerHTML = icon('cc');
            $('pl-settings').innerHTML = icon('gear');
            $('pause-icon').innerHTML = icon('pause');
            this.setPaused(false);
            this.bindVideo(v);
            $('pl-back').addEventListener('click', function () { return Nav.close(_this); });
            $('pl-play').addEventListener('click', function () { return _this.toggle(); });
            $('pl-rew').addEventListener('click', function () { return _this.seekBy(-Settings.get('seekStep')); });
            $('pl-fwd').addEventListener('click', function () { return _this.seekBy(Settings.get('seekStep')); });
            $('pl-cc').addEventListener('click', function () { return _this.toggleSubs(); });
            $('pl-settings').addEventListener('click', function () { return Nav.push(PlayerMenu); });
            $('seekbar').addEventListener('click', function (e) {
                var curV = _this.video;
                if (!e.detail || !curV || !isFinite(curV.duration))
                    return;
                var r = $('seekbar').querySelector('.seek-track').getBoundingClientRect();
                curV.currentTime = clamp((e.clientX - r.left) / r.width, 0, 1) * curV.duration;
            });
            this.el.addEventListener('mousemove', function () { if (Nav.top() === _this)
                _this.showOsd(); });
        },
        /* ----- lifecycle ----- */
        open: function (item) {
            var _this = this;
            ensureLayerInit(this);
            if (this.item && this.item.id && this.item !== item) {
                this.saveProgress(true);
            }
            this._stopStallWatch();
            clearTimeout(this._netRetryTimer);
            if (this._pendingSeekOnce && this.video) {
                try {
                    this.video.removeEventListener('loadedmetadata', this._pendingSeekOnce);
                }
                catch (e) { }
                this._pendingSeekOnce = null;
            }
            if (this.hls) {
                try {
                    this.hls.detachMedia();
                }
                catch (e0) { }
                try {
                    this.hls.destroy();
                }
                catch (e) { }
                this.hls = null;
                this._recycleVideoElement(false);
            }
            else if (this.video && this.video.getAttribute && this.video.getAttribute('src')) {
                this._recycleVideoElement(false);
            }
            this._stallHistory = [];
            this._autoRecoverCap = undefined;
            this._tokenRefreshCount = 0;
            this._lastTokenRefreshAt = 0;
            this._refreshInFlight = null;
            this._appendErrTimes = [];
            this._lastSeekAt = 0;
            this._lastSavedSSKey = '';
            this._resetTimeCache();
            var sess = ++this.session;
            this.closing = false;
            clearTimeout(this.loadTimeout);
            UI.loading(true, 'Preparing stream…');
            // Pause background card title hydrations while opening a stream
            if (typeof TitleHydrator !== 'undefined')
                TitleHydrator.paused = true;
            Api.stream(item)
                .then(function (stream) {
                UI.loading(false);
                if (sess !== _this.session)
                    return;
                if (!stream || !stream.url) {
                    _this.spin(false);
                    throw new Error('No stream URL available');
                }
                stream._fetchedAt = Date.now();
                _this.item = item;
                _this.stream = stream;
                if ((item._series || item.seriesId) && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.setSeriesSeason === 'function') {
                    var pOtt = item._ott || item.ott || NM.storage.getOtt();
                    NM.storage.setSeriesSeason(item._series || item.seriesId, item._season || 1, item._episode || 1, item.id, pOtt, 'watch');
                    _this._lastSavedSSKey = pOtt + ':' + (item._series || item.seriesId) + ':' + (item._season || 1) + ':' + item.id;
                }
                _this.userPicked = { audio: false, sub: false };
                _this._userQualityLevel = undefined;
                _this.fb = { audio: '', sub: '' };
                _this.lastFbToast = '';
                _this.subSel = null;
                _this.netErr = _this.mediaErr = 0;
                _this._advancedItemId = null;
                _this.scrubPos = null;
                _this.speed = Settings.get('speed');
                _this.applyAspect();
                $('osd-title').textContent = item.title;
                $('pause-title').textContent = item.title;
                $('osd-sub').textContent = [item.year, item.duration].filter(Boolean).join('  ·  ');
                $('pl-rew').querySelector('.ctrl-n').textContent = Settings.get('seekStep');
                $('pl-fwd').querySelector('.ctrl-n').textContent = Settings.get('seekStep');
                _this.setPaused(false);
                Nav.push(_this, $('pl-play'));
                _this.showOsd();
                // Restore saved progress (start from 0 if the episode was already marked Finished)
                var saved = NM.storage.getProgress(item.id);
                var savedPos = (saved && saved.finished) ? 0 : ((typeof saved === 'number' ? saved : (saved && saved.pos)) || 0);
                _this.attach(stream);
                if (!_this.hls && savedPos > 2 && _this.video) {
                    var v = _this.video;
                    if (_this._pendingSeekOnce)
                        v.removeEventListener('loadedmetadata', _this._pendingSeekOnce);
                    _this._pendingSeekOnce = function () {
                        try {
                            v.currentTime = savedPos;
                        }
                        catch (e) { }
                        if (Player._pendingSeekOnce === onceFn)
                            Player._pendingSeekOnce = null;
                        v.removeEventListener('loadedmetadata', onceFn);
                    };
                    var onceFn = _this._pendingSeekOnce;
                    v.addEventListener('loadedmetadata', onceFn);
                }
                // Background recentplay update (delayed so it doesn't collide with stream setup)
                if (item.id) {
                    setTimeout(function () {
                        if (Player.session === sess && Player.item && Player.item.id === item.id) {
                            NM.recentplay({
                                videoid: item.id,
                                type: item.type === 'series' ? 't' : 'm',
                                sid: item._sid || item.id,
                                ott: item._ott || item.ott || (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf')
                            }).catch(function () { });
                        }
                    }, 4000);
                }
                _this.loadExternalSubs(stream.subtitles || [], sess, stream.referer);
            })
                .catch(function (e) {
                UI.loading(false);
                _this.spin(false);
                if (typeof TitleHydrator !== 'undefined') {
                    TitleHydrator.paused = false;
                    TitleHydrator.process();
                }
                if (e && e.message && e.message.indexOf('OTP') > -1)
                    return;
                var msg = e ? e.message : 'Unknown error';
                if (msg.indexOf('Too many connections') !== -1 || msg.indexOf('mysqli_connect') !== -1 || msg.indexOf('db.php') !== -1) {
                    msg = 'Server database is currently busy. Please wait a moment and try again.';
                }
                UI.toast('Could not start playback: ' + msg, 'error');
                if (Nav.has(_this))
                    Nav.close(_this);
            });
        },
        attach: function (stream) {
            var _this = this;
            var v = this.video;
            clearTimeout(this._netRetryTimer);
            if (this._pendingSeekOnce && v) {
                try {
                    v.removeEventListener('loadedmetadata', this._pendingSeekOnce);
                }
                catch (e) { }
                this._pendingSeekOnce = null;
            }
            if (this.hls) {
                try {
                    this.hls.destroy();
                }
                catch (e) { }
                this.hls = null;
            }
            if (v) {
                try {
                    v.pause();
                    v.removeAttribute('src');
                    v.load();
                }
                catch (e) { }
            }
            var referer = stream.referer || stream._referer || 'https://net52.cc';
            var streamUrl = stream.url;
            if (typeof NM !== 'undefined' && typeof NM.proxyMediaUrl === 'function') {
                streamUrl = NM.proxyMediaUrl(stream.url, referer);
            }
            var isHls = stream.type === 'hls' ||
                /m3u8|hls|mpegurl/i.test(String(stream.format || stream.mime || '')) ||
                (stream.url && stream.url.indexOf('.m3u8') !== -1) ||
                (streamUrl && streamUrl.indexOf('.m3u8') !== -1);
            var isProxiedMedia = String(streamUrl || '').indexOf('/proxy/media?') !== -1;
            var headers = stream.headers || {};
            this.spin(true);
            this._hasPlayableMedia = false;
            this._userPaused = false;
            // Watchdog timer: stop spinning if initial playback never connects within 20s (ignore intentional user pauses once ready/initiated)
            clearTimeout(this.loadTimeout);
            var sess = this.session;
            this.loadTimeout = setTimeout(function () {
                if (_this.session === sess && _this.item && !_this._hasPlayableMedia && !_this._userPaused && v.readyState < 3 && !v.currentTime) {
                    _this.spin(false);
                    _this.fail('Stream connection timed out. Server or stream may be unavailable.');
                }
            }, 20000);
            if (isHls && !window.Hls && !stream.hlsTried) {
                stream.hlsTried = true;
                ensureHls().then(function () {
                    if (sess !== _this.session)
                        return;
                    if (!window.Hls && !(v && v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl'))) {
                        _this.fail('HLS playback library could not be loaded.');
                        return;
                    }
                    _this.attach(stream);
                });
                return;
            }
            v.defaultPlaybackRate = v.playbackRate = this.speed;
            if (isHls && window.Hls && Hls.isSupported()) {
                var saved = (this.item && this.item.id) ? NM.storage.getProgress(this.item.id) : 0;
                var savedPos = (saved && saved.finished) ? 0 : ((typeof saved === 'number' ? saved : (saved && saved.pos)) || 0);
                var startPos = (this._overrideStartPos != null) ? this._overrideStartPos : (savedPos > 2 ? savedPos : -1);
                this._overrideStartPos = null;
                var hlsProf = (typeof TvDevice !== 'undefined' && typeof TvDevice.getStreamingProfile === 'function')
                    ? TvDevice.getStreamingProfile()
                    : { abrEwmaDefaultEstimate: 5000000, backBufferLength: 12, maxBufferLength: 24, maxMaxBufferLength: 40, maxBufferSize: 24000000, is4K: false };
                var hls = this.hls = new Hls({
                    enableWorker: false, // Avoid WebKit Worker crashes with MSE on Smart TVs
                    lowLatencyMode: false,
                    backBufferLength: hlsProf.backBufferLength != null ? hlsProf.backBufferLength : 12,
                    maxBufferLength: hlsProf.maxBufferLength,
                    maxMaxBufferLength: hlsProf.maxMaxBufferLength,
                    maxBufferSize: hlsProf.maxBufferSize,
                    maxBufferHole: 2.0,
                    highBufferWatchdogPeriod: 2,
                    nudgeOffset: 0.2,
                    nudgeMaxRetry: 15,
                    abrEwmaDefaultEstimate: hlsProf.abrEwmaDefaultEstimate,
                    capLevelToPlayerSize: !hlsProf.is4K,
                    abrMaxWithRealBitrate: true,
                    startPosition: startPos,
                    fragLoadingTimeOut: 25000,
                    fragLoadingMaxRetry: 8,
                    fragLoadingRetryDelay: 1000,
                    manifestLoadingTimeOut: 20000,
                    manifestLoadingMaxRetry: 4,
                    levelLoadingTimeOut: 20000,
                    levelLoadingMaxRetry: 4,
                    startFragPrefetch: true,
                    renderTextTracksNatively: true,
                    xhrSetup: function (xhr) {
                        if (isProxiedMedia)
                            return;
                        Object.keys(headers).forEach(function (k) {
                            var lk = String(k).toLowerCase();
                            if (lk === 'user-agent' || lk === 'referer' || lk === 'x-requested-with')
                                return;
                            try {
                                xhr.setRequestHeader(k, headers[k]);
                            }
                            catch (e) { }
                        });
                    }
                });
                hls.subtitleDisplay = false;
                var E = Hls.Events;
                hls.on(E.MANIFEST_PARSED, function () {
                    _this.applyQualityPref();
                    _this.applyAudioPref();
                    _this.applySubPref();
                    v.play().catch(function () { });
                });
                hls.on(E.AUDIO_TRACKS_UPDATED, function () { return _this.applyAudioPref(); });
                hls.on(E.SUBTITLE_TRACKS_UPDATED, function () { return _this.applySubPref(); });
                hls.on(E.LEVEL_SWITCHED, function () { return _this.refreshStatus(); });
                hls.on(E.AUDIO_TRACK_SWITCHED, function () { return _this.refreshStatus(); });
                hls.on(E.SUBTITLE_TRACK_SWITCH, function () { SubRenderer.render(); _this.refreshStatus(); });
                hls.on(E.FRAG_LOADED, function () {
                    _this._hasPlayableMedia = true;
                    clearTimeout(_this.loadTimeout);
                    _this.spin(false);
                    _this.netErr = 0;
                    _this.mediaErr = 0;
                });
                hls.on(E.ERROR, function (ev, d) { return _this.onHlsError(d); });
                hls.loadSource(streamUrl);
                hls.attachMedia(v);
                this._startStallWatch(sess);
            }
            else {
                var fallbackStart = this._overrideStartPos;
                this._overrideStartPos = null;
                if (fallbackStart != null && fallbackStart > 1) {
                    this._pendingSeekOnce = function () {
                        try {
                            v.currentTime = fallbackStart;
                        }
                        catch (e) { }
                        if (Player._pendingSeekOnce === seekOnceFn)
                            Player._pendingSeekOnce = null;
                        v.removeEventListener('loadedmetadata', seekOnceFn);
                    };
                    var seekOnceFn = this._pendingSeekOnce;
                    v.addEventListener('loadedmetadata', seekOnceFn);
                }
                v.src = streamUrl;
                v.play().catch(function () { });
                this._startStallWatch(sess);
            }
        },
        onHlsError: function (d) {
            var _this = this;
            if (!this.hls || this.closing || !d)
                return;
            var det = d.details || '';
            var v = this.video;
            var ct = (v && isFinite(v.currentTime)) ? v.currentTime : 0;
            var httpCode = d.response && d.response.code ? Number(d.response.code) : 0;
            var streamAgeMs = this.stream && this.stream._fetchedAt ? (Date.now() - this.stream._fetchedAt) : 0;
            // Refresh expired signed CDN tokens (?in=...) on 403/404/410 instead of spinning or stopping mid-movie
            if ((httpCode === 403 || httpCode === 404 || httpCode === 410) &&
                (d.fatal || streamAgeMs > 45000) &&
                (det === 'manifestLoadError' || det === 'levelLoadError' || det === 'fragLoadError' || det === 'audioTrackLoadError')) {
                var selfTok = this;
                this._refreshStreamAndAttach(ct).then(function (ok) {
                    if (!ok && d.fatal && selfTok.session) {
                        selfTok.fail('Playback failed: Stream link expired');
                    }
                });
                return;
            }
            if (!d.fatal) {
                if (det === 'bufferFullError') {
                    try {
                        this.hls.config.backBufferLength = 4;
                        this.hls.config.maxBufferLength = Math.max(12, Math.floor((this.hls.config.maxBufferLength || 20) * 0.7));
                        this.hls.config.maxMaxBufferLength = Math.max(22, Math.floor((this.hls.config.maxMaxBufferLength || 30) * 0.75));
                        if (ct > 6) {
                            this.hls.trigger(Hls.Events.BUFFER_FLUSHING, { startOffset: 0, endOffset: ct - 5, type: 'video' });
                            this.hls.trigger(Hls.Events.BUFFER_FLUSHING, { startOffset: 0, endOffset: ct - 5, type: 'audio' });
                        }
                    }
                    catch (e0) { }
                }
                else if (det === 'bufferAppendError') {
                    var nowApp = Date.now();
                    this._appendErrTimes = (this._appendErrTimes || []).filter(function (t) { return (nowApp - t) < 12000; });
                    this._appendErrTimes.push(nowApp);
                    if (this._appendErrTimes.length >= 2) {
                        this._appendErrTimes = [];
                        this._recoverVideoStall(det);
                    }
                }
                else if (det === 'bufferStalledError') {
                    var nowSt = Date.now();
                    if (v && !v.paused && !this._userPaused && v.readyState < 3 && (!this._lastStallRecoverAt || (nowSt - this._lastStallRecoverAt) >= 6000)) {
                        this._recoverVideoStall(det);
                    }
                }
                return;
            }
            if (d.type === Hls.ErrorTypes.NETWORK_ERROR && ++this.netErr <= 3) {
                var sess = this.session;
                var delay = this.netErr * 800;
                clearTimeout(this._netRetryTimer);
                this._netRetryTimer = setTimeout(function () {
                    if (sess === _this.session && _this.hls && !_this.closing) {
                        try {
                            _this.hls.startLoad();
                        }
                        catch (e) { }
                    }
                }, delay);
                return;
            }
            if (d.type === Hls.ErrorTypes.NETWORK_ERROR && this._tokenRefreshCount < 3) {
                var selfNet = this;
                this._refreshStreamAndAttach(ct).then(function (ok) {
                    if (!ok)
                        selfNet.fail('Playback failed: ' + (det || 'Network error'));
                });
                return;
            }
            if (d.type === Hls.ErrorTypes.MEDIA_ERROR) {
                this.mediaErr++;
                if (this.mediaErr === 1) {
                    this.hls.recoverMediaError();
                    return;
                }
                if (this.mediaErr === 2) {
                    this.hls.swapAudioCodec();
                    this.hls.recoverMediaError();
                    return;
                }
                if (this.mediaErr >= 3) {
                    this.fail('Stream decoding failed after multiple recoveries: ' + (det || 'Media error'));
                    return;
                }
            }
            clearTimeout(this.loadTimeout);
            this.spin(false);
            this.fail('Playback failed: ' + (det || 'HLS stream error'));
        },
        fail: function (msg) {
            clearTimeout(this.loadTimeout);
            this.spin(false);
            UI.toast(msg, 'error');
            if (Nav.has(this))
                Nav.close(this);
        },
        onBack: function () { return false; }, // default → Nav.close(Player) → onClose()
        onClose: function () {
            this.closing = true;
            this.session++;
            this._stopStallWatch();
            this._stallHistory = [];
            this._autoRecoverCap = undefined;
            clearTimeout(this._netRetryTimer);
            if (this._pendingSeekOnce && this.video) {
                try {
                    this.video.removeEventListener('loadedmetadata', this._pendingSeekOnce);
                }
                catch (e) { }
                this._pendingSeekOnce = null;
            }
            if (typeof TitleHydrator !== 'undefined' && typeof Home !== 'undefined' && Nav.top() === Home) {
                TitleHydrator.paused = false;
                TitleHydrator.process();
            }
            clearTimeout(this.osdTimer);
            clearTimeout(this.fbTimer);
            clearTimeout(this.scrubTimer);
            clearTimeout(this.loadTimeout);
            this.spin(false);
            this.saveProgress(true);
            if (typeof Home !== 'undefined' && typeof Home.refreshContinueWatching === 'function') {
                try {
                    Home.refreshContinueWatching(false, { preserveFocus: true });
                }
                catch (e) { }
            }
            this.item = null;
            this.stream = null;
            this._resetTimeCache();
            var v = this.video;
            if (this.hls) {
                try {
                    this.hls.detachMedia();
                }
                catch (e0) { }
                try {
                    this.hls.destroy();
                }
                catch (e1) { }
                this.hls = null;
                var tt = v && v.textTracks; // tracks made via addTextTrack can't be removed: retire them
                if (tt) {
                    for (var i = 0; i < tt.length; i++) {
                        if (tt[i].kind === 'subtitles' || tt[i].kind === 'captions') {
                            tt[i].mode = 'disabled';
                            tt[i].__stale = true;
                        }
                    }
                }
            }
            this.ext.forEach(function (e) {
                e.track.mode = 'disabled';
                if (e.el.parentNode)
                    e.el.parentNode.removeChild(e.el);
                URL.revokeObjectURL(e.url);
            });
            this.ext = [];
            this.subSel = null;
            this._recycleVideoElement(false);
            if (this.video && this.video.style)
                this.video.style.objectFit = 'contain';
            SubRenderer.clear();
            this.scrubPos = null;
            $('seekbar').classList.remove('scrubbing');
            $('pl-cc').classList.remove('on');
            if (typeof TvDevice !== 'undefined')
                TvDevice.setScreenKeepAlive(false);
            this.setPaused(false);
            this.hideOsd();
            this.spin(false);
            this.closing = false;
        },
        /* ----- remote control ----- */
        onKey: function (key) {
            var step = Settings.get('seekStep');
            switch (key) {
                case 'PLAY':
                    this._userPaused = false;
                    this.video.play().catch(function () { });
                    return true;
                case 'PAUSE':
                    this._userPaused = true;
                    clearTimeout(this.loadTimeout);
                    this.video.pause();
                    return true;
                case 'PLAYPAUSE':
                    this.toggle();
                    return true;
                case 'STOP':
                    Nav.close(this);
                    return true;
                case 'FF':
                    this.seekBy(step);
                    return true;
                case 'RW':
                    this.seekBy(-step);
                    return true;
                case 'RED':
                    this.cycleAudio();
                    return true;
                case 'GREEN':
                    this.toggleSubs();
                    return true;
                case 'YELLOW':
                    this.cycleAspect();
                    return true;
            }
            if (!this.osdVisible) {
                if (key === 'LEFT' || key === 'RIGHT') {
                    this.seekBy(key === 'LEFT' ? -step : step);
                    return true;
                }
                if (key === 'ENTER') {
                    this.toggle();
                    return true;
                }
                if (key === 'UP' || key === 'DOWN') {
                    this.showOsd($('seekbar'));
                    return true;
                }
                return false; // BACK → exit player
            }
            this.armHide();
            if (Nav.focused === $('seekbar')) {
                if (key === 'LEFT' || key === 'RIGHT') {
                    this.scrub(key === 'LEFT' ? -1 : 1);
                    return true;
                }
                if (key === 'ENTER') {
                    if (this.scrubPos !== null)
                        this.commitScrub();
                    else
                        this.toggle();
                    return true;
                }
            }
            if (key === 'BACK') {
                if (this.scrubPos !== null)
                    this.cancelScrub();
                else
                    this.hideOsd();
                return true;
            }
            return false; // arrows/ENTER → spatial nav over OSD controls
        },
        /* ----- OSD ----- */
        showOsd: function (focusEl) {
            if (!this.osdVisible) {
                this.osdVisible = true;
                this.el.classList.add('osd-on');
                if (!focusEl && !(Nav.focused && this.el.contains(Nav.focused)))
                    focusEl = $('pl-play');
            }
            if (focusEl && Nav.top() === this)
                Nav.focus(focusEl);
            this.armHide();
        },
        hideOsd: function () {
            this.osdVisible = false;
            this.el.classList.remove('osd-on');
            clearTimeout(this.osdTimer);
        },
        armHide: function () {
            var _this = this;
            clearTimeout(this.osdTimer);
            this.osdTimer = setTimeout(function () {
                if (_this.scrubPos !== null || Nav.top() !== _this) {
                    _this.armHide();
                    return;
                }
                _this.hideOsd();
            }, CONFIG.OSD_HIDE_MS);
        },
        spin: function (on) { this.el.classList.toggle('buffering', !!on); },
        setPaused: function (p) {
            this.el.classList.toggle('paused', !!p);
            $('pl-play').innerHTML = icon(p ? 'play' : 'pause');
        },
        _resetTimeCache: function () {
            this._lastPctTenth = -1;
            this._lastTimeStr = null;
            this._lastScrubPctTenth = -1;
            this._lastScrubTimeStr = null;
            this._lastBufTenth = -1;
        },
        _getTimeEl: function (prop, id) {
            var el = this[prop];
            if (!el || !el.parentNode) {
                el = $(id);
                this[prop] = el;
            }
            return el;
        },
        updateTime: function () {
            var v = this.video;
            if (!v)
                return;
            var dur = v.duration;
            var live = !isFinite(dur) || !dur;
            var pos = this.scrubPos !== null ? this.scrubPos : v.currentTime;
            var pctTenth = live ? 0 : Math.round(clamp(pos / dur, 0, 1) * 1000);
            if (this._lastPctTenth !== pctTenth) {
                this._lastPctTenth = pctTenth;
                var pctStr = (pctTenth / 10) + '%';
                var fillEl = this._getTimeEl('_seekFillEl', 'seek-fill');
                if (fillEl)
                    fillEl.style.width = pctStr;
                var thumbEl = this._getTimeEl('_seekThumbEl', 'seek-thumb');
                if (thumbEl)
                    thumbEl.style.left = pctStr;
            }
            var timeStr = live ? 'LIVE' : fmtTime(pos) + ' / ' + fmtTime(dur);
            if (this._lastTimeStr !== timeStr) {
                this._lastTimeStr = timeStr;
                var plTimeEl = this._getTimeEl('_plTimeEl', 'pl-time');
                if (plTimeEl)
                    plTimeEl.textContent = timeStr;
            }
            if (this.scrubPos !== null) {
                var pv = this._getTimeEl('_seekPreviewEl', 'seek-preview');
                if (pv) {
                    if (this._lastScrubPctTenth !== pctTenth) {
                        this._lastScrubPctTenth = pctTenth;
                        pv.style.left = (pctTenth / 10) + '%';
                    }
                    var scrubTimeStr = fmtTime(pos);
                    if (this._lastScrubTimeStr !== scrubTimeStr) {
                        this._lastScrubTimeStr = scrubTimeStr;
                        pv.textContent = scrubTimeStr;
                    }
                }
            }
            var buf = 0;
            for (var i = 0; i < v.buffered.length; i++) {
                if (v.buffered.start(i) <= v.currentTime + 0.5 && v.buffered.end(i) >= v.currentTime)
                    buf = v.buffered.end(i);
            }
            var bufTenth = live ? 0 : Math.round(clamp(buf / dur, 0, 1) * 1000);
            if (this._lastBufTenth !== bufTenth) {
                this._lastBufTenth = bufTenth;
                var bufEl = this._getTimeEl('_seekBufEl', 'seek-buf');
                if (bufEl)
                    bufEl.style.width = (bufTenth / 10) + '%';
            }
        },
        /* ----- transport ----- */
        toggle: function () {
            var v = this.video;
            if (v.paused) {
                this._userPaused = false;
                v.play().catch(function () { });
            }
            else {
                this._userPaused = true;
                clearTimeout(this.loadTimeout);
                v.pause();
            }
        },
        seekRange: function () {
            var v = this.video;
            if (isFinite(v.duration) && v.duration > 0)
                return { start: 0, end: v.duration };
            if (v.seekable && v.seekable.length)
                return { start: v.seekable.start(0), end: v.seekable.end(v.seekable.length - 1) };
            return null;
        },
        seekBy: function (delta) {
            var r = this.seekRange();
            if (!r)
                return;
            var v = this.video;
            this._lastSeekAt = Date.now();
            v.currentTime = clamp(v.currentTime + delta, r.start, Math.max(r.start, r.end - 0.5));
            SeekInd.show(delta);
            this.updateTime();
        },
        scrub: function (dir) {
            var _this = this;
            var v = this.video;
            if (!isFinite(v.duration) || !v.duration)
                return;
            var now = Date.now();
            this.scrubRep = now - this.scrubAt < 350 ? this.scrubRep + 1 : 0; // accelerate on held key
            this.scrubAt = now;
            var base = Settings.get('seekStep');
            var step = this.scrubRep > 16 ? base * 6 : this.scrubRep > 6 ? base * 3 : base;
            if (this.scrubPos === null)
                this.scrubPos = v.currentTime;
            this.scrubPos = clamp(this.scrubPos + dir * step, 0, v.duration - 0.5);
            $('seekbar').classList.add('scrubbing');
            this.updateTime();
            clearTimeout(this.scrubTimer);
            this.scrubTimer = setTimeout(function () { return _this.commitScrub(); }, 800);
        },
        commitScrub: function () {
            clearTimeout(this.scrubTimer);
            if (this.scrubPos === null)
                return;
            this._lastSeekAt = Date.now();
            this.video.currentTime = this.scrubPos;
            this.scrubPos = null;
            $('seekbar').classList.remove('scrubbing');
            this.updateTime();
        },
        cancelScrub: function () {
            clearTimeout(this.scrubTimer);
            this.scrubPos = null;
            $('seekbar').classList.remove('scrubbing');
            this.updateTime();
        },
        applySpeed: function () { this.video.defaultPlaybackRate = this.video.playbackRate = this.speed; },
        setSpeed: function (r) { this.speed = r; this.applySpeed(); this.refreshStatus(); },
        applyAspect: function () {
            var mode = (typeof Settings !== 'undefined' ? Settings.get('aspect') : 'contain') || 'contain';
            if (this.video && this.video.style) {
                this.video.style.objectFit = (mode === 'cover' || mode === 'fill') ? mode : 'contain';
            }
        },
        aspectLabel: function () {
            var mode = (typeof Settings !== 'undefined' ? Settings.get('aspect') : 'contain') || 'contain';
            var found = ASPECT_MODES.find(function (a) { return a.v === mode; });
            return found ? found.l : 'Fit (Original)';
        },
        cycleAspect: function () {
            var modes = ASPECT_MODES.map(function (a) { return a.v; });
            var cur = (typeof Settings !== 'undefined' ? Settings.get('aspect') : 'contain') || 'contain';
            var next = modes[(modes.indexOf(cur) + 1) % modes.length];
            Settings.set('aspect', next);
            var labelObj = ASPECT_MODES.find(function (a) { return a.v === next; });
            UI.toast('Picture aspect: ' + (labelObj ? labelObj.l : next));
        },
        /* ----- tracks: audio ----- */
        trackLabel: function (t, i, code) {
            var name = String(t.name || t.label || '').replace(/^ext:/, '').trim();
            if (!name || /^(sub(title)?s?|audio|track|cc)?\s*\d*$/i.test(name))
                name = code ? Lang.label(code) : 'Track ' + (i + 1);
            return name;
        },
        audioTracks: function () {
            var _this = this;
            if (this.hls) {
                return (this.hls.audioTracks || []).map(function (t, i) {
                    var code = Lang.ofTrack(t);
                    return { index: i, code: code, label: _this.trackLabel(t, i, code), isDefault: !!t.default };
                });
            }
            var at = this.video.audioTracks;
            if (!at || !at.length)
                return [];
            var out = [];
            for (var i = 0; i < at.length; i++) {
                var code = Lang.ofTrack({ language: at[i].language, label: at[i].label });
                out.push({ index: i, code: code, label: this.trackLabel(at[i], i, code), isDefault: at[i].kind === 'main' });
            }
            return out;
        },
        currentAudio: function () {
            if (this.hls)
                return this.hls.audioTrack;
            var at = this.video.audioTracks;
            if (at)
                for (var i = 0; i < at.length; i++)
                    if (at[i].enabled)
                        return i;
            return -1;
        },
        setAudio: function (i) {
            if (this.hls) {
                this.hls.audioTrack = i;
                return;
            }
            var at = this.video.audioTracks;
            if (at)
                for (var j = 0; j < at.length; j++)
                    at[j].enabled = j === i;
        },
        audioLabel: function () {
            var _this = this;
            var tracks = this.audioTracks();
            if (this.item && Array.isArray(this.item._langVariants) && this.item._langVariants.length > 1 && tracks.length <= 1) {
                return this.item._activeLangLabel || (tracks[0] ? tracks[0].label : 'Default');
            }
            var t = tracks.find(function (x) { return x.index === _this.currentAudio(); });
            return t ? t.label : 'Default';
        },
        cycleAudio: function () {
            var _this = this;
            var tracks = this.audioTracks();
            if (this.item && Array.isArray(this.item._langVariants) && this.item._langVariants.length > 1 && tracks.length <= 1) {
                var variants = this.item._langVariants;
                var curIdx = variants.findIndex(function (v) { return String(v.id) === String(_this.item.id); });
                var nextVar = variants[(curIdx + 1 + variants.length) % variants.length];
                this.switchLanguageVariant(nextVar);
                return;
            }
            if (tracks.length > 1) {
                var cur_1 = this.currentAudio();
                var idx = tracks.findIndex(function (t) { return t.index === cur_1; });
                var next = tracks[(idx + 1) % tracks.length];
                this.userPicked.audio = true;
                this.setAudio(next.index);
                this.refreshStatus();
                UI.toast('Audio: ' + next.label);
                return;
            }
            UI.toast(tracks.length === 1 ? ('Only ' + tracks[0].label + ' audio available') : 'No alternate audio tracks for this stream');
        },
        switchLanguageVariant: function (variant) {
            if (!variant || !variant.id || !this.item)
                return Promise.resolve();
            if (String(variant.id) === String(this.item.id))
                return Promise.resolve();
            var resumeTime = (this.video && isFinite(this.video.currentTime)) ? this.video.currentTime : 0;
            var variants = this.item._langVariants;
            var sess = ++this.session;
            var baseTitle = parseTitleLangVariant(this.item.title).baseTitle || this.item.title;
            UI.toast('Switching audio to ' + variant.langLabel + '…');
            UI.loading(true, 'Loading ' + variant.langLabel + ' audio…');
            var nextItem = Object.assign({}, this.item, {
                id: variant.id,
                _ott: variant._ott || this.item._ott,
                _activeLangLabel: variant.langLabel,
                _activeLangCode: variant.langCode,
                _rawTitle: variant.rawTitle,
                _langVariants: variants,
                title: baseTitle
            });
            var self = this;
            return Api.stream(nextItem).then(function (stream) {
                UI.loading(false);
                if (sess !== self.session || !stream || !stream.url)
                    return;
                self.item = nextItem;
                self.stream = stream;
                self.userPicked = { audio: true, sub: false };
                self.subSel = null;
                self.netErr = self.mediaErr = 0;
                self._overrideStartPos = resumeTime > 1 ? resumeTime : 0;
                $('osd-title').textContent = nextItem.title;
                $('pause-title').textContent = nextItem.title;
                self.attach(stream);
                self.refreshStatus();
            }).catch(function (e) {
                UI.loading(false);
                self._overrideStartPos = null;
                UI.toast('Could not switch audio: ' + (e ? e.message : 'Stream unavailable'), 'error');
            });
        },
        /* ----- tracks: subtitles ----- */
        subTracks: function () {
            var _this = this;
            var list = [];
            if (this.hls) {
                (this.hls.subtitleTracks || []).forEach(function (t, i) {
                    var code = Lang.ofTrack(t);
                    list.push({ type: 'hls', index: i, code: code, label: _this.trackLabel(t, i, code), isDefault: !!t.default });
                });
            }
            else {
                var tt = this.video.textTracks;
                for (var i = 0; i < tt.length; i++) {
                    var t = tt[i];
                    if ((t.kind === 'subtitles' || t.kind === 'captions') && !t.__stale) {
                        var code = Lang.ofTrack({ language: t.language, label: t.label });
                        list.push({ type: 'track', track: t, code: code, label: this.trackLabel(t, i, code), isDefault: false });
                    }
                }
            }
            return list.concat(this.ext);
        },
        sameSub: function (a, b) {
            if (!a || !b)
                return a === b;
            return a.type === b.type && (a.type === 'hls' ? a.index === b.index : a.track === b.track);
        },
        setSub: function (entry) {
            var _this = this;
            this.subSel = entry || null;
            this.ext.forEach(function (e) { e.track.mode = _this.sameSub(entry, e) ? 'hidden' : 'disabled'; });
            if (this.hls) {
                var idx = entry && entry.type === 'hls' ? entry.index : -1;
                if (this.hls.subtitleTrack !== idx)
                    this.hls.subtitleTrack = idx;
            }
            else {
                var tt = this.video.textTracks;
                for (var i = 0; i < tt.length; i++) {
                    var t = tt[i];
                    if (t.kind === 'subtitles' || t.kind === 'captions')
                        t.mode = entry && entry.track === t ? 'hidden' : 'disabled';
                }
            }
            $('pl-cc').classList.toggle('on', !!entry);
            SubRenderer.render();
            this.refreshStatus();
        },
        subLabel: function () { return this.subSel ? this.subSel.label : 'Off'; },
        toggleSubs: function () {
            this.userPicked.sub = true;
            if (this.subSel) {
                this.setSub(null);
                UI.toast('Subtitles off');
                return;
            }
            var list = this.subTracks();
            if (!list.length) {
                UI.toast('No subtitles available for this title');
                return;
            }
            var pref = Settings.get('subLang');
            var r = Lang.pick(list, pref === 'off' ? Settings.get('audioLang') : pref);
            this.setSub(list[r.index]);
            UI.toast('Subtitles: ' + list[r.index].label);
        },
        loadExternalSubs: function (list, sess, referer) {
            var _this = this;
            (Array.isArray(list) ? list : []).forEach(function (s) {
                if (!s || !s.url || typeof s.url !== 'string')
                    return;
                var subRef = s.referer || referer || 'https://net52.cc';
                SubParser.load(s.url, subRef)
                    .then(function (cues) {
                    if (sess !== _this.session || !cues.length)
                        return;
                    var code = Lang.norm(s.lang) || Lang.fromName(s.label);
                    var label = s.label || Lang.label(code);
                    var url = URL.createObjectURL(new Blob([SubParser.toVtt(cues)], { type: 'text/vtt' }));
                    // kind=metadata keeps hls.js's subtitle controller from toggling our tracks.
                    var el = h('track', { kind: 'metadata', label: 'ext:' + label, srclang: code || 'und', src: url });
                    _this.video.appendChild(el);
                    el.track.mode = 'disabled';
                    _this.ext.push({ type: 'track', track: el.track, el: el, url: url, code: code, label: label, isDefault: false });
                    _this.applySubPref();
                })
                    .catch(function (e) { return console.warn('[subs] ' + s.url + ': ' + e.message); });
            });
        },
        /* ----- language fallback engine ----- */
        noteFallback: function (kind, msg) {
            var _this = this;
            this.fb[kind] = msg;
            clearTimeout(this.fbTimer);
            this.fbTimer = setTimeout(function () {
                var m = [_this.fb.audio, _this.fb.sub].filter(Boolean).join('   ·   ');
                if (m && m !== _this.lastFbToast) {
                    _this.lastFbToast = m;
                    UI.toast(m);
                }
            }, 1500);
        },
        applyAudioPref: function () {
            if (this.userPicked.audio || !this.item)
                return;
            var tracks = this.audioTracks();
            if (!tracks.length)
                return;
            var pref = Settings.get('audioLang');
            var r = Lang.pick(tracks, pref);
            var t = tracks[r.index];
            if (this.currentAudio() !== t.index)
                this.setAudio(t.index);
            var tagged = tracks.some(function (x) { return x.code; });
            this.noteFallback('audio', r.matched === 'preferred' || !tagged ? '' : Lang.label(pref) + ' audio not available — playing ' + t.label);
            this.refreshStatus();
        },
        applySubPref: function () {
            if (this.userPicked.sub || !this.item)
                return;
            var pref = Settings.get('subLang');
            var list = this.subTracks();
            if (pref === 'off' || !list.length) {
                if (this.subSel || this.hls)
                    this.setSub(null);
                this.noteFallback('sub', '');
                return;
            }
            var r = Lang.pick(list, pref);
            var t = list[r.index];
            if (!this.sameSub(this.subSel, t))
                this.setSub(t);
            this.noteFallback('sub', r.matched === 'preferred' ? '' : Lang.label(pref) + ' subtitles not available — showing ' + t.label);
        },
        /* ----- quality ----- */
        _userQualityLevel: undefined,
        qualityOptions: function () {
            var hls = this.hls;
            if (!hls || !hls.levels || !hls.levels.length)
                return [];
            var auto = (this._userQualityLevel !== undefined ? this._userQualityLevel === -1 : hls.autoLevelEnabled);
            var cur = (this._userQualityLevel !== undefined ? this._userQualityLevel : hls.currentLevel);
            var lv = hls.levels.map(function (l, i) { return ({
                index: i,
                w: l.width || 0,
                h: l.height || 0,
                b: l.bitrate || 0,
                score: resolutionScore(l.width, l.height),
                resLabel: resolutionLabel(l.width, l.height)
            }); }).sort(function (a, b) { return b.score - a.score || b.b - a.b; });
            var count = {};
            lv.forEach(function (l) { var k = l.resLabel || String(l.h || 0); count[k] = (count[k] || 0) + 1; });
            var activeIdx = hls.currentLevel >= 0 ? hls.currentLevel : (hls.nextLoadLevel >= 0 ? hls.nextLoadLevel : hls.startLevel);
            var curL = hls.levels[activeIdx];
            var curLabel = curL ? resolutionLabel(curL.width, curL.height) : '';
            var opts = [{ index: -1, label: 'Auto' + (auto && curLabel ? '  (now ' + curLabel + ')' : ''), checked: auto }];
            lv.forEach(function (l) { return opts.push({
                index: l.index,
                label: (l.resLabel || 'Level ' + (l.index + 1)) + (count[l.resLabel] > 1 || !l.resLabel ? '  ·  ' + (l.b / 1e6).toFixed(1) + ' Mbps' : ''),
                checked: !auto && cur === l.index
            }); });
            return opts;
        },
        setQuality: function (i) {
            this._userQualityLevel = i;
            if (!this.hls)
                return;
            if (i >= 0)
                this.hls.autoLevelCapping = -1;
            this.hls.currentLevel = i;
            this.refreshStatus();
        },
        applyQualityPref: function () {
            var hls = this.hls;
            if (!hls || !hls.levels || !hls.levels.length)
                return;
            var q = Settings.get('quality');
            var lv = hls.levels.map(function (l, i) { return ({
                i: i,
                w: l.width || 0,
                h: l.height || 0,
                score: resolutionScore(l.width, l.height),
                vcRank: (typeof TvDevice !== 'undefined' ? TvDevice.codecRank(l.videoCodec) : 0),
                b: l.bitrate || 0
            }); });
            var is4KPanel = (typeof TvDevice !== 'undefined' && TvDevice.ensure && TvDevice.ensure().is4K);
            var supportedLv = lv.filter(function (l) { return l.vcRank >= 0; });
            var pool = supportedLv.length ? supportedLv : lv;
            var byBest = function (a, b) { return b.score - a.score || b.vcRank - a.vcRank || b.b - a.b; };
            var best = pool.slice().sort(byBest);
            var bestIdx = best[0].i;
            var autoPool = is4KPanel ? pool : (pool.filter(function (l) { return !l.score || l.score <= 1080; }).length ? pool.filter(function (l) { return !l.score || l.score <= 1080; }) : pool);
            var autoBestIdx = autoPool.slice().sort(byBest)[0].i;
            if (q === 'high') {
                hls.autoLevelCapping = -1;
                hls.currentLevel = bestIdx;
                hls.loadLevel = bestIdx;
            }
            else if (q === 'saver') {
                var ok = pool.filter(function (l) { return l.score && l.score <= 480; }).sort(byBest);
                hls.currentLevel = -1;
                hls.autoLevelCapping = ok.length ? ok[0].i : pool.slice().sort(function (a, b) { return a.b - b.b; })[0].i;
            }
            else {
                hls.autoLevelCapping = (typeof this._autoRecoverCap === 'number') ? this._autoRecoverCap : (is4KPanel ? -1 : autoBestIdx);
                hls.startLevel = autoBestIdx;
                hls.loadLevel = autoBestIdx;
                hls.currentLevel = -1;
            }
            this.refreshStatus();
        },
        qualityLabel: function () {
            var hls = this.hls;
            if (!hls) {
                if (this.video.videoWidth || this.video.videoHeight)
                    return resolutionLabel(this.video.videoWidth, this.video.videoHeight) || 'Original';
                return 'Original';
            }
            if (this._userQualityLevel === -1) {
                var idx = hls.currentLevel >= 0 ? hls.currentLevel : (hls.nextLoadLevel >= 0 ? hls.nextLoadLevel : hls.startLevel);
                var l = hls.levels && hls.levels[idx];
                var lbl = l ? resolutionLabel(l.width, l.height) : '';
                return 'Auto' + (lbl ? ' (' + lbl + ')' : '');
            }
            if (this._userQualityLevel >= 0 && hls.levels && hls.levels[this._userQualityLevel]) {
                var l = hls.levels[this._userQualityLevel];
                return resolutionLabel(l.width, l.height) || ('Level ' + (this._userQualityLevel + 1));
            }
            var idx2 = hls.currentLevel >= 0 ? hls.currentLevel : (hls.nextLoadLevel >= 0 ? hls.nextLoadLevel : hls.startLevel);
            var l2 = hls.levels && hls.levels[idx2];
            var lbl2 = l2 ? resolutionLabel(l2.width, l2.height) : '';
            if (hls.autoLevelEnabled)
                return 'Auto' + (lbl2 ? ' (' + lbl2 + ')' : '');
            return lbl2 || 'Manual';
        },
        refreshStatus: function () {
            var el = $('pl-status');
            if (!el)
                return;
            el.textContent = '';
            if (!this.item)
                return;
            var pills = [{ text: this.qualityLabel(), cls: 'pl-pill pl-pill-q' }];
            if (this.audioTracks().length)
                pills.push({ text: 'Audio: ' + this.audioLabel(), cls: 'pl-pill' });
            if (this.subSel)
                pills.push({ text: 'CC: ' + this.subSel.label, cls: 'pl-pill pl-pill-cc' });
            var aspMode = (typeof Settings !== 'undefined' ? Settings.get('aspect') : 'contain') || 'contain';
            var aspObj = ASPECT_MODES.find(function (x) { return x.v === aspMode; });
            if (aspObj && aspObj.short)
                pills.push({ text: aspObj.short, cls: 'pl-pill' });
            if (this.speed !== 1)
                pills.push({ text: this.speed + 'x', cls: 'pl-pill' });
            pills.forEach(function (p) { return el.appendChild(h('span', { class: p.cls, text: p.text })); });
        },
        onSettingsChanged: function (k) {
            if (k === 'aspect') {
                this.applyAspect();
                this.refreshStatus();
                return;
            }
            if (!this.item)
                return;
            if (k === 'audioLang') {
                this.userPicked.audio = false;
                this.applyAudioPref();
            }
            else if (k === 'subLang') {
                this.userPicked.sub = false;
                this.applySubPref();
            }
            else if (k === 'quality')
                this.applyQualityPref();
            else if (k === 'speed')
                this.setSpeed(Settings.get('speed'));
            else if (k === 'seekStep') {
                $('pl-rew').querySelector('.ctrl-n').textContent = Settings.get('seekStep');
                $('pl-fwd').querySelector('.ctrl-n').textContent = Settings.get('seekStep');
            }
        },
        _lastSave: 0,
        saveProgress: function (force) {
            if (!this.item || !this.item.id)
                return;
            var v = this.video;
            if (!v)
                return;
            var pos = v.currentTime;
            var dur = v.duration;
            if (!isFinite(pos) || pos < 1)
                return;
            var now = Date.now();
            if (!force && now - this._lastSave < 5000)
                return;
            this._lastSave = now;
            // Save rich Continue Watching / Finished state
            var hasDur = isFinite(dur) && dur > 0;
            var remainingSec = hasDur ? Math.max(0, dur - pos) : 0;
            var remainingMin = Math.ceil(remainingSec / 60);
            var pct = hasDur ? Math.min(100, Math.round((pos / dur) * 100)) : 0;
            var isFinished = (typeof NM.storage.isProgressFinished === 'function')
                ? NM.storage.isProgressFinished(pos, dur)
                : (hasDur && (remainingSec <= 15 || (pos / dur) >= 0.95 || (dur >= 300 && pos >= 30 && remainingMin <= 4)));
            NM.storage.setProgress(this.item.id, pos, dur, isFinished);
            if (!isFinished) {
                if (this.item._series)
                    NM.storage.setProgress(this.item._series, pos, dur);
                if (this.item.seriesId)
                    NM.storage.setProgress(this.item.seriesId, pos, dur);
            }
            if (isFinished) {
                var finOtt = (this.item && (this.item._ott || this.item.ott)) || (typeof NM.storage.getOtt === 'function' ? NM.storage.getOtt() : 'nf');
                if (typeof NM.storage.removeContinueWatchingItem === 'function') {
                    NM.storage.removeContinueWatchingItem(this.item.id, finOtt);
                }
                if (this._advancedItemId !== String(this.item.id)) {
                    this._advancedItemId = String(this.item.id);
                    advanceToNextEpisode(this.item, false);
                }
                return;
            }
            if (pos >= 10 && typeof NM !== 'undefined' && NM.storage && typeof NM.storage.saveContinueWatchingItem === 'function') {
                var isSeries = (this.item.type === 'series' || !!this.item._series || (this.item._season != null && this.item._episode != null)) && this.item.type !== 'movie' && !this.item.isMovie;
                var sObj = this.item._seriesObj || {};
                var sTitle = sObj.title || (isSeries ? (this.item.title || '').split(' — ')[0] : this.item.title);
                var sNum = isSeries ? (this.item._season || 1) : null;
                var eNum = isSeries ? (this.item._episode || 1) : null;
                var epTitle = isSeries ? (this.item._epTitle || ('Episode ' + eNum)) : '';
                var subTitle = isSeries
                    ? ('S' + sNum + ':E' + eNum + (this.item._epTitle ? ' · ' + this.item._epTitle : ''))
                    : ((this.item.year ? String(this.item.year) + ' • ' : '') + 'MOVIE');
                var curOtt = (typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf') || 'nf';
                var recordOtt = sObj._ott || this.item._ott || (typeof NM !== 'undefined' && NM.detectOttFromId ? NM.detectOttFromId(this.item.id, curOtt) : curOtt);
                var record = {
                    id: String(this.item.id),
                    seriesId: isSeries ? (this.item._series || sObj.id || null) : null,
                    seriesTitle: isSeries ? sTitle : '',
                    title: sTitle,
                    subTitle: subTitle,
                    episodeTitle: epTitle,
                    season: sNum,
                    episode: eNum,
                    image: this.item._epImage || this.item.image || this.item.backdrop,
                    backdrop: sObj.backdrop || this.item.backdrop || this.item.image,
                    description: this.item._epDesc || this.item.description || sObj.description || '',
                    pos: Math.round(pos),
                    dur: hasDur ? Math.round(dur) : 0,
                    pct: pct,
                    remainingMin: remainingMin,
                    type: isSeries ? 'series' : 'movie',
                    ott: recordOtt,
                    updatedAt: now
                };
                NM.storage.saveContinueWatchingItem(record);
                if (isSeries && (this.item._series || sObj.id) && typeof NM.storage.setSeriesSeason === 'function') {
                    var ssKey = recordOtt + ':' + (this.item._series || sObj.id) + ':' + sNum + ':' + this.item.id;
                    if (this._lastSavedSSKey !== ssKey) {
                        this._lastSavedSSKey = ssKey;
                        NM.storage.setSeriesSeason(this.item._series || sObj.id, sNum, eNum, this.item.id, recordOtt, 'watch');
                    }
                }
                if (force && !this.closing) {
                    if (typeof Home !== 'undefined' && typeof Home.refreshContinueWatching === 'function') {
                        try {
                            Home.refreshContinueWatching(false, { preserveFocus: true });
                        }
                        catch (e) { }
                    }
                    if (typeof Detail !== 'undefined' && typeof Detail.refreshContinueWatching === 'function') {
                        try {
                            Detail.refreshContinueWatching();
                        }
                        catch (e) { }
                    }
                }
            }
        }
    };
    /* ---------- In-player settings menu ---------- */
    var PlayerMenu = {
        el: $('player-menu'), page: 'root',
        onOpen: function () { this.render('root'); },
        onKey: function (key) { return moveLinearVertical(key, $('pm-list'), '.menu-item.focusable'); },
        onBack: function () {
            if (this.page !== 'root') {
                this.render('root', this.page);
                return true;
            }
            return false;
        },
        onClose: function () { if (Nav.has(Player))
            Player.armHide(); },
        render: function (page, focusKey) {
            var _this = this;
            this.page = page;
            var title = 'Playback Settings', items = [];
            var back = function (key) { return _this.render('root', key); };
            if (page === 'root') {
                items = [
                    { key: 'quality', label: 'Video Quality', val: Player.qualityLabel() },
                    { key: 'audio', label: 'Audio', val: Player.audioLabel() },
                    { key: 'subs', label: 'Subtitles', val: Player.subLabel() },
                    { key: 'aspect', label: 'Picture Aspect', val: Player.aspectLabel() },
                    { key: 'speed', label: 'Playback Speed', val: Player.speed + 'x' },
                    { key: 'style', label: 'Subtitle Style', val: '›' },
                    { key: 'app', label: 'App Settings', val: '›' }
                ];
                items.forEach(function (it) {
                    it.onSelect = function () {
                        if (it.key === 'style')
                            Nav.push(SubDrawer);
                        else if (it.key === 'app')
                            Nav.push(SettingsModal);
                        else
                            _this.render(it.key);
                    };
                });
            }
            else if (page === 'quality') {
                title = 'Video Quality';
                items = Player.qualityOptions().map(function (o) { return ({
                    label: o.label,
                    checked: o.checked,
                    onSelect: function () {
                        Player.setQuality(o.index);
                        UI.toast('Quality: ' + o.label.split(' ')[0]);
                        _this.render('quality');
                    }
                }); });
            }
            else if (page === 'audio') {
                title = 'Audio';
                var tracks = Player.audioTracks();
                if (tracks.length <= 1 && Player.item && Array.isArray(Player.item._langVariants) && Player.item._langVariants.length > 1) {
                    items = Player.item._langVariants.map(function (v) { return ({
                        label: v.langLabel,
                        checked: String(v.id) === String(Player.item.id),
                        onSelect: function () {
                            Nav.close(_this);
                            Player.switchLanguageVariant(v);
                        }
                    }); });
                }
                else {
                    var cur_2 = Player.currentAudio();
                    items = tracks.map(function (t) { return ({
                        label: t.label, checked: t.index === cur_2,
                        onSelect: function () { Player.userPicked.audio = true; Player.setAudio(t.index); Player.refreshStatus(); back('audio'); }
                    }); });
                }
            }
            else if (page === 'subs') {
                title = 'Subtitles';
                items = [{ label: 'Off', checked: !Player.subSel, onSelect: function () { Player.userPicked.sub = true; Player.setSub(null); back('subs'); } }]
                    .concat(Player.subTracks().map(function (t) { return ({
                    label: t.label, checked: Player.sameSub(Player.subSel, t),
                    onSelect: function () { Player.userPicked.sub = true; Player.setSub(t); back('subs'); }
                }); }));
            }
            else if (page === 'speed') {
                title = 'Playback Speed';
                items = SPEEDS.map(function (s) { return ({ label: s === 1 ? '1x (Normal)' : s + 'x', checked: Player.speed === s, onSelect: function () { Player.setSpeed(s); back('speed'); } }); });
            }
            else if (page === 'aspect') {
                title = 'Picture Aspect';
                var curAsp_1 = Settings.get('aspect') || 'contain';
                items = ASPECT_MODES.map(function (a) { return ({ label: a.l, checked: curAsp_1 === a.v, onSelect: function () { Settings.set('aspect', a.v); back('aspect'); } }); });
            }
            if (!items.length)
                items = [{ label: 'Not available for this stream', disabled: true }];
            $('pm-title').textContent = title;
            var box = $('pm-list');
            box.textContent = '';
            var focusEl = null;
            items.forEach(function (it) {
                var el = h('div', { class: 'menu-item' + (it.disabled ? ' disabled' : ' focusable') }, [
                    h('span', { class: 'check', html: it.checked ? icon('check') : '' }),
                    h('span', { text: it.label }),
                    it.val != null ? h('span', { class: 'val', text: it.val }) : null
                ]);
                if (!it.disabled)
                    el.addEventListener('click', it.onSelect);
                box.appendChild(el);
                if ((focusKey && it.key === focusKey) || (!focusKey && it.checked))
                    focusEl = el;
            });
            $('pm-scroll').scrollTop = 0;
            Nav.focus(focusEl || Nav.first(this.el) || box.firstChild);
            staggerMenuList(box, '.menu-item', 8, 36, 40);
        }
    };
    /* =====================================================================
     * OTT Provider Selector Modal
     * ===================================================================== */
    /* =====================================================================
     * Season Selection Modal
     * ===================================================================== */
    var SeasonModal = {
        el: $('season-modal'),
        open: function () {
            this.render();
            Nav.push(this);
        },
        onBack: function () {
            Nav.close(this);
            return true;
        },
        onKey: function (key) {
            if (key === 'BACK') {
                Nav.close(this);
                return true;
            }
            if (key === 'UP' || key === 'DOWN') {
                var box = $('season-list');
                var items = (this._items && this._items.length && (!box || box.contains(this._items[0])))
                    ? this._items
                    : Array.prototype.slice.call(box.querySelectorAll('.season-item.focusable'));
                if (!items.length)
                    return false;
                var curIdx = items.indexOf(Nav.focused);
                var nextIdx = curIdx;
                if (key === 'DOWN') {
                    nextIdx = curIdx < items.length - 1 ? curIdx + 1 : curIdx;
                }
                else {
                    nextIdx = curIdx > 0 ? curIdx - 1 : 0;
                }
                if (nextIdx !== curIdx && items[nextIdx]) {
                    Nav.focus(items[nextIdx]);
                    try {
                        items[nextIdx].scrollIntoView({ block: 'nearest', behavior: 'auto' });
                    }
                    catch (e) { }
                    return true;
                }
                return true;
            }
            if (key === 'ENTER') {
                if (Nav.focused && Nav.focused.classList.contains('season-item')) {
                    Nav.focused.click();
                    return true;
                }
            }
            return false;
        },
        render: function () {
            var box = $('season-list');
            box.textContent = '';
            var seasons = (Detail.item && Detail.item.seasons) || [];
            var current = Detail.season || 0;
            var seasonFrag = document.createDocumentFragment();
            var cachedItems = [];
            seasons.forEach(function (s, idx) {
                var active = current === idx;
                var el = h('div', { class: 'season-item focusable' + (active ? ' active' : ''), 'data-idx': String(idx) }, [
                    h('span', { class: 'season-name', text: s.title || ('Season ' + (s.season || (idx + 1))) }),
                    h('span', { class: 'season-check', html: active ? icon('check') : '' })
                ]);
                el.addEventListener('click', function () {
                    Nav.close(SeasonModal);
                    Detail.selectSeason(idx, { focusEpisodes: true });
                });
                cachedItems.push(el);
                seasonFrag.appendChild(el);
            });
            if (!seasons.length) {
                seasonFrag.appendChild(h('div', { class: 'season-item', text: 'No seasons available' }));
            }
            this._items = cachedItems;
            box.appendChild(seasonFrag);
            var focusTarget = box.children[current] || Nav.first(this.el);
            if (focusTarget) {
                Nav.focus(focusTarget);
                setTimeout(function () {
                    try {
                        focusTarget.scrollIntoView({ block: 'nearest', behavior: 'auto' });
                    }
                    catch (e) { }
                }, 40);
            }
            staggerMenuList(box, '.season-item', 8, 36, 40);
        }
    };
    var OttModal = {
        el: $('ott-modal'), providers: [], _ottSeq: 0, _startupMode: false, _openingStartup: false, _openedAt: 0, _deferredRenderT: null,
        onKey: function (key) { return moveLinearVertical(key, $('ott-list'), '.ott-item.focusable'); },
        openStartup: function () {
            ensureLayerInit(this);
            clearTimeout(this._deferredRenderT);
            this._startupMode = true;
            this._openingStartup = true;
            this._openedAt = Date.now();
            this.providers = dedupeProviderList(NM.DEFAULT_PROVIDERS);
            Nav.push(this);
            this.render();
            this._openingStartup = false;
            var self = this;
            var seq = ++this._ottSeq;
            NM.ott().then(function (list) {
                if (seq !== self._ottSeq || !Nav.has(self) || !self._startupMode)
                    return;
                var next = dedupeProviderList(Array.isArray(list) && list.length ? list : NM.DEFAULT_PROVIDERS);
                var curKeys = (self.providers || []).map(function (x) { return canonicalOttId(x.id || x.name) + ':' + (x.name || ''); }).join('|');
                var nextKeys = next.map(function (x) { return canonicalOttId(x.id || x.name) + ':' + (x.name || ''); }).join('|');
                if (curKeys !== nextKeys) {
                    self.providers = next;
                    var elapsed = Date.now() - self._openedAt;
                    if (elapsed >= 650) {
                        self.render();
                    }
                    else {
                        clearTimeout(self._deferredRenderT);
                        self._deferredRenderT = setTimeout(function () {
                            if (seq === self._ottSeq && Nav.has(self) && self._startupMode)
                                self.render();
                        }, 650 - elapsed);
                    }
                }
            }).catch(function () { });
        },
        onOpen: function () {
            if (this._openingStartup)
                return;
            this._startupMode = false;
            this.load();
        },
        onClose: function () {
            this._ottSeq++;
            clearTimeout(this._deferredRenderT);
            var wasSelecting = !!this._selecting;
            if (!wasSelecting)
                UI.loading(false);
            var skipRender = this._selecting || this._returningToProfiles;
            this._selecting = false;
            this._returningToProfiles = false;
            if (!skipRender && typeof Home !== 'undefined' && Home._suppressEmptyState) {
                Home._suppressEmptyState = false;
                if (!Home.items || !Home.items.length)
                    Home.render();
            }
        },
        onBack: function () {
            if (this._startupMode) {
                this._startupMode = false;
                this._returningToProfiles = true;
                Nav.close(this);
                Profiles.open(true);
                return true;
            }
            return false;
        },
        load: function () {
            var self = this;
            var seq = ++this._ottSeq;
            UI.loading(true, 'Loading providers…');
            NM.ott().then(function (list) {
                if (seq !== self._ottSeq || !Nav.has(self))
                    return;
                UI.loading(false);
                self.providers = dedupeProviderList(Array.isArray(list) && list.length ? list : NM.DEFAULT_PROVIDERS);
                self.render();
            }).catch(function (e) {
                if (seq !== self._ottSeq || !Nav.has(self))
                    return;
                UI.loading(false);
                self.providers = dedupeProviderList(NM.DEFAULT_PROVIDERS);
                self.render();
                UI.toast('Using default providers: ' + e.message);
            });
        },
        selectProvider: function (id, name) {
            var canonId = canonicalOttId(id);
            var pm = getProviderMeta(canonId);
            var label = name || pm.name;
            this._startupMode = false;
            this._selecting = true;
            NM.storage.setOtt(canonId);
            if (typeof App !== 'undefined' && typeof App.applyProviderTheme === 'function')
                App.applyProviderTheme(canonId);
            Home.refreshHeader();
            Home._lastCwFingerprint = null;
            Home._switchingProvider = true;
            Api._lastCatalogRaw = null;
            Detail._suggestCache = {};
            if (Nav.has(Detail))
                Nav.close(Detail);
            else
                Nav.close(OttModal);
            this._selecting = false;
            UI.loading(true, 'Loading ' + label + '…', canonId);
            var ready = (typeof App !== 'undefined' && typeof App.ensureReady === 'function') ? App.ensureReady() : Promise.resolve();
            return ready.then(function () {
                return Home.load({ entrance: true, ottId: canonId });
            }).catch(function (e) {
                UI.loading(false);
                UI.toast('Connection error: ' + (e && e.message ? e.message : 'Check internet connection'), 'error');
            });
        },
        render: function () {
            var self = this;
            var box = $('ott-list');
            box.textContent = '';
            var list = dedupeProviderList(this.providers);
            this.providers = list;
            var current = canonicalOttId(NM.storage.getOtt());
            var focusEl = null;
            var ottFrag = document.createDocumentFragment();
            list.forEach(function (p) {
                var id = canonicalOttId(p.id || p.name);
                var pm = getProviderMeta(id);
                var name = p.name || pm.name;
                var active = current === id;
                var iconSrc = pm.icon || p.logo || '';
                var el = h('div', { class: 'ott-item focusable' + (active ? ' active' : '') }, [
                    iconSrc ? h('img', { class: 'ott-logo', src: iconSrc, alt: name }) : null,
                    h('span', { class: 'ott-name', text: name }),
                    h('span', { class: 'ott-check', html: active ? icon('check') : '' })
                ]);
                el.addEventListener('click', function () { self.selectProvider(id, name); });
                ottFrag.appendChild(el);
                if (active)
                    focusEl = el;
            });
            if (!list.length) {
                ottFrag.appendChild(h('div', { class: 'ott-item', text: 'No providers available' }));
            }
            box.appendChild(ottFrag);
            var ottScroll = $('ott-scroll');
            if (ottScroll && ottScroll.classList)
                ottScroll.classList.toggle('has-scroll', list.length > 6);
            Nav.focus(focusEl || Nav.first(this.el));
            staggerMenuList(box, '.ott-item', 6, 42, 30);
        }
    };
    /* =====================================================================
     * OTP Screen — 6-digit verification (NetMirror auth flow)
     * ===================================================================== */
    var OtpScreen = {
        el: $('otp'), full: true, _verifying: false,
        init: function () {
            this._inited = true;
            if (!this.el)
                return;
            renderBrandLogo($('otp-logo'));
            var input = $('otp-input');
            $('otp-osk').appendChild(NumericKeyboard(input));
            var btnQuick = $('otp-quick');
            if (btnQuick) {
                btnQuick.addEventListener('click', function () {
                    if (OtpScreen._verifying)
                        return;
                    $('otp-input').value = '111111';
                    OtpScreen.verify();
                });
            }
            $('otp-verify').addEventListener('click', function () { OtpScreen.verify(); });
            $('otp-retry').addEventListener('click', function () {
                $('otp-input').value = '';
                $('otp-status').textContent = '';
                $('otp-status').className = 'otp-status';
                Nav.focus($('otp-input'));
            });
            input._onSubmit = function () { OtpScreen.verify(); };
        },
        open: function (data) {
            ensureLayerInit(this);
            if (!this.el)
                return;
            if (typeof App !== 'undefined' && App._introActive)
                App.finishIntro(true);
            UI.loading(false);
            $('otp-input').value = '';
            $('otp-status').textContent = '';
            $('otp-status').className = 'otp-status';
            var pubBox = $('otp-pub');
            if (pubBox) {
                pubBox.textContent = '';
                var qrUrl = 'https://tv.imgcdn.kim/otp2.jpg';
                var rawImg = (data && data.pub_msg_img) || NM.storage.get('pub_msg_img');
                if (rawImg) {
                    try {
                        var parsedImg = typeof rawImg === 'string' ? JSON.parse(rawImg) : rawImg;
                        if (parsedImg && parsedImg.img)
                            qrUrl = parsedImg.img;
                    }
                    catch (e) { }
                }
                var proxiedQr = typeof NM !== 'undefined' && typeof NM.proxyMediaUrl === 'function' ? NM.proxyMediaUrl(qrUrl) : qrUrl;
                pubBox.appendChild(h('div', { class: 'pub-text', text: 'Scan with your phone or visit NetMirror to get your 6-digit OTP code:' }));
                pubBox.appendChild(h('img', { src: proxiedQr, alt: 'Scan QR for OTP' }));
            }
            Nav.push(this, $('otp-input'));
        },
        onBack: function () {
            Nav.close(OtpScreen);
            return true;
        },
        verify: function () {
            if (this._verifying)
                return;
            var code = ($('otp-input').value || '').trim();
            if (code.length !== 6 || !/^\d{6}$/.test(code)) {
                $('otp-status').textContent = 'Please enter a 6-digit numeric code';
                $('otp-status').className = 'otp-status error';
                return;
            }
            this._verifying = true;
            $('otp-status').textContent = 'Verifying with server…';
            $('otp-status').className = 'otp-status';
            $('otp-verify').classList.add('disabled');
            if ($('otp-quick'))
                $('otp-quick').classList.add('disabled');
            function releaseLock() {
                OtpScreen._verifying = false;
                $('otp-verify').classList.remove('disabled');
                if ($('otp-quick'))
                    $('otp-quick').classList.remove('disabled');
            }
            NM.otp(code).then(function (data) {
                releaseLock();
                if (data && data.status === 'ok') {
                    $('otp-status').textContent = 'Verification Successful! Loading content…';
                    $('otp-status').className = 'otp-status success';
                    setTimeout(function () {
                        Nav.close(OtpScreen);
                        Home.load({ entrance: true });
                    }, 1200);
                }
                else {
                    var msg = (data && data.error_msg) || 'Invalid OTP code. Please check and try again.';
                    $('otp-status').textContent = msg;
                    $('otp-status').className = 'otp-status error';
                    if (typeof DebugDrawer !== 'undefined')
                        DebugDrawer.show(true);
                }
            }).catch(function (e) {
                releaseLock();
                $('otp-status').textContent = 'Error: ' + e.message;
                $('otp-status').className = 'otp-status error';
                if (typeof DebugDrawer !== 'undefined')
                    DebugDrawer.show(true);
            });
        }
    };
    /* =====================================================================
     * DebugDrawer — On-Screen Live Diagnostics for Samsung Tizen TV
     * ===================================================================== */
    /* =====================================================================
     * ProxyModal — Proxy & Network Settings Modal
     * ===================================================================== */
    function parseHttpProxyUrl(raw) {
        var s = String(raw || '').trim();
        if (!s || /\s/.test(s))
            return null;
        if (typeof URL === 'function') {
            try {
                var u = new URL(s);
                if ((u.protocol === 'http:' || u.protocol === 'https:') && u.hostname) {
                    if (u.port) {
                        var pn = parseInt(u.port, 10);
                        if (!isFinite(pn) || pn < 1 || pn > 65535)
                            return null;
                    }
                    return { protocol: u.protocol, hostname: u.hostname, port: u.port || '', normalized: s.replace(/\/+$/, '') };
                }
                return null;
            }
            catch (e) {
                // Fall through only when URL constructor itself is unsupported (e.g. legacy webkitURL)
                if (!(e instanceof TypeError) || /Invalid URL/i.test(e.message || ''))
                    return null;
            }
        }
        var m = /^((https?):)\/\/((?:\[[0-9a-fA-F:]+\])|(?:[^\/:?#\s@\[\]]+))(?::(\d+))?(?:[\/?#].*)?$/.exec(s);
        if (!m)
            return null;
        var host = m[3];
        if (host.charAt(0) === '[') {
            if (!/^\[[0-9a-fA-F:]+:[0-9a-fA-F:]*\]$/.test(host))
                return null;
        }
        else {
            if (!host || !/[a-zA-Z0-9-]/.test(host) || host.charAt(0) === '.' || host.charAt(host.length - 1) === '.')
                return null;
        }
        if (m[4] !== undefined) {
            var portNum = parseInt(m[4], 10);
            if (!isFinite(portNum) || portNum < 1 || portNum > 65535)
                return null;
        }
        return { protocol: m[1].toLowerCase(), hostname: host, port: m[4] || '', normalized: s.replace(/\/+$/, '') };
    }
    var ProxyModal = {
        el: null,
        keepZ: true,
        init: function () {
            this._inited = true;
            this.el = $('proxy-modal');
            if (!this.el)
                return;
            var self = this;
            var input = $('proxy-input');
            if (input && $('proxy-osk')) {
                $('proxy-osk').appendChild(Keyboard(input, { symbols: true }));
            }
            var btnSave = $('proxy-save-btn');
            if (btnSave)
                btnSave.addEventListener('click', function () { self.save(); });
            var btnAuto = $('proxy-autodetect-btn');
            if (btnAuto)
                btnAuto.addEventListener('click', function () { self.autoDetect(); });
            var btnDef = $('proxy-default-btn');
            if (btnDef)
                btnDef.addEventListener('click', function () {
                    if (input)
                        input.value = 'http://127.0.0.1:8787';
                    self.save();
                });
            var btnDirect = $('proxy-direct-btn');
            if (btnDirect)
                btnDirect.addEventListener('click', function () {
                    if (input)
                        input.value = '';
                    if (typeof NM !== 'undefined') {
                        NM.setProxyUrl('', true);
                    }
                    self.updateStatus();
                    UI.toast('Switched to Direct (No Proxy)');
                });
            var btnClose = $('proxy-close-btn');
            if (btnClose)
                btnClose.addEventListener('click', function () { self.close(); });
        },
        open: function () {
            ensureLayerInit(this);
            if (!this.el)
                return;
            var cur = (typeof NM !== 'undefined' && NM.getProxyUrl && NM.getProxyUrl()) || (NM.storage && NM.storage.get('proxy_url')) || '';
            var input = $('proxy-input');
            if (input)
                input.value = cur;
            this.updateStatus();
            Nav.push(this, $('proxy-save-btn') || input);
        },
        close: function () {
            this._statusSeq = (this._statusSeq || 0) + 1;
            Nav.close(this);
        },
        onBack: function () {
            this.close();
            return true;
        },
        updateStatus: function () {
            var cur = (typeof NM !== 'undefined' && NM.getProxyUrl && NM.getProxyUrl()) || '';
            var card = $('proxy-status-card');
            var title = $('proxy-status-title');
            var detail = $('proxy-status-detail');
            if (!card || !title || !detail)
                return;
            var seq = ++this._statusSeq;
            var self = this;
            if (cur) {
                title.textContent = 'Active: ' + cur;
                title.style.color = '#46d369';
                detail.textContent = 'Testing connection to proxy server…';
                card.style.borderLeftColor = '#46d369';
                var t0 = Date.now();
                var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
                var tm = ctrl ? setTimeout(function () { ctrl.abort(); }, 4000) : null;
                fetch(cur + '/proxy/health', Object.assign({ method: 'GET' }, ctrl ? { signal: ctrl.signal } : {}))
                    .then(function (r) {
                    if (tm)
                        clearTimeout(tm);
                    if (seq !== self._statusSeq)
                        return;
                    var latency = Date.now() - t0;
                    if (r.ok) {
                        return r.json().then(function (data) {
                            if (seq !== self._statusSeq)
                                return;
                            var sName = (data && data.service) || 'Node Proxy';
                            var sPort = (data && data.port) || '';
                            detail.textContent = 'Operational: ' + sName + (sPort ? ' on port ' + sPort : '') + ' (latency ' + latency + 'ms)';
                        }).catch(function () {
                            if (seq === self._statusSeq)
                                detail.textContent = 'Connected (HTTP ' + r.status + ', ' + latency + 'ms)';
                        });
                    }
                    else {
                        detail.textContent = 'Server responded with HTTP ' + r.status + ' (' + latency + 'ms)';
                    }
                })
                    .catch(function (e) {
                    if (tm)
                        clearTimeout(tm);
                    if (seq !== self._statusSeq)
                        return;
                    title.textContent = 'Unreachable: ' + cur;
                    title.style.color = '#ffa00a';
                    card.style.borderLeftColor = '#ffa00a';
                    detail.textContent = 'Could not connect: ' + (e ? e.message : 'Connection refused') + '. Verify that the service is running.';
                });
            }
            else {
                title.textContent = 'Active: Direct (No Proxy)';
                title.style.color = '#e50914';
                card.style.borderLeftColor = '#e50914';
                detail.textContent = 'WebKit direct connection. Notice: Cross-origin API calls on Samsung TV may fail without a proxy.';
            }
        },
        save: function () {
            var input = $('proxy-input');
            var val = (input ? input.value : '').trim().replace(/\/+$/, '');
            if (val && !/^https?:\/\//i.test(val))
                val = 'http://' + val;
            if (val) {
                var parsedUrl = parseHttpProxyUrl(val);
                if (!parsedUrl) {
                    UI.toast('Invalid proxy URL (use e.g. http://192.168.1.50:8787)', 'error');
                    return;
                }
            }
            if (input)
                input.value = val;
            if (typeof NM !== 'undefined') {
                NM.setProxyUrl(val, true);
            }
            this.updateStatus();
            UI.toast(val ? ('Proxy saved: ' + val) : 'Direct mode saved');
            if (val) {
                UI.loading(true, 'Connecting via proxy…');
                NM.resolve()
                    .then(function () { return Home.load(); })
                    .then(function () {
                    UI.loading(false);
                    ProxyModal.close();
                })
                    .catch(function (err) {
                    UI.loading(false);
                    UI.toast('Connection error: ' + (err ? err.message : 'Failed'));
                });
            }
        },
        autoDetect: function () {
            var self = this;
            UI.loading(true, 'Detecting proxy on TV / network…');
            if (typeof NM !== 'undefined' && NM.detectProxy) {
                NM.detectProxy(4).then(function (found) {
                    UI.loading(false);
                    if (found) {
                        var input = $('proxy-input');
                        if (input)
                            input.value = found;
                        self.updateStatus();
                        UI.toast('Proxy found: ' + found);
                        NM.resolve().then(function () { return Home.load(); }).catch(function () { });
                    }
                    else {
                        self.updateStatus();
                        UI.toast('No proxy service responded on ports 8787/8100/8101/8788/8999.', 'warn');
                    }
                }).catch(function (e) {
                    UI.loading(false);
                    UI.toast('Detection error: ' + (e ? e.message : 'Failed'), 'error');
                });
            }
        }
    };
    var DebugDrawer = {
        el: null,
        visible: false,
        keepZ: true,
        init: function () {
            this._inited = true;
            this.el = $('debug-drawer');
            if (!this.el)
                return;
            var self = this;
            var btnCopy = $('dbg-copy');
            if (btnCopy)
                btnCopy.addEventListener('click', function () { self.copyDebug(); });
            var btnToggle = $('dbg-toggle');
            if (btnToggle)
                btnToggle.addEventListener('click', function () { self.toggleBody(); });
            var btnReload = $('dbg-reload');
            if (btnReload)
                btnReload.addEventListener('click', function () { location.reload(); });
            var btnClose = $('dbg-close');
            if (btnClose)
                btnClose.addEventListener('click', function () { self.close(); });
            var btnProxy = $('dbg-proxy-btn');
            if (btnProxy)
                btnProxy.addEventListener('click', function () { ProxyModal.open(); });
            NM.onDebugUpdate = function () { if (self.visible)
                self.render(); };
        },
        open: function () {
            ensureLayerInit(this);
            this.visible = true;
            if (this.el) {
                this.el.classList.remove('hidden');
                this.render();
            }
            if (!Nav.has(this)) {
                Nav.push(this, $('dbg-close'));
            }
            else {
                Nav.focus($('dbg-close'));
            }
        },
        close: function () {
            this.visible = false;
            if (this.el)
                this.el.classList.add('hidden');
            if (Nav.has(this)) {
                Nav.close(this);
            }
        },
        onClose: function () {
            this.visible = false;
            if (this.el)
                this.el.classList.add('hidden');
        },
        show: function (val) {
            if (val)
                this.open();
            else
                this.close();
        },
        toggle: function () {
            if (this.visible)
                this.close();
            else
                this.open();
        },
        onBack: function () {
            this.close();
            return true; // Return/Back on TV remote closes debug drawer
        },
        onKey: function (key) {
            var body = $('dbg-body');
            if (!body || body.classList.contains('hidden'))
                return false;
            if (key === 'DOWN') {
                body.scrollTop += 140;
                return true;
            }
            else if (key === 'UP') {
                if (body.scrollTop > 10) {
                    body.scrollTop = Math.max(0, body.scrollTop - 140);
                    return true;
                }
                return false; // let UP move focus to action buttons
            }
            return false;
        },
        copyDebug: function () {
            var prx = (typeof NM !== 'undefined' && NM.getProxyUrl && NM.getProxyUrl()) || 'http://127.0.0.1:8787';
            var txt = (typeof NM !== 'undefined' && NM.exportDebugLog && NM.exportDebugLog()) || '';
            if (!txt) {
                var info = (typeof NM !== 'undefined' && NM.getDebugInfo) ? NM.getDebugInfo() : {};
                txt = '=== NETMIRROR TV DIAGNOSTICS ===\n' +
                    'API: ' + (info.apiUrl || 'Unresolved') + '\n' +
                    'OTT: ' + (info.ott || 'None') + '\n' +
                    'Token: ' + (info.usertoken || 'Missing') + '\n' +
                    'Proxy: ' + (info.proxyUrl || 'Direct') + '\n';
            }
            if (typeof TvDevice !== 'undefined') {
                var devSum = TvDevice.summaryText();
                var devInf = TvDevice.ensure();
                txt += '\n=== DEVICE & CAPABILITIES ===\n' +
                    'Model: ' + devSum.model + '\n' +
                    'Engine: ' + devSum.engine + '\n' +
                    'Firmware: ' + devSum.firmware + '\n' +
                    'Network: ' + devSum.connection + '\n' +
                    'Codecs: ' + devSum.codecs + '\n' +
                    'UserAgent: ' + (devInf.ua || '') + '\n';
            }
            // 1. Copy to clipboard
            var copied = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(txt);
                    copied = true;
                }
            }
            catch (e) { }
            if (!copied) {
                try {
                    var ta = document.createElement('textarea');
                    ta.value = txt;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    copied = document.execCommand('copy');
                    document.body.removeChild(ta);
                }
                catch (e2) { }
            }
            // 2. Sync to proxy so PC/phone can view live
            if (typeof NM !== 'undefined' && NM.syncDebugToProxy) {
                NM.syncDebugToProxy();
            }
            // 3. Show selectable overlay on TV screen
            this.showCopyOverlay(txt, prx);
            UI.toast('Debug copied! Also available at ' + prx + '/proxy/debug');
        },
        showCopyOverlay: function (txt, prx) {
            var modal = $('dbg-copy-modal');
            if (!modal)
                return;
            var ta = $('dbg-copy-textarea');
            if (ta)
                ta.value = txt;
            var hint = $('dbg-copy-hint');
            if (hint)
                hint.textContent = 'Copied to clipboard. You can also view/copy on PC/phone at: ' + prx + '/proxy/debug';
            if (!this._copyLayer) {
                this._copyLayer = {
                    el: modal,
                    keepZ: true,
                    onBack: function () {
                        modal.classList.add('hidden');
                        return false;
                    },
                    onClose: function () {
                        modal.classList.add('hidden');
                    }
                };
                var closeBtn = $('dbg-copy-close');
                if (closeBtn) {
                    var self = this;
                    closeBtn.onclick = function () {
                        modal.classList.add('hidden');
                        Nav.close(self._copyLayer);
                    };
                }
            }
            modal.classList.remove('hidden');
            Nav.push(this._copyLayer, $('dbg-copy-close'));
        },
        toggleBody: function () {
            var b = $('dbg-body');
            if (b)
                b.classList.toggle('hidden');
        },
        render: function () {
            var info = NM.getDebugInfo ? NM.getDebugInfo() : {};
            var apiEl = $('dbg-api');
            if (apiEl)
                apiEl.textContent = 'API: ' + (info.apiUrl || 'Unresolved');
            var ottEl = $('dbg-ott');
            if (ottEl)
                ottEl.textContent = 'OTT: ' + (info.ott || 'None');
            var tokEl = $('dbg-token');
            if (tokEl)
                tokEl.textContent = 'TOKEN: ' + (info.usertoken || 'Missing');
            var prxEl = $('dbg-proxy');
            if (prxEl)
                prxEl.textContent = 'PROXY: ' + (info.proxyUrl || 'Direct WebKit');
            if (typeof TvDevice !== 'undefined')
                TvDevice.updateBadges();
            var logsEl = $('dbg-logs');
            if (logsEl && info.calls) {
                logsEl.textContent = info.calls.map(function (c) {
                    return '[' + c.time + '] ' + c.name.toUpperCase() + ' (HTTP ' + c.status + ')' +
                        (c.resStatus ? (' status="' + c.resStatus + '"') : '') +
                        (c.keys && c.keys.length ? (' keys=[' + c.keys.join(',') + ']') : '') +
                        (c.error ? (' ERROR: ' + c.error) : '') +
                        '\n  URL: ' + c.url +
                        (c.snippet ? ('\n  Snippet: ' + c.snippet) : '');
                }).join('\n\n');
            }
        }
    };
    /* =====================================================================
     * App shell — keys, startup
     * ===================================================================== */
    var KEYMAP = {
        37: 'LEFT', 38: 'UP', 39: 'RIGHT', 40: 'DOWN', 13: 'ENTER', 32: 'SPACE', 48: 'DEBUG', 100: 'DEBUG', 10107: 'DEBUG',
        10009: 'BACK', 8: 'BACK', 27: 'BACK', // Tizen Return; Backspace/Esc for browser testing
        415: 'PLAY', 19: 'PAUSE', 10252: 'PLAYPAUSE', 413: 'STOP', 417: 'FF', 412: 'RW',
        403: 'RED', 404: 'GREEN', 405: 'YELLOW', 406: 'BLUE'
    };
    var IME_DONE = 65376, IME_CANCEL = 65385;
    var App = {
        _readyPromise: null,
        _introActive: false,
        _introT1: null,
        _introT2: null,
        _warmedUp: false,
        _warmupT: null,
        schedulePostIntroWarmup: function () {
            if (this._warmedUp)
                return;
            this._warmedUp = true;
            clearTimeout(this._warmupT);
            setTimeout(function () {
                if (typeof TvDevice !== 'undefined' && typeof TvDevice.initDeep === 'function') {
                    TvDevice.initDeep();
                }
                if (typeof TvDevice !== 'undefined' && TvDevice.info && TvDevice.info.isCobaltSpoof) {
                    setTimeout(function () {
                        UI.toast('Legacy Cobalt User-Agent detected — use "User-Agent based on Device" in TizenBrew', 'error');
                    }, 900);
                }
                preloadProviderIcons();
                if (typeof App !== 'undefined' && typeof App.ensureReady === 'function') {
                    App.ensureReady().catch(function (e) {
                        console.log('Background connect warning:', e && e.message ? e.message : e);
                    });
                }
                setTimeout(function () {
                    if (typeof PROFILE_AVATARS !== 'undefined' && Array.isArray(PROFILE_AVATARS)) {
                        preloadProfileAvatars(PROFILE_AVATARS.map(function (a) { return { avatar: a.id }; }));
                    }
                }, 260);
            }, 100);
        },
        playIntro: function () {
            var intro = $('app-intro');
            if (!intro) {
                this._introActive = false;
                Profiles.open(true);
                this.schedulePostIntroWarmup();
                return;
            }
            clearTimeout(this._introT1);
            clearTimeout(this._introT2);
            cancelAnimRaf(this, '_introRaf');
            this._introActive = true;
            intro.style.display = '';
            var hadIntroCls = intro.classList.contains('playing') || intro.classList.contains('exiting');
            intro.classList.remove('exiting', 'playing');
            var self = this;
            var startIntro = function () {
                if (!intro || !self._introActive)
                    return;
                intro.classList.add('playing');
                self._introT1 = setTimeout(function () {
                    self.finishIntro(false);
                }, 540);
            };
            if (hadIntroCls) {
                scheduleAnimRaf(this, '_introRaf', startIntro);
                return;
            }
            startIntro();
        },
        finishIntro: function (immediate) {
            clearTimeout(this._introT1);
            clearTimeout(this._introT2);
            cancelAnimRaf(this, '_introRaf');
            var intro = $('app-intro');
            var wasActive = this._introActive;
            this._introActive = false;
            if (!intro || immediate) {
                if (wasActive && !Nav.has(Profiles))
                    Profiles.open(true, { animate: true });
                else if (Home && Home.el && Home.el.classList && Nav.top() === Home)
                    Home.el.classList.remove('covered');
                if (intro) {
                    intro.classList.remove('playing', 'exiting');
                    intro.style.display = 'none';
                }
                this.schedulePostIntroWarmup();
                return;
            }
            // Pre-paint & GPU-composite #profiles canvas behind #app-intro for 2 frames before revealing, then trigger Profiles entrance simultaneously with intro fade-out so ZERO black blink occurs
            if (wasActive && !Nav.has(Profiles)) {
                Profiles.open(true, { animate: true, prepOnly: true });
            }
            var self = this;
            afterTwoFrames(function () {
                if (!intro || self._introActive)
                    return;
                if (Nav.has(Profiles))
                    Profiles.playEntrance();
                intro.classList.add('exiting');
                self.schedulePostIntroWarmup();
                self._introT2 = setTimeout(function () {
                    if (!intro || self._introActive)
                        return;
                    intro.classList.remove('playing', 'exiting');
                    intro.style.display = 'none';
                }, 280);
            });
        },
        applyProviderTheme: function (ott) {
            if (typeof document === 'undefined' || !document.body || !document.body.classList)
                return 'nf';
            var id = canonicalOttId(ott);
            document.body.classList.remove('ott-nf', 'ott-pv', 'ott-hs');
            document.body.classList.add('ott-' + id);
            return id;
        },
        ensureReady: function () {
            if (!this._readyPromise) {
                this._readyPromise = NM.detectProxy(6).then(function (prx) {
                    if (prx)
                        console.log('Connected to local proxy:', prx);
                    return NM.resolve();
                }).catch(function (e) {
                    App._readyPromise = null;
                    throw e;
                });
            }
            return this._readyPromise;
        },
        exit: function () {
            try {
                if (typeof tizen !== 'undefined' && tizen.application && typeof tizen.application.getCurrentApplication === 'function') {
                    var app = tizen.application.getCurrentApplication();
                    if (app && typeof app.exit === 'function') {
                        app.exit();
                        return;
                    }
                }
            }
            catch (e) { }
            try {
                if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
                    window.parent.postMessage({ type: 'exit', action: 'exit' }, '*');
                    window.parent.postMessage({ type: 'tizenbrew:exit', action: 'exit' }, '*');
                }
            }
            catch (e2) { }
            try {
                if (typeof window !== 'undefined' && typeof window.close === 'function')
                    window.close();
            }
            catch (e3) { }
            try {
                if (typeof history !== 'undefined' && typeof history.back === 'function')
                    history.back();
            }
            catch (e4) { }
        },
        registerKeys: function () {
            try {
                if (typeof tizen !== 'undefined' && tizen.tvinputdevice && typeof tizen.tvinputdevice.registerKey === 'function') {
                    ['MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop', 'MediaFastForward', 'MediaRewind',
                        'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue']
                        .forEach(function (k) { return tizen.tvinputdevice.registerKey(k); });
                }
            }
            catch (e) { /* not on Tizen */ }
        },
        onSettingsChanged: function (k) {
            if (k.indexOf('sub') === 0)
                SubStyle.apply();
            Player.onSettingsChanged(k);
            if (Nav.has(Detail))
                Detail.updateHint();
        },
        onProfileChanged: function () {
            Home.refreshHeader();
            Home.refreshContinueWatching();
            SubStyle.apply();
            if (Nav.has(Detail)) {
                Detail.updateHint();
                Detail.refreshContinueWatching();
            }
        },
        onKeyDown: function (e) {
            var code = e.keyCode;
            var ae = document.activeElement;
            // Text input with the TV's IME open: let typing through, handle exit keys.
            if (ae && ae.tagName === 'INPUT') {
                if (code === 13 || code === IME_DONE) {
                    e.preventDefault();
                    ae.blur();
                    if (ae._onSubmit)
                        ae._onSubmit();
                    return;
                }
                if (code === IME_CANCEL || code === 10009 || code === 27) {
                    e.preventDefault();
                    ae.blur();
                    return;
                }
                if (code === 38 || code === 40) {
                    e.preventDefault();
                    ae.blur();
                    Nav.move(KEYMAP[code]);
                    return;
                }
                return;
            }
            var key = KEYMAP[code];
            if (!key)
                return;
            e.preventDefault();
            if (App._introActive) {
                if (key === 'ENTER' || key === 'SPACE' || key === 'BACK')
                    App.finishIntro(true);
                return;
            }
            Nav.noteActivity();
            // Toggle debug with '0', 'D', 'Guide', or remote 'BLUE' key
            if (key === 'DEBUG' || key === 'BLUE') {
                DebugDrawer.toggle();
                return;
            }
            // Direct close of DebugDrawer on BACK only when DebugDrawer itself is the active top layer (not beneath child modals)
            var curTop = Nav.top();
            if (DebugDrawer.visible && key === 'BACK' && (!curTop || curTop === DebugDrawer)) {
                DebugDrawer.close();
                return;
            }
            var layer = Nav.top();
            if (!layer)
                return;
            if (layer.onKey && layer.onKey(key))
                return;
            if (key === 'RED' && (layer === Home || layer === Detail)) {
                Nav.push(OttModal);
                return;
            }
            if (key === 'GREEN') {
                if (layer === Home || layer === Detail) {
                    Search.open();
                    return;
                }
                if (layer === Search) {
                    Nav.focus($('search-input'));
                    return;
                }
            }
            if (key === 'YELLOW') {
                if (layer === Detail) {
                    Detail.toggleWatchlist();
                    return;
                }
                if (layer === Home) {
                    var fCw = Nav.focused && Nav.focused.classList && Nav.focused.classList.contains('card') && Nav.focused._item;
                    if (fCw && fCw.isContinueWatching) {
                        Home.confirmRemoveContinueWatching(fCw);
                        return;
                    }
                    Profiles.open(false);
                    return;
                }
            }
            var f = Nav.focused && layer.el.contains(Nav.focused) ? Nav.focused : null;
            if ((key === 'LEFT' || key === 'RIGHT') && f && f._cycle) {
                f._cycle(key === 'LEFT' ? -1 : 1);
                return;
            }
            switch (key) {
                case 'UP':
                case 'DOWN':
                case 'LEFT':
                case 'RIGHT':
                    Nav.move(key);
                    break;
                case 'ENTER':
                    if (!f)
                        Nav.focus(Nav.first(layer.el));
                    else if (f.tagName === 'INPUT')
                        f.focus(); // opens the on-screen IME
                    else {
                        pulsePress(f);
                        f.click();
                    }
                    break;
                case 'BACK':
                    if (!(layer.onBack && layer.onBack()))
                        Nav.close(layer);
                    break;
            }
        },
        start: function () {
            Screen.fit();
            window.addEventListener('resize', function () { return Screen.fit(); });
            Store.load();
            SubStyle.apply();
            App.registerKeys();
            if (typeof TvDevice.initLight === 'function')
                TvDevice.initLight();
            else
                TvDevice.init();
            ensureLayerInit(Home);
            document.addEventListener('keydown', App.onKeyDown);
            document.addEventListener('mouseover', function (e) {
                if (App._introActive)
                    return;
                var f = e.target.closest ? e.target.closest('.focusable') : null;
                var t = Nav.top();
                if (f && t && t.el.contains(f) && f !== Nav.focused)
                    Nav.focus(f, { noScroll: true });
            });
            document.addEventListener('visibilitychange', function () {
                if (document.hidden && Player.item)
                    Player.video.pause(); // app moved to background
            });
            App.applyProviderTheme(typeof NM !== 'undefined' && NM.storage ? NM.storage.getOtt() : 'nf');
            Home.refreshHeader();
            Nav.push(Home);
            if (Home.el && Home.el.classList)
                Home.el.classList.add('covered');
            NM.onOtpRequired = function (data) { OtpScreen.open(data); };
            NM.onOtpResolved = function () { if (Nav.has(OtpScreen))
                Nav.close(OtpScreen); };
            App.playIntro();
            App._warmupT = setTimeout(function () { App.schedulePostIntroWarmup(); }, 1200);
        }
    };
    if (typeof window !== 'undefined') {
        window.Api = Api;
        window.Detail = Detail;
        window.Player = Player;
        window.Home = Home;
        window.Nav = Nav;
        window.Confirm = Confirm;
        window.App = App;
        window.Profiles = Profiles;
        window.ProfileEdit = ProfileEdit;
        window.OttModal = OttModal;
        window.OtpScreen = OtpScreen;
        window.Search = Search;
        window.DebugDrawer = DebugDrawer;
        window.Store = Store;
        window.ProxyModal = ProxyModal;
        window._nmHelpers = {
            resolutionLabel: resolutionLabel,
            resolutionScore: resolutionScore,
            parseTitleLangVariant: parseTitleLangVariant,
            consolidateLanguageVariants: consolidateLanguageVariants,
            isTamilAvailableData: isTamilAvailableData,
            imageCandidates: imageCandidates,
            RowMediaLoader: RowMediaLoader,
            TvDevice: TvDevice,
            KEYMAP: KEYMAP,
            makeCard: makeCard,
            TitleHydrator: TitleHydrator,
            ImdbService: ImdbService,
            capitalizeFirstLetter: capitalizeFirstLetter,
            dedupeProviderList: dedupeProviderList,
            canonicalOttId: canonicalOttId,
            PROFILE_AVATARS: PROFILE_AVATARS,
            UI: UI
        };
    }
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', App.start);
    else
        App.start();
})();
