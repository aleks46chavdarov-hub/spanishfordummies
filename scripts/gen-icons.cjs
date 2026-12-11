// Renders the placeholder brand SVG to the PNG icons the PWA/iPhone needs.
// Usage: node scripts/gen-icons.cjs   (uses the pre-installed Playwright Chromium)
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const out = path.join(__dirname, '..', 'public', 'brand')
const svg = fs.readFileSync(path.join(out, 'favicon.svg'), 'utf8').replace(/rx="112"/, '') // square: iOS rounds corners itself

const targets = [
  { file: 'apple-touch-icon.png', size: 180, scale: 1 },
  { file: 'icon-192.png', size: 192, scale: 1 },
  { file: 'icon-512.png', size: 512, scale: 1 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.78 }, // keep content inside the maskable safe zone
]

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  for (const t of targets) {
    await page.setViewportSize({ width: t.size, height: t.size })
    const inner = Math.round(t.size * t.scale)
    await page.setContent(
      `<body style="margin:0;background:#F7F1E5;display:grid;place-items:center;height:${t.size}px">
         <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body>`,
    )
    await page.screenshot({ path: path.join(out, t.file) })
    console.log('wrote', t.file)
  }
  await browser.close()
})()
