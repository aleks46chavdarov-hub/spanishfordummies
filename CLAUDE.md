# CLAUDE.md — Project instructions

> Claude reads this file at the start of every session. It is the source of truth for
> *what* we are building, *how* we build it, and *what "done" means*.
> Update it when a decision changes (and log the change in `docs/DECISIONS.md`).

---

## 1. Product in one sentence

A personal, installable web app (PWA) that is **the best notebook for learning Spanish (Spain)**:
capture words in seconds (typed or from a photo), keep them organised by lesson,
review them with a modern spaced-repetition algorithm, and see on a calendar where your knowledge stands.

**Name:** **Español for Dummies** (owner's choice, personal non-commercial use). Home-screen short name: **Español**.
Do not imitate the trade dress of the Wiley "For Dummies" books (yellow/black covers, the "Dummies man" character).
Our own visual identity is in §6.

**User:** one adult learner (the owner), taking Spanish lessons, native Bulgarian speaker who also uses English.
- Uses it **almost entirely on iPhone**, installed to the home screen (Safari PWA). Desktop is secondary.
- Translations in **English and Bulgarian**. The learner chooses which one to study: ES↔EN or ES↔BG.
- Variant: **Spain Spanish** (vosotros, Spain vocabulary, `es-ES` voice).
- Level: unknown for now. The owner will send their notes later; we estimate the level from them.

---

## 2. Product principles (in priority order)

1. **Capture is sacred.** Adding a word must take under 5 seconds from anywhere in the app.
   Never lose input: autosave drafts, work offline, undo instead of "Are you sure?" dialogs.
2. **It's *my* words.** Content comes from the learner's own lessons, not a generic course.
   Personal context (lesson, date, example sentence, photo) is kept with every word.
3. **Short, honest review.** Review sessions are short (default 20 cards, about 5 minutes) and scheduled by FSRS.
   **No streaks, no guilt mechanics.** Progress is shown on a calendar plus level indicators instead.
4. **Spanish-aware everywhere.** Accents, ñ, ¿¡, gender/articles, verb forms, vosotros: handled properly.
5. **Calm, premium, iPhone-native feel.** Like a beautiful paper notebook. Thumb-friendly, accessible (WCAG 2.2 AA), fast, offline.
6. **Free forever.** No paid services, no API keys. Everything runs on the phone or uses free, keyless services.
7. **Iterate.** The owner expects to refine features as we go. Ship small, show it, adjust.

---

## 3. Feature scope

### MVP
- **Quick Add**: type a Spanish word (or EN/BG). **Only the Spanish is required**: the kind of word, gender and article are
  worked out as you type (tap "Change" to set them), and the study-language translation is suggested when online (see §7).
  EN, example, lesson, notes and tags are optional ("More"). Everything stays editable. Duplicate warning.
  The unfinished word is kept on the phone and comes back if the app closes or updates (`src/lib/draft.ts`).
- **Word page** (tap any word): gender with the reason, el/la · un/una · singular/plural, adjective forms, verbs regular or
  irregular with the present tense (irregular part underlined), a simple example sentence (bundled, offline), dictionary links.
  Worked out on the phone by `src/lib/grammar.ts` + `lexicon.ts` (rules + exceptions), never by paid AI.
- **Photo / bulk capture (free)**, with three ways in:
  1. **Paste a list**: the user copies text from a photo with iPhone **Live Text** (Camera/Photos → select text → Copy),
     pastes it, and the app parses lines like `la casa - house - къща` into a **checkbox review list**.
  2. **On-device OCR** with Tesseract.js (Spanish + Bulgarian models, lazy-loaded, cached offline). Good for printed text, weak on handwriting.
  3. **ChatGPT bridge**: the app copies a ready-made prompt; the user sends it plus the photo to ChatGPT (free account works).
     ChatGPT returns a formatted list, which the user pastes back in way 1. Best for handwriting.
  The original photo can be attached to the lesson.
- **Notebook**: browse by Lesson, Tag, Type, Status (new/learning/known). Instant search that ignores accents
  (`manana` finds `mañana`) in ES, EN and BG (Cyrillic).
- **Lessons** (its own tab): date, title/topic, free-form notes (grammar, teacher tips), photos, files, words.
  The Lessons page shows what you're studying now (with one-tap Photo · File · Word · Recap and matching practice),
  where you're at (course level, known words, grammar practice scores per topic), the grammar sheets plus your own files,
  and every lesson by month. Files (Word, PDF, PowerPoint, Excel, text, pictures, recordings) are kept with a lesson or in
  the grammar library; Word files open inside the app with their headings, tables and colours; search covers notes,
  sheets, file names and the text inside files; "Find words" turns a file's lines into the paste-list check screen.
- **Review (flashcards)**: FSRS (`ts-fsrs`). The user picks the language (EN or BG) and the direction (ES→X, X→ES, mixed).
  Modes: flip, type the answer (accent-tolerant but flags "mind the accent"), multiple choice. `es-ES` pronunciation
  (best Spanish voice picked automatically; Settings → Pronunciation to choose and test one).
  New cards: the learner's own words (typed, pasted, scanned) come before imported ones (the starter pack).
- **Progress, with a calendar instead of streaks**: a month calendar where each day shows lessons attended, words added and
  reviews done (tap a day to see details). Also: total words, known words, retention, mastery per lesson,
  trouble words, and an estimated CEFR level band that we calibrate together.
- **Accent bar**: buttons for á é í ó ú ü ñ ¿ ¡ above Spanish inputs.
- **Backup**: export/import everything as a JSON file (saved to iPhone Files / iCloud Drive). Import from CSV/Excel/text.
- **Phone & computer** (`/sync`, Settings → first item, desktop sidebar): Send the whole notebook as a file (AirDrop / iCloud Drive /
  Downloads), Get it on the other device, which merges it (`importBackup`): new things added, newest change wins (`updatedAt`
  stamped by Dexie hooks), reviews from both kept, deletions travel (`deletions` table), nothing lost. The file is also a backup.
- **Offline + installable** on iPhone.

### What the owner's notes show (reviewed 2026-12-11)
The notes are mostly Bulgarian ↔ Spanish, from Modules 1–2 of a course (estimated **level: A1, second half**).
They mix vocabulary, grammar sheets (rule → table → examples → "Капани"/traps), conjugation tables and exercises.
So the app also needs:
- **Grammar sheets**: a section with the owner's rules, tables, examples and traps, linked to words. Traps become flashcards too.
- **Verb trainer**: present-tense conjugation drills (yo … ellos, incl. vosotros) for regular -ar/-er/-ir, reflexive,
  stem-changing ("shoe" verbs e→ie, o→ue, e→i, u→ue), -zco, irregular "yo" (-go) and fully irregular verbs (ser, estar, ir…).
  Regular forms are generated by code; irregular ones come from a bundled table.
- **Exercise types** like the owner's homework: fill in the blank, translate BG→ES, choose (ser/estar, hay/tener, un/—, a+el=al),
  matching, and a mixed "self-check" quiz.
- **Numbers & time trainer**: random numbers (0–12 000) and clock times to write in Spanish, checked automatically, with infinite variety.
- **Gendered pairs** in one entry: médico/médica, español/española, encantado/encantada (a `feminine` field).
- **Mixed-alphabet guard**: warn when a Spanish field contains Cyrillic look-alike letters (а, е, о, с, р…).
  This is easy to do by accident on a Bulgarian keyboard, and it breaks search and answer checking.
  Typed answers and Notebook search treat look-alikes as Latin letters (answers get a note to switch the keyboard).
- Bulgarian is the main translation language, so the default study language is **BG**. EN is optional.

### Later
- ~~Optional sync through backup files~~ (done: Phone & computer). Automatic sync needs an account or a key: only if the owner asks.
- ~~"Before class" recap~~ (done: Review → Before class, or a lesson's "Recap these words"). Voice capture (iOS dictation already works in inputs).

### Non-goals
Social features, leaderboards, streaks, paid AI, native App Store app.

---

## 4. Tech stack (change only with a logged decision)

| Concern | Choice |
|---|---|
| Framework | **Vite + React + TypeScript (strict)** |
| Styling | **Tailwind CSS v4** + design tokens (CSS variables), light + dark |
| UI primitives | Radix UI where needed (dialogs, menus), components owned in repo |
| Icons | **Lucide** (never AI-generated images for UI icons) |
| Local data | **Dexie.js (IndexedDB)**, local-first, `navigator.storage.persist()` |
| Spaced repetition | **ts-fsrs** |
| PWA | **vite-plugin-pwa** (Workbox), offline app shell |
| Routing | React Router (`BrowserRouter` with `basename` = Vite `BASE_URL`, `404.html` SPA fallback) |
| OCR | **Tesseract.js** (lazy-loaded, self-hosted, Spanish + Bulgarian traineddata, cached offline on first use) |
| Translation suggestions | Free keyless API (MyMemory) called from the browser, only when online; manual entry always works |
| Pronunciation | Web Speech API, `es-ES` voice |
| Hosting | **GitHub Pages**, deployed by GitHub Actions on every push to `main` |
| Tests | Vitest + Testing Library; Playwright screenshots (iPhone emulation + desktop) |
| Quality | oxlint, `tsc -b`, axe checks |

Fonts (self-hosted through `@fontsource`, work offline, **must include Cyrillic** for Bulgarian):
**Bricolage Grotesque** (headings; no Cyrillic, so Bulgarian falls back to Inter), **Inter** (UI/body) and **Caveat**
(handwritten lines such as "¡Buenos días!").

---

## 5. Data model (initial; evolves via Dexie migrations)

```ts
Entry {
  id, spanish, en?: string, bg?: string,
  type: 'noun'|'verb'|'adjective'|'adverb'|'phrase'|'expression'|'other',
  gender?: 'm'|'f'|'mf', article?: 'los'|'las' (plural-only nouns), feminine? (médico → médica), plural?,
  exampleEs?, exampleEn?, exampleBg?, notes?, tags: string[], lessonId?,
  source: 'typed'|'paste'|'ocr'|'import', createdAt, updatedAt, archived: boolean
}
Card { id, entryId, lang: 'en'|'bg', direction: 'from-es'|'to-es', fsrs: <ts-fsrs Card>, suspended, updatedAt? }
  // Created only for languages that have a translation.
ReviewLog { id, cardId, rating, reviewedAt, elapsedMs, mode }
Lesson { id, date, title, notes, photoIds (rebuilt from its photos on merge), createdAt, updatedAt? }
GrammarSheet { id, order, title, subtitle?, blocks: (h | p | tip | table | ex | trap)[], tags }
Photo { id, blob (≤ 2000 px), thumb? (360 px), lessonId?, createdAt }
LessonFile { id, lessonId? (none = grammar library), name, type, size, blob (≤ 25 MB), kind: 'word'|'pdf'|'slides'|'sheet'|'text'|'image'|'audio'|'other', text? (read once, for search), createdAt }
PracticeLog { id, topic ('ex:<topic>', 'verb:<group>', 'num:<mode>'), right, at }   // grammar practice scores
Deletion { id: '<table>:<key>', table, key, at }   // remembered so the other device deletes it too (DB v5)
// updatedAt (entries, cards, lessons, grammarSheets, files) is stamped automatically on every change (db.ts hooks).
DayLog (derived from logs, for the calendar)
Settings { studyLang: 'en'|'bg', direction, targetRetention: 0.9, dailyNewLimit, sessionSize, theme }
```
- Accent-insensitive comparisons: `s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()`.
  Careful: NFD would turn Bulgarian **й** into **и**. Normalise Spanish/Latin text only, or recompose Cyrillic.
  Stored text always keeps its accents.
- Every schema change = a Dexie version bump with a migration. Never drop user data.
- Backup/starter-pack file format: `src/lib/backup.ts` (`format: 'espanol-for-dummies'`, version 3 adds lesson photos, version 4 adds lesson files and practice logs,
  version 5 adds deletions and the sending device). Import merges: nothing is lost, only a newer version replaces yours, deleted things stay deleted.
  Anything that deletes must call `rememberDeleted` (and Undo `forgetDeleted`) in the same transaction.
- The owner's starter pack is generated outside the repo (private) and imported on the phone.

---

## 6. UX / UI standards

**Identity (2026-12-14, the owner's "Mi Cuaderno" design):** a school notebook (cuaderno de cuadrícula): graph-paper page
(24 px squares), ink-blue type and buttons, highlighter-yellow marks (active tab, chips, the answer on a flashcard).
Palette: Paper `#F5F7FC`, Grid `#DCE4F4`, Ink `#16204A`, Ink blue `#2C42C8` (primary), Highlighter `#FFD84A`,
Green `#1B8657` (success), Red `#B42B26` (error). Dark mode: deep navy page `#0E1230`, light text, `#8496FF` primary.
All text meets AA contrast. Tokens live in `src/styles/index.css`.

**Navigation (iPhone):** bottom tab bar `Today · Words · Grammar · Notes · Progress` (Notes = the lessons page, `/lessons`).
A floating round **+** above the tab bar opens the Add sheet (Type · Paste list · Photo). Review starts from Today's main card;
Review options, Useful phrases, Phone & computer and Settings are under **More** (… on Today).
Words and Grammar each have "Photo or file": words marked in red or yellow come in first (`src/lib/marked.ts`);
a grammar photo becomes a grammar sheet (tag `mine`, deletable) and the photo is kept in the library. Desktop: left sidebar with the same areas, plus shortcuts (`N` new, `/` search, `Space` flip, `1–4` rate).

**iPhone specifics (must-do):**
- `viewport-fit=cover` and safe-area padding (`env(safe-area-inset-*)`) around the notch and home indicator.
- Inputs use a font-size of **≥ 16px** (otherwise iOS zooms in). Use correct `lang`, `autocapitalize`, `autocorrect` and `inputmode` per field
  (Spanish fields: `lang="es"`, autocorrect off).
- Apple touch icon (180px), `apple-mobile-web-app-capable`, status bar style, theme-color for light and dark.
- Camera: `<input type="file" accept="image/*" capture="environment">`.
- `speechSynthesis` only starts from a user tap.
- Data lives in the **installed** app's storage: always open it from the home-screen icon. Remind the user to export backups
  (a monthly gentle reminder in Settings, not a nag). In iPhone Safari, Today shows how to add the app to the Home Screen
  (Safari keeps a separate notebook).

**Illustrations** appear on everyday screens too (Today's main card, the grammar sheets, Progress, a lesson's photos),
not only on empty states. In dark mode they sit on a cream card.

**Every screen:** a designed empty state (illustration, one sentence, one action), skeletons for loads over 300 ms,
error states with a recovery action, undo toasts for destructive actions.

**Feel:** 4/8px spacing, 14–20px radii, soft shadows, generous whitespace. Motion 150–250 ms ease-out,
card flip about 300 ms, respect `prefers-reduced-motion`. Tap targets ≥ 44px; primary actions in the thumb zone.
Gender cue: masculine = ink chip "el", feminine = terracotta chip "la" (text always present, not colour alone).

**Copy tone:** friendly, short, encouraging. UI in English with small Spanish touches ("¡Bien hecho!").

---

## 7. Free-only rules

- **No paid APIs, no API keys, no backend.** The app is a static site on GitHub Pages.
- Free external services (e.g. the MyMemory translation API) are called from the browser only when online, only send the single word/phrase,
  and must fail gracefully: manual entry always works. Cache results locally.
- Heavy assets (Tesseract model) are lazy-loaded and cached for offline use.
- Example sentences are open data (Tatoeba via manythings.org/anki, CC BY 2.0), bundled by `scripts/build-examples.mjs`
  and credited in Settings → About and the README.
- The owner has ChatGPT (and a friend with ChatGPT Pro). Use it as an optional "bridge": the app generates prompts, and the user pastes back the results.

---

## 8. Workflow rules for Claude

- Small, reviewable steps; clear commit messages. **Push to `main`** once checks pass (the owner's choice). Every push deploys.
- Before calling something done: `npm run check` (typecheck + lint + tests + build).
- For UI changes: take Playwright screenshots with **iPhone emulation (390×844)** and desktop 1440×900, light and dark mode, then look at them.
  Run axe on new screens.
- Keep `docs/DECISIONS.md` and `docs/ROADMAP.md` up to date.
- Never commit secrets or the owner's personal study files/photos (the repo is public; personal data lives only in the app on the phone).
- Ask before adding a major dependency or changing §4.
- Image assets: prompts live in `docs/IMAGE_PROMPTS.md` (+ PDF/TXT copies). Originals live in `design/illustrations/`;
  `python3 scripts/build-assets.py` (Pillow + numpy) generates `src/assets/illustrations/*.webp` (white → transparent),
  the icons in `public/brand/` and the paper grain. Show art with the `<Art>` component (cream card in dark mode).
- Explain things in plain language. The owner is the product owner, not a developer.

---

## 9. Roadmap

See `docs/ROADMAP.md` for the live checklist.
0. Foundations · 1. Notebook core · 2. Your material + bulk/photo capture · 3. Review (FSRS) ·
4. Progress calendar + level · 5. Backup/sync · 6. Extras.

Definition of done for each phase: works on iPhone (installed) and desktop, offline where it applies, checks pass,
screenshots reviewed, deployed to GitHub Pages, and the owner told what to try.
