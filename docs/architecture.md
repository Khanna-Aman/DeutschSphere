# DeutschSphere Architecture

DeutschSphere is a zero-dependency, offline-first German (CEFR A1 to B1) vocabulary and cognitive-learning Progressive Web App. Every script ships as native ES modules (`app.js`, `sw.js`, and 16 modules under `js/`), all fonts and icons are self-hosted, and the browser enforces `default-src 'self'` with `connect-src 'self'`.

---

## 1. FSRS-5 Memory Stability & Scheduling Pipeline

The spaced-repetition engine in [`js/fsrs.js`](../js/fsrs.js) models every vocabulary card with three state variables: **Stability (`S`, days)**, **Difficulty (`D` in `[1, 10]`)**, and **Learning State** (`New`, `Learning`, `Review`, `Relearning`), parameterized by the 19-weight FSRS-5 vector (`w[0..18]`).

```mermaid
flowchart LR
    NEW["New Card (S=0, D=0)"] -->|"Again (1) / Hard (2) / Good (3)"| LRN["Learning (S0 = w0..w2)"]
    NEW -->|"Easy (4)"| REV["Review (S0 = w3)"]
    LRN -->|"Again (1)"| REL["Relearning (lapses++, S = w0)"]
    LRN -->|"Hard (2)"| LRN
    LRN -->|"Good (3) / Easy (4)"| REV
    REV -->|"Recall: Hard / Good / Easy"| NEXT["Next Recall Stability S'"]
    NEXT --> REV
    REV -->|"Lapse: Again (1)"| REL
    REL -->|"Good (3) / Easy (4)"| REV
    REV -.->|"R(t, S) = (1 + t / (9*S))^-1"| RET["Retrievability & Next Interval"]
```

### Documented Algorithmic Scope
`js/fsrs.js` intentionally documents three simplifications relative to a byte-for-byte FSRS-5 port so every claim stays verifiable:
1. **Forgetting curve and interval inverse:** Uses `R(t, S) = (1 + t / (9 * S))^-1` and its matching inverse `I = clamp(round(S * 9 * (1 / R_target - 1)), 1, maximumInterval)`.
2. **Difficulty mean reversion:** `_nextDifficulty` reverts toward `D0(Good)` and clamps to `[1, 10]`.
3. **Short-term weights:** `w17` and `w18` are reserved in `DEFAULT_WEIGHTS` without an intra-day short-term step.
4. **Legacy migration:** `migrateLeitnerCard` maps earlier 5-box Leitner user records directly into FSRS states without losing existing `localStorage` review history.

---

## 2. German NLP Lemmatizer & Kölner Phonetik Engine

[`js/nlp.js`](../js/nlp.js) powers both the **Immersion Lab** (`#/immersion`) and phonetic fuzzy comparison in **Phonetik-Spiegel** (`js/phonetics.js`), executing locally with zero external APIs.

```mermaid
flowchart LR
    RAW["Raw German Passage"] --> TOK["Unicode Tokenizer (/p{L}p{M}+/gu)"]
    TOK --> FLT["Stopword & Length (>=3) Filter"]
    FLT --> LOOK{"Known Lexicon Lookup"}
    LOOK -->|"Direct Hit"| OUT["Resolved Lemma + Gender + Translation"]
    LOOK -->|"Miss: Capitalized"| NLEM["Noun Lemmatizer (-innen, -en, -rn/-ln, irregular -e guard)"]
    LOOK -->|"Miss: Lowercase"| VLEM["Verb Lemmatizer (Irregular Map + Präteritum / Participle)"]
    NLEM --> RELOOK{"Second Lexicon Lookup"}
    RELOOK -->|"Hit"| OUT
    RELOOK -->|"Miss"| GEN["Deterministic Suffix Gender Rules (-ung, -heit, -chen, -or)"]
    GEN --> OUT
    VLEM --> OUT
    RAW2["Spoken / Target Word Pair"] --> KP["Kölner Phonetik Encoder (Postel Rules)"]
    KP --> LEV["Levenshtein Distance -> 0..100 Similarity"]
```

