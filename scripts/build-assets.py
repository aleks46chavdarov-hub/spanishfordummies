"""Builds the app's image assets from the original illustrations in design/illustrations/.

Usage: python3 scripts/build-assets.py
- Illustrations → src/assets/illustrations/*.webp (resized, compressed)
- App icon → public/brand/ (apple-touch-icon, PWA icons, maskable icon, favicon)
- Paper texture → src/assets/paper-grain.webp (neutral grain, blended over the page colour in CSS)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps, ImageStat

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'design' / 'illustrations'
ART = ROOT / 'src' / 'assets' / 'illustrations'
BRAND = ROOT / 'public' / 'brand'
ART.mkdir(parents=True, exist_ok=True)

# name → max width in px (about 2× the largest size it's shown at)
illustrations = {
    'hero': 720, 'grammar': 1100, 'logomark': 256,
    'onboarding-capture': 560, 'onboarding-review': 560, 'onboarding-progress': 560,
    'empty-notebook': 400, 'empty-review-done': 400, 'offline': 200,
    'numbers-time': 320, 'verbs': 320,
}
def white_to_alpha(im: Image.Image) -> Image.Image:
    """'Colour to alpha' against white: the painting's white paper becomes transparent, soft shadows stay
    as translucent shading, so the art sits naturally on any page colour (like ink on paper)."""
    c = np.asarray(im, dtype=np.float32) / 255
    a = np.clip((1 - c.min(axis=2) - 0.025) / 0.975, 0, 1)  # near-white paper grain/JPEG noise → fully clear
    safe = np.maximum(a, 1e-4)[..., None]
    rgb = np.clip((c - (1 - a[..., None])) / safe, 0, 1)
    rgb[a < 0.04] = 0                                # invisible pixels: no colour noise (keeps files small)
    a[a < 0.04] = 0
    out = np.dstack([rgb, a]) * 255
    return Image.fromarray(out.round().astype(np.uint8), 'RGBA')


for name, width in illustrations.items():
    im = Image.open(SRC / f'{name}.jpg').convert('RGB')
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im = white_to_alpha(im)
    im.save(ART / f'{name}.webp', 'WEBP', quality=78, alpha_quality=70, method=6)
    print('art', name, im.size, (ART / f'{name}.webp').stat().st_size // 1024, 'KB')

# App icon: the illustration already has the paper background.
icon = Image.open(SRC / 'icon.jpg').convert('RGB')
bg = tuple(int(v) for v in ImageStat.Stat(icon.crop((0, 0, 40, 40))).mean)
for file, size, scale in [('apple-touch-icon.png', 180, 1), ('icon-192.png', 192, 1), ('icon-512.png', 512, 1),
                          ('icon-maskable-512.png', 512, 0.8), ('favicon-64.png', 64, 1)]:
    canvas = Image.new('RGB', (size, size), bg)
    inner = round(size * scale)
    canvas.paste(icon.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2, (size - inner) // 2))
    canvas.save(BRAND / file, optimize=True)
    print('icon', file)
icon.resize((160, 160), Image.LANCZOS).save(ART / 'icon.webp', 'WEBP', quality=85)

# Paper grain: keep only the texture (no colour) around mid-grey, so CSS can blend it over any page colour.
tex = ImageOps.grayscale(Image.open(SRC / 'paper-texture.jpg')).resize((512, 512), Image.LANCZOS)
mean = ImageStat.Stat(tex).mean[0]
grain = tex.point(lambda v: max(0, min(255, round(128 + (v - mean) * 4))))
grain.save(ROOT / 'src' / 'assets' / 'paper-grain.webp', 'WEBP', quality=70)
print('grain', (ROOT / 'src' / 'assets' / 'paper-grain.webp').stat().st_size // 1024, 'KB')
