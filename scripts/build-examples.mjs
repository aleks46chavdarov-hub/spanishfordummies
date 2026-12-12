#!/usr/bin/env node
/**
 * Builds the example sentences the app shows on a word's page: short, simple Spanish sentences with an English
 * translation, from the Tatoeba Project (tatoeba.org), as packaged by manythings.org/anki. Licence: CC BY 2.0 FR.
 *
 *   curl -LO https://storage.googleapis.com/download.tensorflow.org/data/spa-eng.zip && unzip spa-eng.zip
 *   node scripts/build-examples.mjs spa-eng/spa.txt
 *
 * Writes src/assets/examples/es-en.json: [[spanish, english], …], simplest first. For every common word form a few
 * of its simplest sentences are kept (so the file stays small); the app picks from them on the phone.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const [src, out = 'src/assets/examples/es-en.json'] = process.argv.slice(2)
if (!src) {
  console.error('Usage: node scripts/build-examples.mjs path/to/spa.txt [out.json]')
  process.exit(1)
}

const MAX_WORDS = 8 // short sentences only
const TOP_FORMS = 8000 // word forms worth covering (by frequency in the corpus)
const PER_COMMON_FORM = 3 // sentences kept for each of the 2 500 most common forms
const PER_FORM = 2 // … and for the rest

// Latin American words and voseo: the owner learns Spain Spanish.
const NOT_SPAIN = new Set(
  (
    'computadora computadoras computador carro carros manejar celular celulares jugo jugos lentes boleto boletos ' +
    'recámara alberca ahorita platicar chamaco vos sos tenés querés podés sabés acá auto autos rentar estacionar ' +
    'estacionamiento anteojos mesero mesera elevador refrigerador lapicero cobija durazno frijoles chévere güey pibe ' +
    'che departamento'
  ).split(' '),
)
// Places a learner in Spain is happy to meet; other proper names (Tom, Mary…) make an example less useful.
const PLACES = new Set(
  'españa madrid barcelona sevilla valencia granada málaga bilbao toledo salamanca europa dios francia italia alemania inglaterra portugal méxico japón china rusia grecia londres parís roma'.split(
    ' ',
  ),
)
const NEGATIVE = new Set(['no', 'nada', 'nunca', 'nadie', 'ni', 'tampoco'])

const tokens = (s) => s.toLowerCase().match(/[a-záéíóúüñ]+/g) ?? []

// 1. Spanish → first English translation.
const pairs = new Map()
for (const line of readFileSync(src, 'utf8').split('\n')) {
  const [en, es] = line.split('\t')
  if (en && es && !pairs.has(es.trim())) pairs.set(es.trim(), en.trim())
}

// 2. Short, clean, Spain-friendly sentences.
const kept = []
for (const [es, en] of pairs) {
  const t = tokens(es)
  if (t.length < 3 || t.length > MAX_WORDS || es.length > 70 || en.length > 90) continue
  if (!/^[¿¡A-ZÁÉÍÓÚÑ]/.test(es) || !/[.?!]$/.test(es)) continue
  if (/["“”«»;:()[\]…]|\.\.|\d/.test(es)) continue
  if (t.some((w) => NOT_SPAIN.has(w))) continue
  kept.push({ es, en, t })
}

// 3. Word frequency → simplicity. Common words, 5–7 words long, no names, rather positive.
const freq = new Map()
for (const s of kept) for (const w of new Set(s.t)) freq.set(w, (freq.get(w) ?? 0) + 1)
const rank = new Map([...freq.entries()].sort((a, b) => b[1] - a[1]).map(([w], i) => [w, i + 1]))
const capitalised = new Map()
const lowercase = new Map()
for (const s of kept) {
  for (const m of s.es.slice(1).matchAll(/(?<=\s)([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)/g)) capitalised.set(m[1].toLowerCase(), (capitalised.get(m[1].toLowerCase()) ?? 0) + 1)
  for (const m of s.es.slice(1).matchAll(/(?<=\s)([a-záéíóúñ]+)/g)) lowercase.set(m[1], (lowercase.get(m[1]) ?? 0) + 1)
}
const names = new Set([...capitalised].filter(([w, n]) => n >= 3 && n > 4 * (lowercase.get(w) ?? 0) && !PLACES.has(w)).map(([w]) => w))
for (const s of kept) {
  const lr = s.t.map((w) => Math.log2(rank.get(w) + 1))
  const mean = lr.reduce((a, b) => a + b, 0) / lr.length
  s.score =
    mean +
    0.6 * Math.max(...lr) +
    Math.abs(s.t.length - 6) * 0.35 +
    s.t.filter((w) => names.has(w)).length * 2.5 +
    (s.t.some((w) => NEGATIVE.has(w)) ? 0.8 : 0)
}
kept.sort((a, b) => a.score - b.score)

// 4. Keep the simplest few sentences for every common word form.
const used = new Map()
const chosen = []
for (const s of kept) {
  let take = false
  for (const w of new Set(s.t)) {
    const r = rank.get(w)
    if (r > TOP_FORMS || names.has(w)) continue
    const n = used.get(w) ?? 0
    if (n < (r <= 2500 ? PER_COMMON_FORM : PER_FORM)) {
      used.set(w, n + 1)
      take = true
    }
  }
  if (take) chosen.push([s.es, s.en])
}

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(chosen))
console.log(`${pairs.size} pairs → ${kept.length} short ones → ${chosen.length} kept, covering ${used.size} word forms → ${out}`)
