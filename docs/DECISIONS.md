# Decisions log

| Date | Decision | Why |
|---|---|---|
| 2026-12-11 | Local-first PWA (Vite + React + TS), not a native app | One codebase, installable on iPhone, offline, free |
| 2026-12-11 | FSRS (`ts-fsrs`) for scheduling, not SM-2 | Better recall prediction and fewer reviews for the same retention; Anki now offers FSRS |
| 2026-12-11 | Personal study files are never committed | The repo is public |
| 2026-12-11 | Name: "Español for Dummies" (owner's choice); our own visual identity, no Wiley trade dress | Personal, non-commercial use |
| 2026-12-11 | iPhone-first; secondary desktop | Owner uses it mostly on iPhone |
| 2026-12-11 | Translations in EN **and** BG; the learner chooses the study language | Owner is a Bulgarian speaker who also uses English |
| 2026-12-11 | Spain Spanish (`es-ES`, vosotros) | Owner learns Spain Spanish |
| 2026-12-11 | **Free only**: no paid APIs, no backend. Photo capture = Live Text paste + Tesseract.js + ChatGPT bridge | Owner's budget; vision LLM API dropped |
| 2026-12-11 | Hosting on **GitHub Pages** via Actions; push to `main` deploys | Free, no extra accounts, Claude can deploy it |
| 2026-12-11 | No streaks; a progress **calendar** + level estimate instead | Owner's preference |
| 2026-12-11 | Fonts Lora + Inter (both with Cyrillic), replacing Fraunces | Fraunces has no Cyrillic glyphs for Bulgarian |
| 2026-12-11 | Linter is oxlint (the current Vite template default), not ESLint | Faster, zero config |
| 2026-12-11 | Default study language BG; grammar sheets, verb trainer, numbers & time trainer and homework-style exercises added to scope | The owner's notes (A1, Modules 1–2) are BG↔ES and mix grammar, conjugation and exercises |
| 2026-12-11 | The owner's notes become a private import file, never committed | The repo is public |
| 2026-12-11 | Illustrations: originals kept in `design/illustrations/`; `scripts/build-assets.py` makes WebP (white → transparent), icons and paper grain | The generated art came on white; baking transparency in works on every background and needs no CSS blend tricks |
| 2026-12-11 | In dark mode illustrations sit on a cream "paper card" | Warm painted art on deep navy looks intentional instead of washed out |
| 2026-12-11 | First-run welcome tour (hero + 3 slides, ends with "Import my starter pack") shown only when the notebook is empty | Fast start on a fresh phone; never bothers an existing notebook |
| 2026-12-11 | Skipped the dark icon and "no search results" images | Owner's call: not essential. The light icon is used everywhere; search uses a small icon state |
| 2026-12-11 | ts-fsrs **v6** with the FSRS-7 model (pinned), 90% target retention, fuzz on; loaded only when reviewing | Latest algorithm; pinning keeps existing cards on the same model if the library default changes |
| 2026-12-11 | Cards per word × language × direction (id `entry|lang|direction`); in "Both" mode a new BG→ES card waits until the ES→BG card was seen once (another day) | Recognition before production; no two cards of one word in a session |
| 2026-12-11 | Defaults: 20 cards per session, 10 new cards per day, direction Both, mode Flip | Short honest sessions (~5 min); 352 starter words take about a month to introduce without overload |
| 2026-12-11 | Typed answers: accents forgiven but flagged, wrong article = "almost", 1 typo (2 for long words) = "almost"; the app suggests a rating, the learner decides | Encouraging but honest; FSRS needs the learner's own judgement |
| 2026-12-11 | Backup format v2 adds cards + review logs; import only adds progress for words it adds | Never lose or overwrite review history |
| 2026-12-11 | CI on Node 24 | ts-fsrs v6 requires Node ≥ 24 |
| 2026-12-11 | Paste a list is a two-step full screen (paste → check words), not a sheet | Lists need room to review and edit; nothing is added until the learner confirms |
| 2026-12-11 | "From a photo" = Live Text + ChatGPT bridge guide on the same screen; on-device OCR later | Free and works today; Live Text is excellent for print, ChatGPT for handwriting |
| 2026-12-11 | Conjugation engine: rules for regular verbs, explicit lists for stem-changers (no guessing: presentar stays regular), tables for irregulars; compounds only for safe roots (mantener, devolver, despedir…) | Correctness over coverage; every verb from the owner's notes verified |
| 2026-12-11 | Verb trainer uses the notebook's verbs plus ~28 essential ones; no FSRS for conjugations (drills, not cards) | Keeps flashcards about vocabulary; drills are quick, repeatable practice |
| 2026-12-11 | Secondary screens (welcome, flashcard session, paste list, trainers, progress, settings, lesson, grammar) load on demand; Today/Notebook/Review load with the app | Main bundle under 500 KB → faster start on the phone; everything is still precached for offline |
| 2026-12-11 | Word status: New (never reviewed) · Learning · Known (any card remembered 3+ weeks); Notebook filter + Progress use the same rule | One honest definition everywhere |
| 2026-12-11 | Level shows two things: the course level (from the notes, editable: A1 first/second half … C2) and a vocabulary band from known words (A2 ≈ 600, B1 ≈ 1 200, B2 ≈ 2 500, C1 ≈ 4 500, C2 ≈ 8 000) | CEFR is about skills, not word counts; the course level stays the main estimate, vocabulary is a guide that grows with real progress |
| 2026-12-11 | "Remembered" = share of reviews (not first sightings) answered Hard/Good/Easy in the last 30 days; Tricky words = lapses + "Again" in 60 days, at least 2, known words excluded | Simple, explainable numbers; no streaks or guilt |
| 2026-12-11 | Backup reminder: Settings always shows "Last backup"; Today shows one calm card only when a backup is overdue (30 days, or never once the notebook is a week old) and something changed; "Later" hides it for 14 days | Data lives only on the phone; a gentle monthly nudge protects it without nagging |
| 2026-12-11 | Exercises: a bundled bank (116 choice items in 14 topics, 34 verb gaps, 30 translations) written fresh for the app, following the topics of the owner's grammar sheets; plus exercises generated from the notebook (el / la with the learner's nouns, match the pairs) | The notes have few example sentences; generic A1 sentences can be public, the owner's homework stays private |
| 2026-12-11 | Verb-gap answers come from the conjugation engine (tested), not typed by hand | One source of truth; no typos in answers |
| 2026-12-11 | Sentence checking: punctuation/capitals ignored, subject pronoun optional, accents forgiven but flagged, small typo = "almost"; several accepted answers per sentence | Encouraging but honest, like the flashcards |
| 2026-12-11 | Grammar sheets get a "Practise this" link chosen from keywords in the title (ser/estar, hay, предлози, часът…) | Works with any imported sheet; no personal data in the code |
| 2026-12-11 | Feminine nouns with a stressed a- (agua, aula, hambre…) show and expect el / un, and keep the feminine colour | Correct Spanish ("el agua fría"); the notebook had "la agua" |
| 2026-12-11 | Word-list files (CSV / TSV / text / Excel .xlsx) open in the Paste-a-list check screen; no spreadsheet library: .xlsx is unzipped with the browser's DecompressionStream and read with DOMParser; old .xls / .numbers → "export as CSV" | No new dependency (the npm "xlsx" package is outdated with known issues); every import is checked before adding |
| 2026-12-11 | Toasts also show on full-screen pages (at the top, clear of the main buttons) | Messages like "Prompt copied" were invisible outside the tab-bar pages |
| 2026-12-12 | On-device photo scan: Tesseract.js 7 with the Spanish + Bulgarian `best_int` LSTM models, served from our own site under `/ocr/<version>/` (no CDN). Not precached: the service worker caches the files on the first scan (about 7.5 MB: engine 3.9 + models 3.5) and then works offline; no second copy in IndexedDB; photos scaled to at most 2000 px | Free and private (the photo never leaves the phone). Precaching would make every install ~10 MB heavier for an occasional feature. The versioned folder keeps an engine update from mixing with an old cached copy |
| 2026-12-12 | After a scan the app goes straight to "Check the words" ("Edit text" shows what was read); in the Bulgarian part, words read with Latin look-alike letters are turned back into Cyrillic (си read as "cu") | Fewest taps; the reader sometimes mixes the alphabets in short words, which would break search and answer checking |
| 2026-12-12 | Words keep where they came from: typed, paste, import (files) or ocr (photo scan) | The data model always had it; useful later for spotting scan mistakes |
| 2026-12-12 | Lesson photos are kept at most 2000 px (JPEG, ~0.1–0.6 MB) with a 360 px thumbnail; small JPEGs are kept as they are | Sharp enough to read notes, small enough to keep many on the phone and in backups |
| 2026-12-12 | Backups are format version 3: lesson photos included as text (data: URLs). Importing adds new photos to their lesson and never replaces one you have; older backups still import | Re-adding the app to the Home Screen erases its data: photos must survive through the backup like everything else |
| 2026-12-12 | The photo viewer closes after "Delete photo", so the Undo message is visible | Messages can't show above a full-screen dialog |
| 2026-12-12 | The list reader skips numbered page headings ("Lección 5: la familia", "Unidad 2", "Урок 3") | Scanned handouts start with them; they are not words |
| 2026-12-12 | "Before class" recap = a flashcard round of one lesson's words (all of them, due or not, new or not; up to the session size; words not known yet first). Answers count as normal FSRS reviews | Refreshes exactly what the next class builds on; FSRS handles early reviews correctly, so no separate "cram" mode is needed |
