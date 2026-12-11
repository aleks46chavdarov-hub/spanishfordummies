# Image prompts for ChatGPT

**When to generate:** after the app name and palette are confirmed (kickoff questions 9–10).
The prompts below use the proposed "warm paper notebook" palette. If you change the palette, replace the hex codes.

## How to get a consistent set
1. Generate **#1 App icon** first. Iterate until you love it.
2. For every later image, **upload your chosen icon** to the same ChatGPT chat and add:
   *"Match the style, line weight and colours of the attached image exactly."*
3. Ask for **PNG with transparent background** wherever it says so.
4. Name the files as listed. Give them to Claude by uploading them in chat, or on GitHub through
   *Add file → Upload files* into the folder shown.
5. Never ask for text inside images. Claude adds all text in code (it's sharper, translatable, and accessible).

**Shared style block** (it's already included in each prompt below):
> Style: modern flat editorial illustration with subtle paper grain, soft rounded shapes, minimal detail, gentle hand-drawn feel.
> Limited palette only: cream #F7F1E5, ink navy #1F2A44, terracotta #C8553D, saffron #E9A23B, olive green #6B8F4E.
> No text, no letters, no watermark, no gradients, no 3D, no photorealism.

---

### 1. App icon → `public/brand/icon-1024.png`
```
Design a square app icon, 1024×1024 px. Concept: a small open paper notebook with a saffron bookmark ribbon, and a
terracotta speech-bubble shape peeking from behind it, suggesting "notebook for learning a language". Bold, simple
silhouette that still reads clearly at 48×48 px. Centered, with the main shape inside the central 70% (safe zone
for rounded/circular masks). Solid cream #F7F1E5 background filling the whole square, no border, no rounded corners
(the phone adds them).
Style: modern flat editorial illustration with subtle paper grain, soft rounded shapes, minimal detail.
Limited palette only: cream #F7F1E5, ink navy #1F2A44, terracotta #C8553D, saffron #E9A23B, olive green #6B8F4E.
No text, no letters, no watermark, no gradients, no 3D, no photorealism.
```
*Also ask for:* "Same icon on a solid ink navy #1F2A44 background" → `public/brand/icon-dark-1024.png`

### 2. Logomark (no background) → `public/brand/logomark.png`
```
Using the attached icon, isolate only the notebook + speech-bubble symbol on a transparent background, 1024×1024 px,
PNG. Keep the exact same shapes and colours. No text.
```

### 3. Landing / welcome hero → `src/assets/illustrations/hero.png`
```
Wide illustration, 1600×1000 px, transparent background PNG. A relaxed adult learner sitting at a café table with a
coffee and an open notebook, holding a phone that is photographing the notebook page; small floating cards and
speech-bubble shapes drift up from the page, suggesting words being saved. Warm Mediterranean mood: a hint of a
terracotta-tiled roof and a potted olive plant. Lots of empty space on the left side for a headline.
Style: modern flat editorial illustration with subtle paper grain, soft rounded shapes, minimal detail.
Limited palette only: cream #F7F1E5, ink navy #1F2A44, terracotta #C8553D, saffron #E9A23B, olive green #6B8F4E.
No text, no letters, no watermark, no gradients, no 3D, no photorealism.
```

### 4–6. Onboarding (3 images, same style) → `src/assets/illustrations/onboarding-1.png`, `-2`, `-3`
Size 1200×1200 px, transparent background PNG. Use the shared style block and attach the icon. Scenes:
1. **Capture:** a hand holding a phone over a handwritten notebook page; a viewfinder frame on screen; small cards flying into the phone.
2. **Review:** a stack of flashcards, the top one flipping over, with a small saffron star; a calm, focused feeling.
3. **Progress:** a little potted olive plant growing out of an open notebook, with small leaves shaped like cards.

### 7–10. Empty states (small spot illustrations) → `src/assets/illustrations/empty-*.png`
Size 800×800 px, transparent PNG, very simple (2–4 shapes), same style + attach icon.
- `empty-notebook.png`: an open, blank notebook with a pencil resting on it.
- `empty-review-done.png`: a cup of coffee next to a neatly stacked deck of cards and a small olive sprig ("all done for today").
- `empty-search.png`: a magnifying glass over a blank card.
- `offline.png`: a paper airplane resting on a notebook, with a small cloud.

### 11. Social share image → `public/brand/og-image.png`
```
1200×630 px. Cream #F7F1E5 background with subtle paper grain. On the right half: the attached logomark, large,
next to a small stack of flashcards and an open notebook. Leave the left half empty (Claude will add the title text
in code). Same style and palette as the attached image. No text.
```

### 12. Subtle paper texture (optional) → `src/assets/textures/paper.png`
```
Seamless tileable texture, 512×512 px: very subtle warm cream paper (#F7F1E5) with fine grain and faint fibres.
Extremely low contrast so text on top stays perfectly readable. Must tile with no visible seams. No objects, no text.
```

---

**Not needed from ChatGPT:** UI icons (we use Lucide), favicons in several sizes, and splash screens.
Claude generates those from icon #1.
