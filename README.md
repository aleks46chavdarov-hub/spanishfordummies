# Español for Dummies — a personal Spanish notebook

A personal, installable web app for learning Spanish alongside real lessons:
capture words by typing or photographing your notes, organise them by lesson,
review them with spaced repetition (FSRS), and track your progress.

- **Project instructions:** [`CLAUDE.md`](CLAUDE.md)
- **Kickoff prompt:** [`docs/KICKOFF_PROMPT.md`](docs/KICKOFF_PROMPT.md)
- **Image prompts (ChatGPT):** [`docs/IMAGE_PROMPTS.md`](docs/IMAGE_PROMPTS.md)
- **Decisions log:** [`docs/DECISIONS.md`](docs/DECISIONS.md)

**Live app:** https://aleks46chavdarov-hub.github.io/spanishfordummies/

Status: Phases 0–5 done (notebook, paste/photo capture, FSRS flashcards, verb and numbers trainers, progress calendar, backups with a monthly reminder). Exercises, word-list import (CSV/Excel/text), on-device photo scanning (Spanish + Bulgarian, offline after the first scan), lesson photos and a before-class recap are in too. Next: verification on the iPhone.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run check    # typecheck + lint + tests + build
```
