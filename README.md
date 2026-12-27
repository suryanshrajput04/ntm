# NetMirror TV — TizenBrew Module

NetMirror TV client packaged for Samsung Tizen TV running **TizenBrew**.
Includes a local background Node.js proxy service that bypasses Tizen WebKit's header and CORS restrictions (`User-Agent`, `Referer`, and `file://` origin limitations).

---

## 🚀 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Samsung Tizen TV / WebKit                                  │
│  http://127.0.0.1:8787/ (or http://<PC_IP>:8787/)           │
│                                                             │
│  UI (ES5 bundle: index.html, boot.js, api.js, app.js)       │
└───────────────────────┬─────────────────────────▲───────────┘
                        │                         │
                        │ HTTP GET /proxy/api     │ Origin-scoped CORS
                        │ HTTP GET /proxy/media   │ (LAN / localhost / file://)
                        ▼                         │
┌─────────────────────────────────────────────────┴───────────┐
│  TizenBrew Background Service (service/index.js)            │
│  Node.js proxy on ports 8787 & 8788 (or PORT env, e.g. 8999)│
│                                                             │
│  • Attaches /OS.Gatu v1.0 on otp.php                        │
│  • Attaches /OS.GatuNewTV v1.0 on other endpoints           │
│  • Attaches Referer on stream requests                      │
│  • Rewrites .m3u8 playlists (including LL-HLS URI=)         │
│  • Sniffs disguised MPEG-TS packets & sets video/mp2t       │
│  • SSRF private/loopback upstream blocking & redirect guard │
│  • Persistent HTTP/HTTPS connection pooling (keep-alive)    │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│  NetMirror Backend & CDN Servers                            │
└─────────────────────────────────────────────────────────────┘
```

---

## 📺 Installation in TizenBrew (Samsung Tizen TV)

### Prerequisites
1. **TizenBrew** installed and running on your Samsung TV.
2. TV and PC connected to the same local Wi-Fi / LAN network.

### Method 1: Install Directly via TizenBrew Module Manager (from NPM)
1. Open **TizenBrew** on your Samsung TV.
2. Navigate to **Manage Modules** > **Add Module** (or **Install from NPM**).
3. Type the package name:
   ```text
   @obitosouls/tizenbrew-netmirror
   ```
4. Confirm installation. TizenBrew will fetch the package from NPM, install it to the TV's storage, launch the background proxy service (`service/index.js`), and open the UI (`web/index.html`).

---

### Method 2: Load via Local Development Server (LAN)
If you want to test live without publishing or downloading each time:
1. Navigate to the `tizenbrew-netmirror` directory and start the service:
   ```bash
   cd tizenbrew-netmirror
   npm start
   ```
2. Find your PC's local IP address (e.g. `192.168.1.100` via `ipconfig` on Windows).
3. On your Samsung TV in TizenBrew, choose **Load from URL**:
   ```text
   http://192.168.1.100:8787
   ```
4. The full NetMirror TV app will load directly with live streaming and proxying active.

---

## 🛠 Features & Security Hardening (v1.5.6)

- **v1.5.6**: Full-stack npm-only performance & caching optimization pass applied uniformly across all devices (desktop & TVs): added bounded 12MB LRU static file cache in `service.js`/`service/index.js` with precomputed weak `ETag`, `If-None-Match` `304`, `Cache-Control` (`immutable`/1y for `hls.min.js`/hashed assets, 7d images/fonts, `no-cache` mutable HTML/JS/CSS), and pre-compressed `gzip` caching (`Vary: Origin, Accept-Encoding`, cutting `app.js` 80.0% and `app.css` 82.1%); optimized `rewriteM3u8` with hoisted regexes and single-parse URL resolution (~592 ops/s on 1000-segment playlists); added positive-only 60s/256-host DNS TTL cache re-running `isBlockedIp()` on every hit plus tuned HTTP/HTTPS keep-alive agents; promoted selective blur globally (live `blur(9px)` kept only on `#loading`, dark translucent scrims on modals/drawers/toasts/pills with single shadows), tightened entrance animations ~35–45% globally (single `0.22s` hero fade+rise, `0.34s` modal box, `0.32s` panels, `0.54s` intro), and dropped idle `will-change`/`backface-visibility` layer bloat; removed all forced synchronous `offsetWidth` reflows in `app.js` via cancelable `requestAnimationFrame` scheduling, paused background hydrators during navigation/entrances/modals, cached Home/Nav DOM references, added `DocumentFragment` batching (14 hot builders), and throttled `Player.updateTime()`/`SubRenderer.render()` writes; added in-memory read-through `NM.storage` cache with absent-key sentinels, memoized JSON maps with defensive clone isolation, debounced/batched LRU flushes (800ms / >360 entries), and lazy `boot.js` error-key listener attachment.
- **v1.5.5**: Fixed Home (`#hero-bg`) and Detail (`.detail-bg`) vertical backdrop cutoff seams by expanding both to full `1920px` width with `object-position: 65% top` and layering the OTT ambient glow cleanly above the left fade vignette; switched card/episode thumbnails to `object-fit: contain` over `#0b0e17` so zero pixels are cropped; added a smooth bottom fade mask on `#rows-viewport::after`; moved the TV device pill off the Home header (device model, engine, network, and codecs remain in **Settings > TV & Capabilities** and Debug Diagnostics); prevented blank teal/blue hero flashes by holding the previous decoded backdrop until the next image finishes decoding; and added targeted **`tv-4k-wired`** optimizations for Samsung 4K Wired Crystal Tizen TVs (incl. `UA43UE100FULXL`) that keep live blur only on `#loading`, switch interactive modals/drawers/toasts to dark translucent scrims, use a single lightweight `220ms` hero fade+rise, debounce hero swaps to `300ms`, remove synchronous `offsetWidth` reflows on animation restarts, drop idle `will-change`/`backface-visibility`/`contain: paint` layer bloat, and tighten entrance animation durations by ~35–45% while preserving every animation.
- **v1.5.4**: Fixed web series multi-season playback (Season 2+ episodes now carry the authoritative season number into player, Continue Watching, and auto-next-episode advancement instead of reverting to Season 1), fixed fluctuating season episode counts (page retries with backoff, completeness checks so partial 10-episode fetches never lock or overwrite full 80+ episode seasons, and 100-page ceiling), fixed white-on-white active/focused highlight contrast in the Season selector modal, moved D-pad focus straight into the episode list after picking a season, added profile- and OTT-scoped remembered/last-watched season persistence (`ss_map`), and stabilized long movie HLS playback by stopping double-nudge `currentTime` skips, balancing demuxed video+audio buffer flushes, requiring sustained frame-freeze/stall verification, refreshing expired signed `?in=` CDN links seamlessly on `403/404/410`, and raising `/proxy/media` stream idle timeout to 45s.
- **v1.5.3**: Eliminated Samsung Tizen TV UI frame drops and input lag across boot zoom, startup provider selection, Home browsing, Detail previews, and Settings without visual downgrades — added TV-aware compositing (`tv-embedded`) keeping single-pass live frosted modal blur without shader/shadow stacking, paused background Home title/IMDb/thumbnail hydration during entrances and modal overlays, upgraded hero/detail backdrops to off-thread `img.decode()`, kept constant focus font weights with GPU opacity focus rings, switched modal D-pad navigation to O(1) vertical traversal (`scroll-behavior: auto`), removed blocking `Loading details…` overlays over Detail entrances, and deferred off-screen screen/OSK/codec probing until after the boot logo zoom.
- **v1.5.2**: Added logo-zoom boot intro with flicker-free handoff and staggered profile entrance/exit transitions, calmed `cubic-bezier(0.16, 1, 0.3, 1)` animations across menus/Home/Detail screens, live backdrop blur across modals and overlays, frosted pill toasts, and scrollbar-free `Select Provider` entrance; enforced strict per-provider Continue Watching storage isolation (`nf_cw_map` / `pv_cw_map` / `hs_cw_map`) with CDN mismatch filtering; moved Diagnostics into **Settings > Open Debug Diagnostics**; expanded Profile avatars to 13 single-row options (`Shinobi Fox`, `Obsidian Panther`, `Emerald Owl`, `Neon Samurai`, etc.) and removed the redundant `Avatar color` option.
- **v1.5.1**: Fixed MSE video buffer freeze/stall while audio continued playing (Tizen-tuned `hls.js` buffer limits, non-fatal buffer error recovery, frame-freeze/stall watchdog, `<video>` element recycling, and keep-alive proxy `ECONNRESET` resilience) and removed the phantom background box behind the `Loading <Provider>...` overlay curtain.
- **Single-Flight Auth & Provider Routing:** Coalesced silent token recovery prevents premature OTP screens on expired sessions; explicit provider (`nf`/`pv`/`hs`) routing keeps 8-digit IDs, Continue Watching, and cross-OTT watchlists isolated accurately without read-induced storage writes.
- **Tizen 3.0–6.0 & Legacy WebKit Compatibility:** Replaced all CSS flex `gap` rules with directional margins, added legacy `webkitURL` fallback parsing for proxy URLs, hardened TizenBrew WebSocket frame filtering, and synced server RTC clock year via `/proxy/health` & HTTP `Date` headers.
- **Hardened HLS & Proxy Streaming:** Resolves redirected `.m3u8` segments/keys against the final URL, strips loopback/LAN `Referer` leakage, handles mid-stream upstream aborts/disconnects cleanly, preserves external API subtitle tracks/MIME HLS hints, and prevents false 20s startup timeouts when paused early.
- **IMDb Rating Integration:** Real-time ratings fetched and cached from OMDB and Cinemeta. High ratings (>= 8.5) are highlighted in vibrant green, while standard ratings are displayed in yellow across all providers (`nf`, `hs`, `pv`).
- **Live Continue Watching State Refresh:** On video exit, the Continue Watching row, time remaining badge, progress bar, hero billboard (`Resume`), and detail action button (`Continue Watching S <n> Ep <m>`) update immediately without restarting or showing stale boot data.
- **Dynamic Episode Resume Highlighting:** Automatically highlights the exact episode you left off with a red glow outline, `{n} mins left` badge, and progress bar, and smoothly scrolls it into view. Highlight remains intact when switching seasons.
- **Audio Language Badges & Clean Runtime:** Clear badges indicating available audio languages (e.g. `Audio: English, Hindi`) and clean duration formatting.
- **Multi-Season Web Series Support:** Choose any season with real episode titles, synopses, and durations.
- **Auto-Pagination:** Loads all episodes beyond page 1 without truncation.
- **Buffer Optimization:** Persistent keep-alive TCP connections and 60s/120s HLS buffers eliminate 5-second stuttering.
- **Provider Switching:** Easily switch between Netflix (`nf`), Prime Video (`pv`), and Disney+ Hotstar (`hs`).
- **On-Screen Diagnostics:** Open **Settings > Open Debug Diagnostics** or press key **0** on the remote to inspect real-time connection status, logs, proxy settings, and API responses.
- **Remote Control Hotkeys:** Full D-pad navigation, `MediaPlay`, `MediaPause`, `MediaFastForward`, and `MediaRewind` support.

---

## 🔒 Runtime, Proxy & ES5 Build Notes
- **Ports:** Default standalone startup binds `8787` plus helper listener ports (`8100`, `8101`, `8788`, `8999`), failing cleanly on `EADDRINUSE`. Setting explicit `PORT` binds only that isolated port unless `NETMIRROR_MULTI_PORT=1` is supplied.
- **Origin & CORS Policy:** Allows same-host HTTP requests, `file://`, `app://`, `Origin: null`, `127.0.0.1`, `127.0.0.2`, `::1`, `localhost`, and private RFC1918 LAN IP origins (`10.*`, `192.168.*`, `172.16-31.*`). Unlisted external origins receive HTTP `403`.
- **SSRF & TLS Protection:** Upstreams are resolved via DNS and validated against loopback/private/link-local/cloud-metadata ranges before connecting and across redirects. Strict TLS verification is enabled by default (`NM_INSECURE_TLS=1` opts in to insecure mode if needed).
- **Diagnostics Endpoint:** `/proxy/debug` accepts LAN/localhost callers only, caps POST bodies at 256 KB (`413` over limit), and redacts `usertoken`, `otp`, and `?in=` query tokens.
- **ES5 & Sync Build:** Edit `src/app.js` (canonical UI source) or `wgt_build/` / `tizenbrew-netmirror/service.js`, then run `node finalize_build.js` from the repository root to transpile `src/app.js` to ES5 (`wgt_build/js/app.js`), mirror assets into `tizenbrew-netmirror/`, and rebuild `NetMirrorTV.wgt`.
