# Roadmap

## Phase 0 — Foundations
- [x] Vite + React + TS scaffold, Tailwind v4, design tokens (light/dark), Lora + Inter fonts
- [x] App shell: iPhone bottom tab bar (safe areas) + desktop sidebar; 5 sections with empty states
- [x] Dexie database v1 + persistent storage request
- [x] PWA: manifest, apple-touch-icon, offline app shell
- [x] Brand art: real app icon + 11 illustrations (welcome tour, empty states, Grammar header, offline notice, practice cards), paper grain
- [x] GitHub Actions: checks + deploy to GitHub Pages

## Phase 1 — Notebook core
- [x] Quick Add sheet (ES + BG/EN, type, article, feminine form, plural, examples, tags, lesson), duplicate warning, accent bar
- [x] Cyrillic look-alike guard with one-tap Fix / "Move to Bulgarian"
- [x] Notebook list, accent-insensitive search (ES/BG/EN), type + topic filters, sort, edit, delete with undo
- [x] Lessons (date, title, autosaved notes, words, delete with undo)
- [x] Lesson photos: camera or library, thumbnails, full-screen viewer (swipe, tap to zoom), "Scan words", delete with undo; a scanned photo can be kept with its lesson; included in backups
- [x] Desktop shortcuts: N new word, / search, Space flip, 1–4 rate
- [x] Grammar sheets viewer (tables, examples with audio, traps)
- [x] `es-ES` pronunciation
- [x] Import (starter pack / backup) and backup export (share sheet → Files/iCloud)
- [x] Free translation suggestions (MyMemory, online only). Not yet verified on a real device

## Phase 2 — Your material + bulk/photo capture
- [x] Review the owner's existing notes → level estimate: A1 (second half); new needs listed in CLAUDE.md §3
- [x] Starter pack built from the notes (352 words + 12 grammar sheets), delivered as a private import file, not committed
- [x] Grammar sheets section (rule, table, examples, traps)
- [x] Verb trainer (present tense, vosotros): regular, reflexive, shoe verbs, -zco, -go, irregular; one form or whole table; rule hints
- [x] Numbers & time trainer: number → words (up to 12 000), words → number (with audio), clock → Spanish time (y cuarto, menos cuarto, de la tarde)
- [x] Exercises: self-check (12 mixed), choose the right word (14 topics), verbs in context, translate BG/EN→ES, el / la with your nouns, match the pairs; "Practise this" on grammar sheets
- [x] Paste a list with checkbox review (Live Text workflow): articles, gender pairs, plural-only nouns, verb/phrase guess, look-alike fix, duplicates, lesson, undo
- [x] Importer for word lists: CSV / TSV / text / Excel .xlsx (header columns mapped, else languages detected) → checked in Paste a list; also via Settings → Import a file
- [x] On-device photo scan (Tesseract.js, Spanish + Bulgarian, self-hosted): Camera / Photos → check list; offline after the first scan; fixes Bulgarian words read with Latin letters
- [x] ChatGPT bridge prompt (copy prompt → ChatGPT with photo → paste the answer)

## Phase 3 — Review
- [x] FSRS-7 (ts-fsrs v6, lazy-loaded): one card per word × language (BG/EN) × direction, created automatically
- [x] Session: due first, then new words (daily limit), one card per word, "Again" comes back in the same session, undo
- [x] Answer by flipping, typing (accent-tolerant with "mind the accent", article/gender check, typo = "almost") or multiple choice
- [x] Review screen (counts, language, direction, mode), Today "cards ready", Settings (session size, new per day)
- [x] Review progress included in backups (format v2); calendar shows review days; "Known" words count
- [ ] Verify on the owner's iPhone (voice, keyboard, feel) and tune

## Phase 4 — Progress
- [x] Calendar: dots for lessons, words added and reviews; tap a day for details (lesson links, words added, cards reviewed, % remembered, minutes)
- [x] Stats: words, known, lessons, remembered (last 30 days); tiles open the matching Notebook view
- [x] Level: course level from the notes (editable) + vocabulary band from known words
- [x] Mastery per lesson (known / learning / new) and tricky words (tap to edit)
- [x] Notebook filter: All · New · Learning · Known
- [ ] Calibrate the level together with the owner as the course moves on

## Phase 5 — Backup
- [x] JSON export/import to Files/iCloud
- [x] Gentle monthly backup reminder (Today card when overdue, "Later" = 2 weeks; last backup date in Settings)

