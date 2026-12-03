# DeutschSphere

**Offline-first German A1 to B1 lexicon and spaced-repetition studio built with zero runtime dependencies, an FSRS-5 memory scheduler, a local German morphological lemmatizer, and Kölner Phonetik matching.**

[![Live Web App](https://img.shields.io/badge/Live%20App-GitHub%20Pages-4f46e5?style=flat-square&logo=githubpages&logoColor=white)](https://khanna-aman.github.io/DeutschSphere/)
[![Tests](https://github.com/Khanna-Aman/DeutschSphere/actions/workflows/tests.yml/badge.svg)](https://github.com/Khanna-Aman/DeutschSphere/actions/workflows/tests.yml)
[![JS Checks](https://github.com/Khanna-Aman/DeutschSphere/actions/workflows/js-checks.yml/badge.svg)](https://github.com/Khanna-Aman/DeutschSphere/actions/workflows/js-checks.yml)
[![Data Integrity](https://github.com/Khanna-Aman/DeutschSphere/actions/workflows/validate-data.yml/badge.svg)](https://github.com/Khanna-Aman/DeutschSphere/actions/workflows/validate-data.yml)
[![Lighthouse Quality](https://github.com/Khanna-Aman/DeutschSphere/actions/workflows/quality.yml/badge.svg)](https://github.com/Khanna-Aman/DeutschSphere/actions/workflows/quality.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=flat-square)](LICENSE)

> **Launch directly in your browser (no sign-up, no trackers, works offline after first load):** [khanna-aman.github.io/DeutschSphere](https://khanna-aman.github.io/DeutschSphere/)

<p align="center">
  <img src="docs/assets/study-dark-desktop.png" alt="DeutschSphere Dark Slate-Mesh desktop flashcard view showing der Abflug with WebP illustration, noun gender glow, pronunciation hint, and example sentence" width="100%">
</p>

<table>
  <tr>
    <td width="68%" align="center" valign="top">
      <img src="docs/assets/immersion-weimar-light.png" alt="DeutschSphere Weimar Classic Light theme showing the offline Immersion Lab German NLP tokenizer and gender predictor" width="100%">
      <br><sub><b>Weimar Classic (Light) + Immersion NLP Lab</b>: client-side German lemmatization and suffix gender extraction</sub>
    </td>
    <td width="32%" align="center" valign="top">
      <img src="docs/assets/study-mobile.png" alt="DeutschSphere 375x812 mobile study card view with illustration, dual-voice audio loop, and bottom navigation" width="240">
      <br><sub><b>Mobile PWA (375x812)</b>: safe-area layout, gender glow, and offline card loop</sub>
    </td>
  </tr>
</table>

---

## Cognitive & Algorithmic Core

DeutschSphere separates serious vocabulary retention from gamified streaks. Every subsystem runs locally as native ES modules (`app.js`, `sw.js`, `js/*.js`) with self-hosted fonts, precompiled static CSS, and a strict `connect-src 'self'` Content Security Policy.

- **FSRS-5 Memory Scheduler (`js/fsrs.js`):** Models card **Stability (`S`)**, **Difficulty (`D` in `[1, 10]`)**, and **Retrievability (`R(t, S)`)** across `New`, `Learning`, `Review`, and `Relearning` states, with one-click migration for legacy 5-box Leitner records. Documented simplifications relative to a byte-for-byte FSRS-5 port live transparently in `js/fsrs.js` and [`docs/architecture.md`](docs/architecture.md).
- **German Morphological Lemmatizer & Suffix Engine (`js/nlp.js`):** Parses pasted German prose via Unicode letter matching (`/[\p{L}\p{M}]+/gu`), resolves irregular and weak verb inflections, reduces feminine `-innen` and regular noun plurals while protecting irregular `-e` singulars (`Käse`, `Straße`, `Ende`), and predicts noun gender from deterministic suffix rules (`-ung`, `-heit`, `-schaft`, `-chen`, `-or`).
- **Kölner Phonetik & Phonetik-Spiegel (`js/nlp.js`, `js/phonetics.js`):** Encodes German words using Hans Joachim Postel's Cologne Phonetics rules (`Müller -> 657`, `Schmidt -> 862`, `Straße -> 8278`) and scores speech transcripts via symmetric Levenshtein similarity alongside mouth-position guides.
- **Query Lexicon & Dual-Voice Trainer (`js/search.js`, `js/audio.js`, `js/quiz.js`):** Supports instant structured filtering (`is:noun`, `gender:die`, `srs:due`, `/regex/`), bidirectional quizzes with an umlaut keypad (`ä ö ü ß`), and speed-adjustable (`0.7x` to `1.5x`) German/English audio playback.

---

## Verified Engineering Proof

| Dimension | Verified Result | Source / Gate |
| :--- | :--- | :--- |
| **Lexicon & Visual Coverage** | **3,231** validated CEFR entries (A1: 722, A2: 584, B1: 1,925); **3,142** mapped card illustrations across 3,149 `.webp` assets (0 broken refs) | `python3 scripts/validate_data.py` |
| **Original Example Corpus** | **0** verbatim matches across 71,691 fingerprinted 6-word Goethe/telc/Hueber source shingles | `scripts/check_example_originality.py` |
| **Deterministic Logic & Hygiene Suite** | **35 / 35** Node tests passing (`0` skipped): FSRS-5 invariants, German NLP/Kölner Phonetik, CSP/PII/CI hygiene | `npm test` (`tests/*.test.mjs`) |
| **Real-Browser Verification** | Playwright Chromium E2E + Dark (`default`), Light (`weimar`), `375x812`, `700x900`, `1280x800` QA (`0` console errors, `0` horizontal overflow) | `python3 tests/smoke_e2e.py` |
| **Accessibility, SEO & Security** | Lighthouse CI hard gates (a11y 100, SEO 100, best-practices >= 95); zero runtime dependencies; CSP `connect-src 'self'` | `.github/workflows/quality.yml` |
| **Data Portability & Privacy** | 100% browser-local (`localStorage` + IndexedDB), Base64 Sync Key & JSON backup, zero third-party relays or trackers | [`PRIVACY.md`](PRIVACY.md), [`SECURITY.md`](SECURITY.md) |

---

## CEFR Lexicon Breakdown

Vocabulary scope references the publicly available Goethe-Institut *Wortlisten* for A1, A2, and B1; all English translations, pronunciation guides, and 3,231 example sentences are original to this repository (see [`NOTICE`](NOTICE) for full asset licensing and non-affiliation terms).

| CEFR Level | Entries | Illustrated Cards | Coverage |
| :--- | ---: | ---: | ---: |
| **A1** (Anfänger) | 722 | 637 / 722 | 88.2% |
| **A2** (Grundlagen) | 584 | 580 / 584 | 99.3% |
| **B1** (Fortgeschritten) | 1,925 | 1,925 / 1,925 | 100.0% |
| **Total** | **3,231** | **3,142 / 3,231** | **97.2%** |

---

## Run & Verify Locally

Because DeutschSphere uses native ES modules with zero build step required at runtime, serve the repository root over HTTP:

```bash
# 1. Start a local static server and open http://localhost:8080
python3 -m http.server 8080

# 2. Run deterministic FSRS-5, German NLP, and repository hygiene tests (Node 20+)
npm test

# 3. Verify JS syntax across all 18 modules
npm run check

# 4. Run dataset schema, image reference, and originality fingerprint gates
python3 scripts/validate_data.py
python3 scripts/check_example_originality.py --fingerprint scripts/originality_fingerprint.json

# 5. Optional: run headless Chromium boot, IndexedDB, and FSRS-5 ESM smoke test
python3 tests/smoke_e2e.py
```

### Keyboard Shortcuts

`Space` flip card | `1` to `4` grade recall (Again, Hard, Good, Easy) | `ArrowLeft` / `ArrowRight` navigate deck | `V` play word audio | `A` autoplay | `B` toggle illustrations | `E` toggle examples | `S` shuffle | `?` shortcuts help.

---

## Documentation & Licensing

- **System & Algorithm Specs:** [`docs/architecture.md`](docs/architecture.md) (FSRS-5 state flow, German NLP + Kölner Phonetik pipeline, offline PWA cache architecture)
- **Developer Guide & Contributing:** [`DEVELOPMENT.md`](DEVELOPMENT.md) · [`CONTRIBUTING.md`](CONTRIBUTING.md)
- **Privacy, Security & Attributions:** [`PRIVACY.md`](PRIVACY.md) · [`SECURITY.md`](SECURITY.md) · [`NOTICE`](NOTICE)
- **License:** Source code is released under the [MIT License](LICENSE). Third-party assets and dataset attributions are documented in [`NOTICE`](NOTICE). DeutschSphere is an independent study tool and is not affiliated with or endorsed by the Goethe-Institut.
