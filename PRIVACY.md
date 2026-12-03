# Privacy Policy — DeutschSphere

_Last updated: 2026-12-03_

DeutschSphere is a study-focused, **client-side** German vocabulary app. It is designed to keep your data on your device. This policy explains exactly what does and does not leave your browser.

## What we store — and where

All of your learning data is stored **locally in your browser** (via `localStorage` and `IndexedDB`) and is **never sent to us or any server**:

- Your spaced-repetition (FSRS) progress, learned-card lists, and any custom cards
- UI preferences (theme, autoplay, image visibility, etc.)
- Session counters

There are **no user accounts, no logins, and no analytics or advertising trackers**. We do not set cookies. You can export or wipe this data at any time from within the app (Backup / Sync Key), and clearing your browser storage removes it completely.

## Network requests

- **App assets** (HTML/CSS/JS, fonts, icons, vocabulary data, images) are served from the app's own origin. Fonts (Inter, Outfit) and icons (FontAwesome) are **self-hosted**, so the app does **not** call Google Fonts, Cloudflare, or any third-party CDN at runtime. After the first load, the app works fully offline (`connect-src 'self'`).
- **Feedback modal (optional, only if you use it):** submitting the in-app feedback modal opens a pre-filled **GitHub Issue** draft on `Khanna-Aman/DeutschSphere` in a new browser tab. The app makes zero background network requests and sends nothing until you explicitly choose to publish the issue on GitHub. Tick "Send Anonymously" to omit your name from the draft.

## Pronunciation & microphone

The optional **pronunciation trainer** uses your browser's built-in **Web Speech API** (`SpeechRecognition`) to listen to you say a word and compare it to the target. This is the **one feature where audio can leave your device**, and it depends on your browser:

- In **Chromium-based browsers (Chrome, Edge)**, the Web Speech API streams the captured microphone audio to the **browser vendor's own cloud service** for transcription. That audio is processed under **your browser vendor's** privacy policy, not ours.
- DeutschSphere itself never receives, stores, or transmits your audio — it only reads the text transcript the browser returns, on your device.
- This happens **only while you actively use a pronunciation exercise** and after your browser's microphone permission prompt. If you never start a pronunciation exercise (or deny the mic), no audio is ever captured. Browsers that don't support the API simply disable the feature.

## Hosting

The app is distributed as static files (e.g. via GitHub Pages). The host may collect standard server logs (such as IP address and user-agent) for any static request, as is typical for any website. We do not control or receive those logs.

## Children

The app does not knowingly collect personal data from anyone, including children. No personal data is required to use it.

## Changes

Material changes to this policy will be reflected in this file with an updated date.

## Contact

Questions about privacy can be raised via [GitHub Issues](https://github.com/Khanna-Aman/DeutschSphere/issues). (Maintainers: see [`NOTICE`](NOTICE) for attribution and licensing.)
