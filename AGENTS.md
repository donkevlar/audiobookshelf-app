# AGENTS.md — `donkevlar/audiobookshelf-plus-app` (Android / Capacitor Mobile Fork)

## 1. Repository Overview & Current State
- **Fork:** `origin` = `https://github.com/donkevlar/audiobookshelf-plus-app.git`
- **App version / stack:** `0.14.2-beta` — Nuxt `^2.15.7` (static SPA), Capacitor `^7.0.0`, Tailwind `^3.4.1`, `epubjs` `0.3.88`, Android Kotlin/Java (Gradle 8.11.1, AGP 8.8.2, `compileSdk = 36`).
- **Sibling repo:** Server fork at `c:\Users\kevin\audiobookshelf` (`donkevlar/audiobookshelf`, `v2.38.0+epub3.x`).
- **Active branch:** `master` (forked off upstream `46fe8334`). **Do not push** unless explicitly asked.
- **Git identity:** Configured locally in repo as `donkevlar <donkevlar@users.noreply.github.com>`.
- **Backward compatibility requirement:** The app MUST continue to work cleanly with vanilla upstream Audiobookshelf servers as well as `donkevlar/audiobookshelf` (`2.38.0+epub3.x`).

## 2. Completed Fork Work (Phases 1–4 on `master`)
1. **SemVer `+build` / `-prerelease` version parsing (Phase 1):**
   - `plugins/init.client.js` (`parseVersionCore`, `isValidVersion`)
   - `android/app/src/main/java/com/audiobookshelf/app/device/DeviceManager.kt` (`parseVersionCore`, `isServerVersionGreaterThanOrEqualTo`)
   - Strips leading `v`, `+epub3.x`, and `-beta.x` so `2.38.0+epub3.6` compares as `[2, 38, 0]`.
2. **Android Auto shelf safety (Phase 1):**
   - `android/.../data/DataClasses.kt`: `LibraryShelfType` uses `defaultImpl = LibraryShelfUnknownEntity::class` so unknown shelf types (e.g. `collections`) never crash Jackson.
   - `android/.../server/ApiHandler.kt`: `getLibraryPersonalized` wraps per-shelf deserialization in `try/catch`.
3. **Home Customizer & All Collections shelf (Phases 1–2):**
   - `components/bookshelf/Shelf.vue`: Classic bookshelf placard truncates long custom labels; renders `type === 'collections'` via `<cards-lazy-collection-card>`.
   - `components/cards/LazyCollectionCard.vue`: Added `collectionMount` prop & watcher.
   - `plugins/server.js` + `pages/bookshelf/index.vue`: Listens to `library_updated` on Socket.IO to refresh shelves live, and requests `include=rssfeed,numEpisodesIncomplete,collections`.
4. **Server Branding module (Phase 2):**
   - `tailwind.config.js` + `assets/tailwind.css`: `--color-accent` CSS var (`rgb(var(--color-accent) / <alpha-value>)`, default `26 214 145`).
   - `plugins/branding.js` (registered in `nuxt.config.js`): All 6 presets + custom palette converted to RGB triplets, theme-aware (`dark` applies full surface palette; `black`/`light` applies accent only), `MutationObserver` on `data-theme`, Capacitor `serverAddress` prefixing for relative `logoUrl`, clean reset on disconnect/vanilla servers.
   - Wired into `store/index.js`, `plugins/server.js` (`server_settings_updated`), `layouts/default.vue`, `pages/connect.vue`, `components/connection/ServerConnectForm.vue`, and `components/app/Appbar.vue`.
5. **Linked EPUB3 reading, `?lite=1` fast loading & Read-Along Streaming MVP (Phases 1 & 3):**
   - `utils/Epub3OverlaySync.js`: SMIL cue binary search & sync engine.
   - `components/readers/Reader.vue`: Prefers linked EPUB3 (`/api/items/:id/epub3`) when online; fixed `$off` listener leak; added Read-Along settings (`readAlongHighlight`, `readAlongHighlightColor`, `readAlongChapterTrack`, `readAlongSpeedPresets`) and TOC **Highlights** tab.
   - `components/readers/EpubReader.vue`: `?lite=1` remote loading + download progress overlay with retry; manifest fetch (`/api/items/:id/epub3/manifest`); **audiobook mode** via native `AbsAudioPlayer` (`180ms` `getCurrentTime()` poll, seek, speed, sync offset); **embedded mode** via HTML5 `<audio>` with multi-track playback & token refresh retry; touch-safe (`@touchstart.stop @touchend.stop`) Read-Along bar, Chapter Picker, Speed Menu, spoken-text highlighting, auto-follow, and passage highlights.
   - `pages/item/_id/index.vue`, `LazyBookCard.vue`, `LazyListBookCard.vue`: Expose linked EPUB3 Read button and card state.
6. **Offline EPUB3 Downloads & Android Image Loading Reliability (Phase 4):**
   - `android/.../data/LibraryItem.kt`: Added nullable Jackson-safe `epub3File: EBookFile?`, `hasEpub3: Boolean?`, `isEpub3Standalone: Boolean?`.
   - `android/.../plugins/AbsDownloader.kt`: Downloads linked `epub3File` via `/api/items/:id/epub3` (full archive, never `?lite=1`), registered into `localItem.media.ebookFile` by `FolderScanner`.
   - `pages/item/_id/index.vue` + `pages/localMedia/item/_id.vue`: Download prompt includes linked EPUB3, opens local EPUB3 when offline or matching `ino`, and adds a direct Read action on local media item details.
   - `components/covers/BookCover.vue`, `AuthorImage.vue`, `LazyBookCard.vue`, `LazyListBookCard.vue`, `store/globals.js`: Removed `loading="lazy"` on `BookCover`, added `img.complete` checks so cached images don't stick at `opacity: 0`, added single retry + placeholder fallback on transient WebView load errors, and stripped trailing slashes from `serverAddress`.

## 3. Remaining Optional Polish
- **Native Background Playback for Embedded EPUB3 Audio (Optional):** Play embedded EPUB3 audio tracks through native `AbsAudioPlayer` (ExoPlayer) for lock-screen / screen-off Read-Along playback, plus offline SMIL/audio extraction from downloaded EPUB3 archives.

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
