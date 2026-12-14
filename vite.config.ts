/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createReadStream, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// The app is served from https://<user>.github.io/spanishfordummies/
const base = '/spanishfordummies/'

/**
 * On-device OCR files, served from our own site (never a third-party CDN): the Tesseract worker, the three
 * LSTM engine builds (the phone loads the one it supports) and the compact Spanish + Bulgarian models.
 * They are not precached at install; the app caches them the first time OCR is used.
 */
const require = createRequire(import.meta.url)
/** Versioned folder, so an engine update never mixes with an old cached copy. */
const ocrDir = `ocr/${(require('tesseract.js/package.json') as { version: string }).version}`
const ocrFiles: Record<string, string> = {
  'worker.min.js': require.resolve('tesseract.js/dist/worker.min.js'),
  ...Object.fromEntries(
    ['lstm', 'simd-lstm', 'relaxedsimd-lstm'].map((v) => [`tesseract-core-${v}.wasm.js`, require.resolve(`tesseract.js-core/tesseract-core-${v}.wasm.js`)]),
  ),
  'spa.traineddata.gz': require.resolve('@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz'),
  'bul.traineddata.gz': require.resolve('@tesseract.js-data/bul/4.0.0_best_int/bul.traineddata.gz'),
}
function ocrAssets(): Plugin {
  return {
    name: 'ocr-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0] ?? ''
        const name = path.startsWith(`${base}${ocrDir}/`) ? path.slice(`${base}${ocrDir}/`.length) : ''
        const file = ocrFiles[name]
        if (!file) return next()
        res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream')
        createReadStream(file).pipe(res)
      })
    },
    generateBundle() {
      for (const [name, file] of Object.entries(ocrFiles)) this.emitFile({ type: 'asset', fileName: `${ocrDir}/${name}`, source: readFileSync(file) })
    },
  }
}

export default defineConfig({
  base,
  define: { __OCR_DIR__: JSON.stringify(ocrDir) },
  plugins: [
    react(),
    tailwindcss(),
    ocrAssets(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['brand/favicon-64.png', 'brand/apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'Español for Dummies',
        short_name: 'Español',
        description: 'Your personal Spanish notebook: capture words, review them, see your progress.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F5F7FC',
        theme_color: '#F5F7FC',
        icons: [
          { src: 'brand/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'brand/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // json = the example sentences (assets/es-en-*.json), so word pages work offline from the start.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,json}'],
        globIgnores: ['ocr/**'],
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            // OCR engine + language models: cached on first use, then offline.
            // A RegExp, not a function: functions are copied into sw.js as text and lose `base`.
            urlPattern: new RegExp(`${base}ocr/`),
            handler: 'CacheFirst',
            // Old versions drop out once newer files have been used.
            options: { cacheName: 'ocr', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 12 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
})
