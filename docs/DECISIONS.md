# Decisions log

| Date | Decision | Why |
|---|---|---|
| 2026-12-11 | Build as a local-first PWA (Vite + React + TS), not a native app | Works on phone and desktop from one codebase, installable, offline, free to host |
| 2026-12-11 | FSRS (`ts-fsrs`) for scheduling, not SM-2 | Better recall prediction and fewer reviews for the same retention; Anki now offers FSRS |
| 2026-12-11 | Photo → words through a vision LLM (Claude API) behind a serverless function; manual entry always available | Tesseract-style OCR is weak on handwriting; the API key must never reach the browser |
| 2026-12-11 | Working name "Libreta"; avoid "For Dummies" in public branding | "For Dummies" is a Wiley trademark |
| 2026-12-11 | Personal study files are not committed to the repo | The repo is public |
