# Español for Dummies — a personal Spanish notebook

A personal, installable web app for learning Spanish alongside real lessons:
capture words by typing or photographing your notes, organise them by lesson,
review them with spaced repetition (FSRS), and track your progress.

- **Project instructions:** [`CLAUDE.md`](CLAUDE.md)
- **Kickoff prompt:** [`docs/KICKOFF_PROMPT.md`](docs/KICKOFF_PROMPT.md)
- **Image prompts (ChatGPT):** [`docs/IMAGE_PROMPTS.md`](docs/IMAGE_PROMPTS.md)
- **Decisions log:** [`docs/DECISIONS.md`](docs/DECISIONS.md)

**Live app:** https://aleks46chavdarov-hub.github.io/spanishfordummies/

Status: Phases 0–5 done (notebook, paste/photo capture, FSRS flashcards, verb and numbers trainers, progress calendar, backups with a monthly reminder). Exercises, word-list import (CSV/Excel/text), on-device photo scanning (Spanish + Bulgarian, offline after the first scan), lesson photos, a before-class recap, a word page with grammar details and a Lessons page (your lessons, files and Word documents that open in the app, grammar scores, search across all your material) are in too. Latest: Phone & computer (one notebook on the iPhone and a computer: send it as a file, the other device merges it, nothing lost) and the illustrations on every main screen. New look (Dec 14): a graph-paper notebook with tabs Today · Words · Grammar · Notes · Progress, photo or file capture on Words and Grammar (words marked in red or yellow come in first), and useful phrases. Next: the next tenses when the course gets there.

## Credits

- Example sentences: [Tatoeba](https://tatoeba.org), as prepared by [manythings.org/anki](https://www.manythings.org/anki/)
  (Creative Commons Attribution 2.0). Built into the app by `scripts/build-examples.mjs`.
- Translation suggestions: [MyMemory](https://mymemory.translated.net) (free, keyless; only the single word is sent).
- Photo scanning: [Tesseract.js](https://tesseract.projectnaptha.com), on the device.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run check    # typecheck + lint + tests + build
```