Key invariants verified by [`tests/nlp.test.mjs`](../tests/nlp.test.mjs):
- **Unicode-safe word extraction:** Matches contiguous Unicode letter runs (`[\p{L}\p{M}]+`) instead of ASCII `\b` boundaries, preventing umlaut-initial words (`Über`, `Übung`, `Öffnungszeit`, `Ärztin`) from splitting mid-word.
- **Morphological guards:** Reduces feminine role plurals (`Lehrerinnen -> Lehrerin`, `Kellnerinnen -> Kellnerin`) before general `-en` stripping while preserving irregular `-e` singulars (`Käse`, `Straße`, `Ende`).
- **Kölner Phonetik (`koelnerPhonetik`):** Implements Hans Joachim Postel's phonetic coding rules (`ä/ö/ü/ß` normalization, context-sensitive `c/p/d/t/x` mappings, adjacent deduplication, non-leading `0` stripping) paired with symmetric Levenshtein similarity (`getPhoneticSimilarity`).

---

## 3. Offline PWA, Storage & Security Boundary

```mermaid
flowchart TD
    UI["index.html + Precompiled CSS + 18 ES Modules"] --> SW["Service Worker (sw.js v7.7.2)"]
    SW --> SC["STATIC_CACHE (App Shell, Fonts, Icons, JS, CSS)"]
    SW --> DC["DATA_CACHE (a1/a2/b1 wordlist.json + 3,149 WebP Assets)"]
    UI --> IDB["IndexedDB (antigravity-store / keyval: Normalized Lexicon)"]
    UI --> LS["localStorage (FSRS Card States, Theme, Preferences)"]
    LS --> SYNC["Portable Backup (JSON Export / Base64 Sync Key)"]
    UI -.->|"Opt-in New Tab Only"| GHI["GitHub Issues Draft (Zero Relay, connect-src 'self')"]
```

### Storage & Security Invariants
- **Strict self-hosted CSP:** `default-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; form-action 'self'`. Zero third-party CDNs, analytics, or form relays.
- **Zero-touch updates without data loss:** Bumping `CACHE_VERSION` in `sw.js` refreshes only Cache Storage (`deutschsphere-static-*` and `deutschsphere-data-*`); learner progress in `localStorage` and `IndexedDB` remains untouched across releases.
- **Data & copyright gates:** `scripts/validate_data.py` enforces schema integrity, unique IDs, zero broken or duplicated image references, and doc/data count parity (`3,231`). `scripts/check_example_originality.py` checks all 3,231 authored example sentences against 71,691 salted 6-word source shingles (`0` verbatim matches).

---

## 4. Runtime Module Inventory

| Module | Responsibility |
| :--- | :--- |
| `app.js` | Application bootstrap, theme/level initialization, Service Worker registration, view orchestration |
| `sw.js` | Split cache-first Service Worker (`STATIC_CACHE` + `DATA_CACHE`), background precaching, update broadcast |
| `js/fsrs.js` | Pure ESM FSRS-5-based scheduler, retrievability curve, Leitner migration |
| `js/nlp.js` | Unicode German tokenizer, noun/verb lemmatizer, suffix gender rules, Kölner Phonetik + Levenshtein |
| `js/state.js` / `js/idb-keyval.js` | Reactive app state, DOM registries, IndexedDB wordlist cache, `localStorage` persistence |
| `js/flashcards.js` / `js/search.js` | Card deck rendering, noun gender cues, operator search (`is:noun`, `gender:die`, `srs:due`, `/regex/`) |
| `js/immersion.js` / `js/quiz.js` | Immersion Lab text ingestion UI, bidirectional multiple-choice and umlaut-keyboard spelling quizzes |
| `js/phonetics.js` / `js/phoneme_guides.js` / `js/audio.js` | Phonetik-Spiegel Web Speech scoring, waveform display, phoneme guides, dual-voice DE/EN TTS loop |
| `js/backup.js` / `js/events.js` / `js/router.js` | JSON and Base64 Sync Key export/import, keyboard/swipe handlers, GitHub Issue feedback handoff, hash routing |
| `js/foic-preinit.js` / `js/telemetry.js` | Pre-paint level init (CSP-safe external script), local-only in-memory error boundary logging |
