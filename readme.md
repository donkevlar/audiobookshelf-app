<div align="center">
  <img alt="Audiobookshelf Plus Logo" src="./static/Logo.png" width="128" />
  <h1>Audiobookshelf Plus Mobile App</h1>
</div>

**Audiobookshelf Plus** is an enhanced fork of the [Audiobookshelf Mobile App](https://github.com/advplyr/audiobookshelf-app) for Android & iOS, designed to pair with [Audiobookshelf Plus Server](https://github.com/donkevlar/audiobookshelf-plus) while remaining 100% compatible with upstream Audiobookshelf servers.

> [!NOTE]
> **AI-Assisted Development Notice:** The additional features, UI enhancements, Android Auto customizations, and streaming optimizations introduced in this **Audiobookshelf Plus** fork were developed with the assistance of AI coding tools and reviewed/tested by the maintainer. Core app architecture remains based on upstream [Audiobookshelf App](https://github.com/advplyr/audiobookshelf-app).

### ✨ What's New in Audiobookshelf Plus Mobile

- **EPUB3 Read-Along (Streaming & Offline)**
  - Synchronized spoken-text highlighting, embedded & audiobook audio source switching, mobile-optimized bottom player bar, and quick close for the audiobook mini-player
  - Fast `?lite=1` EPUB loading with download progress overlay, volume-button navigation disabled by default in Read-Along, and full offline SMIL/archive audio playback
- **Server Branding & Per-User Color Themes**
  - Automatically syncs server title, logo, and 12 built-in color themes (plus custom hex palette), cached locally to prevent startup flash
  - Per-user and admin-global Color Theme picker directly in Settings
- **Customizable Android Auto**
  - Customizable and reorderable Android Auto navigation tabs (`Continue`, `Recent`, `Libraries`, `Downloads`, `Series`, `Authors`, `Collections`, `Discover`) configurable in Settings
  - Supports custom Home shelves in Android Auto and ensures EPUB3-only downloads do not appear as playable audio downloads
- **Optimized Audiobook Streaming (ExoPlayer)**
  - Audiobook-tuned buffering (`60s` min, `5 min` max, `1.5s` start, `3s` rebuffer, and `60s` RAM back-buffer for instant zero-network rewinds and auto-rewind)
  - Persistent 150 MB cross-session LRU stream cache (reuses M4B `moov` atoms and streamed byte ranges across sessions/restarts), multi-track Direct Play fix, and smart Direct Play recovery on transient cellular drops
- **Smart Download Options & Permissions**
  - Dedicated Download Options modal for selecting Audiobook and/or linked EPUB3 downloads
  - Respects per-user `epub3ReadAlong` server permissions (backward-compatible with upstream servers and offline mode)

---

### Upstream Project & Beta Links

### Android (beta)

Get the Android app on the [Google Play Store](https://play.google.com/store/apps/details?id=com.audiobookshelf.app)

### iOS (early beta)

**Beta is currently full. Apple has a hard limit of 10k beta testers. Updates will be posted in Discord.**

Using Test Flight: https://testflight.apple.com/join/wiic7QIW **_(beta is full)_**

---

[Go to the main project repo github.com/advplyr/audiobookshelf](https://github.com/advplyr/audiobookshelf) or the project site [audiobookshelf.org](https://audiobookshelf.org)

Join us on [discord](https://discord.gg/pJsjuNCKRq)

**Requires an Audiobookshelf server to connect with**

<img alt="Screenshot" src="https://github.com/advplyr/audiobookshelf-app/raw/master/screenshots/DeviceDemoScreens.png" />

## Contributing

This application is built using [NuxtJS](https://nuxtjs.org/) and [Capacitor](https://capacitorjs.com/) in order to run on both iOS and Android on the same code base.

### Localization

Thank you to [Weblate](https://hosted.weblate.org/engage/audiobookshelf/) for hosting our localization infrastructure pro-bono. If you want to see Audiobookshelf in your language, please help us localize. Additional information on helping with the translations [here](https://www.audiobookshelf.org/faq#how-do-i-help-with-translations). <a href="https://hosted.weblate.org/engage/audiobookshelf/"> <img src="https://hosted.weblate.org/widget/audiobookshelf/abs-mobile-app/horizontal-auto.svg" alt="Translation status" /> </a>

### Windows Environment Setup for Android

Required Software:

- [Git](https://git-scm.com/downloads)
- [Node.js](https://nodejs.org/en/) (version 20)
- Code editor of choice([VSCode](https://code.visualstudio.com/download), etc)
- [Android Studio](https://developer.android.com/studio)
- [Android SDK](https://developer.android.com/studio)

<details>
<summary>Install the required software with <a href=(https://docs.microsoft.com/en-us/windows/package-manager/winget/#production-recommended)>winget</a></summary>

<p>
Note: This requires a PowerShell prompt with winget installed.  You should be able to copy and paste the code block to install.  If you use an elevated PowerShell prompt, UAC will not pop up during the installs.

```PowerShell
winget install -e --id Git.Git; `
winget install -e --id Microsoft.VisualStudioCode; `
winget install -e --id  Google.AndroidStudio; `
winget install -e --id OpenJS.NodeJS --version 20.11.0;
```

![](/screenshots/dev_setup_windows_winget.png)

</p>
</details>
<br>

Your Windows environment should now be set up and ready to proceed!

### Mac Environment Setup for Android

Required Software:

- [Android Studio](https://developer.android.com/studio)
- [Node.js](https://nodejs.org/en/) (version 20)
- [Cocoapods](https://guides.cocoapods.org/using/getting-started.html#installation)
- [Android SDK](https://developer.android.com/studio)

<details>
<summary>Install the required software with <a href=(https://brew.sh/)>homebrew</a></summary>

<p>

```zsh
brew install android-studio node cocoapods
```

</p>
</details>

### Start working on the Android app

Clone or fork the project from terminal or powershell and `cd` into the project directory.

Install the required node packages:

```shell
npm install
```

<details>
<summary>Expand for screenshot</summary>

![](/screenshots/dev_setup_android_npm_install.png)

</details>
<br>

Generate static web app:

```shell
npm run generate
```

<details>
<summary>Expand for screenshot</summary>

![](/screenshots/dev_setup_android_npm_run.png)

</details>
<br>

Copy web app into native android/ios folders:

```shell
npx cap sync
```

<details>
<summary>Expand for screenshot</summary>

![](/screenshots/dev_setup_android_cap_sync.png)

</details>
<br>

Open Android Studio:

```shell
npx cap open android
```

<details>
<summary>Expand for screenshot</summary>

![](/screenshots/dev_setup_cap_android.png)

</details>
<br>

Start coding!

After making changes to the JS layer you need to rebuild the nuxt pages and sync them to the native shells:

```shell
npm run sync
```

### Mac Environment Setup for iOS

Required Software:

- [Xcode](https://developer.apple.com/xcode/)
- [Node.js](https://nodejs.org/en/)
- [Cocoapods](https://guides.cocoapods.org/using/getting-started.html#installation)

### Start working on the iOS app

Clone or fork the project in the terminal and `cd` into the project directory.

Install the required node packages:

```shell
npm install
```

<details>
<summary>Expand for screenshot</summary>

![](/screenshots/dev_setup_ios_npm_install.png)

</details>
<br>

Generate static web app:

```shell
npm run generate
```

<details>
<summary>Expand for screenshot</summary>

![](/screenshots/dev_setup_ios_npm_generate.png)

</details>
<br>

Copy web app into native android/ios folders:

```shell
npx cap sync
```

<details>
<summary>Expand for screenshot</summary>

![](/screenshots/dev_setup_ios_cap_sync.png)

</details>
<br>

Open Xcode:

```shell
npx cap open ios
```

<details>
<summary>Expand for screenshot</summary>

![](/screenshots/dev_setup_ios_cap_open.png)

</details>
<br>

Start coding!

After making changes to the JS layer you need to rebuild the nuxt pages and sync them to the native shells:

```shell
npm run sync
```
