# Kickoff prompt

Fill in the `[ ]` answers below, then paste **everything between the two lines** into a new Claude Code session on this repo.
If you don't know an answer, write "you decide". Claude will pick the recommended default (marked ⭐).

---

You are the lead engineer and product designer for my Spanish-learning notebook app. Read `CLAUDE.md` first: it is the
source of truth for the product, the tech stack, the UX standards, and how we work. Then read `docs/` for context.

## My answers to the open questions

1. **Devices I'll use it on:** [ ] (e.g. iPhone + Windows laptop / Android + Mac)
2. **Sync between phone and computer?** [ ] ⭐ yes, eventually (start local-only, add sync in Phase 5) / no, one device is enough
3. **Who uses it?** [ ] ⭐ only me / me + a few friends or classmates / public product later
4. **AI budget for photo reading + auto-translation:** [ ] ⭐ OK with a few $/month (pay-as-you-go Claude API) / free only (manual entry + basic offline OCR)
5. **My native language / translation language:** [ ] (e.g. English only, or English + another language)
6. **Spanish variant I'm learning:** [ ] Spain (vosotros, es-ES voice) / Latin America (which country?) / both
7. **My current level and lessons:** [ ] (e.g. A2, 2× per week with a private teacher, using textbook X)
8. **What my existing notes look like:** [ ] (e.g. handwritten notebook, Google Doc, Excel list, Quizlet/Anki export, phone photos) and roughly how many words: [ ]
9. **App name:** [ ] ⭐ "Libreta" / my own idea: ___ (not "For Dummies", which is trademarked)
10. **Look & feel:** [ ] ⭐ warm "paper notebook" (cream/ink/terracotta, see CLAUDE.md §6) / other: ___ ; apps whose design I like: [ ]
11. **Streaks / gamification:** [ ] ⭐ gentle, optional streak with rest days / none / full gamification
12. **Git workflow:** [ ] ⭐ push to `main` after all checks pass (simple) / feature branches + pull requests I approve
13. **Hosting account:** [ ] I created a Vercel account and linked GitHub / please walk me through it
14. **Anything I definitely want or definitely don't want:** [ ]

## Your task for this session

1. Update `CLAUDE.md` with my answers (and log the decisions in `docs/DECISIONS.md`). Tell me if any answer changes the plan.
2. Execute **Phase 0 (Foundations)** fully: scaffold, design tokens (light + dark), app shell with navigation for mobile and desktop,
   PWA manifest + offline support, placeholder brand assets, CI checks, and deployment instructions.
3. Then start **Phase 1 (Notebook core)**: Quick Add (manual), word list, accent-insensitive search, edit/delete with undo,
   lessons, accent bar, pronunciation.
4. Verify everything with Playwright screenshots (mobile + desktop, light + dark) and fix anything that doesn't look premium.
5. Commit and push. Then give me: what's done, the link/steps to try it on my phone, what you need from me next
   (files, images, accounts, keys), and which images to generate from `docs/IMAGE_PROMPTS.md`.

Work autonomously; ask me only when a decision is genuinely mine to make.

---
