# AGENTS.md — `donkevlar/audiobookshelf-app` (Android / Capacitor Mobile Fork)

## 1. Repository Overview & Current State
- **Fork:** `origin` = `https://github.com/donkevlar/audiobookshelf-app.git`
- **App version / stack:** `0.14.2-beta` — Nuxt `^2.15.7` (static SPA), Capacitor `^7.0.0`, Tailwind `^3.4.1`, `epubjs` `0.3.88`, Android Kotlin/Java (Gradle 8.11.1, AGP 8.8.2, `compileSdk = 36`).
- **Sibling repo:** Server fork at `c:\Users\kevin\audiobookshelf` (`donkevlar/audiobookshelf`, `v2.38.0+epub3.x`).
- **Active branch:** `fork-compat` (branched off `master` @ `46fe8334`). **Do not push** unless explicitly asked.
- **Git identity:** Configured locally in repo as `donkevlar <donkevlar@users.noreply.github.com>`.
- **Backward compatibility requirement:** The app MUST continue to work cleanly with vanilla upstream Audiobookshelf servers as well as `donkevlar/audiobookshelf` (`2.38.0+epub3.x`).

## 2. Completed Fork Work (Phase 1 on `fork-compat`)
1. **SemVer `+build` / `-prerelease` version parsing:**
   - `plugins/init.client.js` (`parseVersionCore`, `isValidVersion`)
   - `android/app/src/main/java/com/audiobookshelf/app/device/DeviceManager.kt` (`parseVersionCore`, `isServerVersionGreaterThanOrEqualTo`)
   - Strips leading `v`, `+epub3.x`, and `-beta.x` so `2.38.0+epub3.5` compares as `[2, 38, 0]`.
2. **Android Auto shelf safety:**
   - `android/.../data/DataClasses.kt`: `LibraryShelfType` uses `defaultImpl = LibraryShelfUnknownEntity::class` so unknown shelf types (e.g. `collections`) never crash Jackson.
   - `android/.../server/ApiHandler.kt`: `getLibraryPersonalized` wraps per-shelf deserialization in `try/catch`.
3. **Home Customizer polish:**
   - `components/bookshelf/Shelf.vue`: Classic bookshelf placard (`!altViewEnabled`) truncates long custom shelf labels cleanly (`min-w-36 max-w-[calc(100%-2rem)]`, `truncate`).
   - `plugins/server.js` + `pages/bookshelf/index.vue`: Listens to `library_updated` on Socket.IO and refetches shelves for the active library.
   - Note: `pages/bookshelf/index.vue` (`getShelfLabel`) already falls back to `shelf.label` when `labelStringKey` is `null`.
4. **Linked EPUB3 reading & listener leak fix:**
   - `components/readers/Reader.vue`: Prefers linked EPUB3 (`libraryItem.epub3File || libraryItem.hasEpub3`) over `media.ebookFile` when online and opens `/api/items/:id/epub3`. Also fixed `unregisterListeners()` (`$on` -> `$off` on `close-ebook`).
   - `pages/item/_id/index.vue`: Shows **Read** button for linked EPUB3s (`hasLinkedEpub3`), prefers linked EPUB3 when online, and keeps download prompt tied to `ebookFile` until Phase 4 offline downloads.
   - `components/cards/LazyBookCard.vue` & `LazyListBookCard.vue`: `hasEbook` checks `media.ebookFile || media.ebookFormat || _libraryItem.hasEpub3`; fixed broken `showEReader` commit to `showReader`.
5. **Fast remote EPUB loading (`?lite=1`) + download progress overlay:**
   - `components/readers/EpubReader.vue` + `strings/en-us.json`: Appends `?lite=1` **only** for remote `/api/items/...` URLs (never for local downloaded files), tracks `onDownloadProgress`, shows themed progress overlay (`MB / MB %`) with Retry button, and guards against stale async callbacks after destroy/retry.

## 3. Remaining Implementation Roadmap
- **Phase 2 — Branding & Home Customizer Full Parity:**
  - `All Collections` shelf: add `collectionMount` prop/watcher to `components/cards/LazyCollectionCard.vue`, add `type === 'collections'` branch in `components/bookshelf/Shelf.vue`, pass `include=rssfeed,numEpisodesIncomplete,collections` in `pages/bookshelf/index.vue`, add `LabelCollections` to `strings/en-us.json`.
  - Branding module: change `accent` in `tailwind.config.js` from `#1ad691` to `rgb(var(--color-accent) / <alpha-value>)` and define `--color-accent: 26 214 145;` in `assets/tailwind.css`; create `plugins/branding.js`; wire into `ServerConnectForm.vue` (`/status` `branding`), `pages/connect.vue`, `components/app/Appbar.vue`, `layouts/default.vue`, `store/index.js`, and `plugins/server.js` (`server_settings_updated`).