## Phase 6 — Extras
- [x] Before-class recap: the latest lesson's words as a short flashcard round (Review screen card, or "Recap these words" on any lesson), whatever their schedule
- [x] Word page (tap any word): kind of word, gender with the reason, el/la · un/una · singular/plural table, a + el = al; adjective forms; verbs: regular or irregular (shoe verb, -go, -zco…), present tense with the irregular part underlined, "Practise verbs like this"; a simple example sentence (Tatoeba, offline) with Another / Keep it / In Bulgarian; dictionary links (RAE, WordReference)
- [x] Relaxed Add form: only the Spanish is required; kind of word, gender and article worked out as you type ("Change" to set them); Bulgarian suggested automatically when online ("Suggested · check it"); English, example, lesson, notes under "More"
- [x] One-time repair of words saved with the old form (escuchar saved as a noun → verb; "la casa" typed in the field → casa, feminine); pasted lists use the same engine
- [x] Flashcard backs show the grammar at a glance (la casa → las casas; Regular -ar verb · yo escucho)
- [ ] More tenses as the course advances (with the owner)

## Phase 7 — Lessons page (the owner's request, 2026-12-12)
- [x] A Lessons tab of its own (phone tab bar: Today · Notebook · (+) · Review · Lessons; Progress opens from Today's calendar icon and the Lessons page)
- [x] Now studying: the latest lesson with its date ("Today", "3 days ago"), words, photos, files, how well its words are known, one-tap Photo · File · Word · Recap, and "Practise this lesson" (this lesson's verbs, matching exercises)
- [x] Where you're at: course level, known words, lessons logged, and grammar practice scores per topic (weakest first, from the trainers and exercises), "Quick self-check"
- [x] Grammar: the grammar sheets plus your own files (a grammar library, or kept with a lesson)
- [x] Files for each lesson: Word, PDF, PowerPoint, Excel, text, pictures, recordings (up to 25 MB each); rename, move to another lesson or the library, delete with undo, share/open in another app
- [x] Word files open inside the app, drawn like the page: headings with a contents list, lists, tables (merged cells, the table's own design and colours), colours and highlights (kept readable), pictures, text boxes, links; slides and Excel sheets as text; PDFs shown as they are
- [x] "Find words" in a file → the Paste-a-list check screen (into its lesson)
- [x] Search across lesson notes, grammar sheets, file names and the text inside Word / PowerPoint / Excel / text files (accents ignored)
- [x] Verb trainer with only one lesson's verbs
- [x] Backups include files and practice scores (format v4); deleting a lesson keeps its files in the library
- [ ] Try with the owner's real Word files on the iPhone and tune

## Review round (the owner's request, 2026-12-12): pictures + gaps
- [x] The illustrations on everyday screens (Today card, grammar sheets, Progress, a lesson's photos); dark-mode size fixed on desktop
- [x] "Show the welcome tour" from Settings ends with "Back to my notebook" when the notebook has words
- [x] Your own new words come before the starter pack in Review
- [x] Answers and search forgive Bulgarian look-alike letters (with a note)
- [x] The unfinished new word comes back after the app closes or updates
- [x] iPhone Safari: how to add the app to the Home Screen (Safari keeps a separate notebook)
- [x] Settings → Pronunciation: choose and test the Spanish voice
- [x] Small fixes: no "Start your notebook" flash on Today, buttons that wrapped, contrast of "Open", keyboard-scrollable tables
- [x] With the owner: the Home Screen icon is the new one; they want the app on the computer too; pictures everywhere

## Phone & computer (the owner's request, 2026-12-13)
- [x] Merge engine: newest change wins, deletions travel, both devices' reviews kept, nothing lost (DB v5, backup v5)
- [x] "Phone & computer" page: Send to my computer / phone, Get from my computer / phone, steps for iPhone + Mac/Windows
- [x] Computer: welcome tour offers the iPhone's notebook; Today tip until the first one arrives; sidebar link
- [x] Checked with two browsers (iPhone + Mac): all of it across, then an edit, a deletion and a new word back
- [x] More pictures (Notebook, Review, Lessons, grammar sheets, Add menu)
- [x] ~~The 7 pictures that didn't arrive~~ (dropped by the owner, 2026-12-14)
- [ ] If sending by hand gets tedious: automatic sync (needs an account or a key; ask the owner)
- [ ] Next tense(s) in the verb trainer when the owner says what the course does next

## New look (the owner's request, 2026-12-14): "Mi Cuaderno"
- [x] Graph-paper notebook look, ink blue and highlighter yellow, new fonts
- [x] Tabs Today · Words · Grammar · Notes · Progress, floating +, More
- [x] Photo or file on Words and Grammar; words marked in red or yellow go to Words
- [x] Grammar photos saved as grammar sheets
- [x] Useful phrases
- [ ] Try marked-word scanning on the owner's real notes and tune the colour thresholds
