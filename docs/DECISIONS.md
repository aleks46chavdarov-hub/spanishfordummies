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