- **Phase 3 — EPUB3 Read-Along Reader (Streaming MVP):**
  - Port `Epub3OverlaySync.js` from `c:\Users\kevin\audiobookshelf\client\players\Epub3OverlaySync.js`.
  - Fetch `/api/items/:id/epub3/manifest?source=linked|ebook` in `EpubReader.vue`.
  - Build Read-Along bar (timeline + chapter ticks, chapter picker, speed presets + `±0.05x`, Chapter Track, spoken-text highlighting, auto-follow, passage highlights + TOC tab) and extend `Reader.vue` settings modal.
  - Wire `audiobook` mode to native `AbsAudioPlayer` (poll `getCurrentTime()` every ~150–200ms while playing, `seek`, `play-item`/`pause-item`, coordinate with mini-player height) and `embedded` mode to HTML5 `<audio>` streaming `/api/items/:id/epub3/audio/:trackIndex?token=...` with token refresh on 401.
- **Phase 4 — Offline EPUB3 Downloads & Native Background Embedded Audio:**
  - Add `epub3File`/`hasEpub3` to `LibraryItem.kt` / `LocalLibraryItem.kt` (`FolderScanner.kt`).
  - Update `AbsDownloader.kt` to download linked `epub3File` from `/api/items/:id/epub3` (**full file, NO `?lite=1`** — linked EPUB3 is not in `libraryFiles`).
  - Optional: play embedded EPUB3 audio via native ExoPlayer (`AbsAudioPlayer`) for lock-screen / background playback.

## 4. Critical Gotchas & Platform Rules
1. **Tailwind CSS variables use space-separated RGB triplets, NOT hex:**
   - `tailwind.config.js` uses `rgb(var(--color-bg) / <alpha-value>)` and `assets/tailwind.css` sets `--color-bg: 56 56 56;`.
   - Setting hex strings breaks Tailwind classes and opacity modifiers (`bg-bg/30`). Always convert hex to `"R G B"` triplets.
2. **Mobile themes (`dark` / `black` / `light`):**
   - Server branding presets are dark surfaces. Only apply full surface palette overrides when user theme is `dark`; on `black` or `light`, keep surface colors intact and only apply `--color-accent` (avoid dark text on dark bg).
3. **Capacitor relative URLs:**
   - Capacitor runs at `http://localhost` (Android) / `capacitor://localhost` (iOS). Relative server paths like `/public/branding/icon` MUST be prefixed with `${serverAddress}`.
4. **Reader touch gesture trapping:**
   - `Reader.vue` binds `touchstart`/`touchend` on `document.body` to toggle the top toolbar on taps `< 30px`. Every overlay, control bar, or popover inside the reader MUST include `@touchstart.stop @touchend.stop`.
5. **Never append `?lite=1` to local files:**
   - Only append `?lite=1` when `!this.isLocal` and `url.startsWith('/api/items/')`. Never use `?lite=1` in `AbsDownloader.kt`.
6. **Linked `epub3File` is NOT in `libraryFiles`:**
   - Always fetch/download linked EPUB3s via `/api/items/:id/epub3`, never `/api/items/:id/file/:ino/download`.

## 5. Build & Verification Commands (Windows)
- **Nuxt static build (JS/Vue verification):**
  ```powershell
  node node_modules/nuxt/bin/nuxt.js generate
  ```
  *(Note: PowerShell execution policy blocks `.ps1` shims like `npx`; invoke `node` directly. `postcss-loader` may check `C:\Users\<user>\.config\postcssrc`, so this needs filesystem access outside a restricted sandbox.)*
- **Android Kotlin compile check:**
  ```powershell
  Set-Location android; .\gradlew.bat compileDebugKotlin
  ```
  *(Needs access to Gradle cache and Android SDK outside a restricted sandbox.)*
- **Sync web build into Android project (when testing on device/emulator):**
  ```powershell
  node node_modules/nuxt/bin/nuxt.js generate; node node_modules/@capacitor/cli/bin/capacitor sync android
  ```
