/**
 * Example sentences for any word: short Spanish sentences with an English translation from the Tatoeba Project
 * (tatoeba.org, CC BY 2.0 FR), built by scripts/build-examples.mjs. The file (~430 KB) is part of the installed
 * app, so examples work offline. It loads the first time a word's page needs it.
 */
import examplesUrl from '../assets/examples/es-en.json?url'
import type { ExampleQuery } from './grammar'

export interface Example {
  es: string
  en: string
}

export interface ExampleData {
  sentences: [string, string][]
  /** word form → sentence numbers, simplest first */
  index: Map<string, number[]>
}

const tokens = (s: string) => s.toLowerCase().match(/[a-záéíóúüñ]+/g) ?? []

export function indexExamples(sentences: [string, string][]): ExampleData {
  const index = new Map<string, number[]>()
  sentences.forEach(([es], i) => {
    for (const w of new Set(tokens(es))) {
      const list = index.get(w)
      if (list) list.push(i)
      else index.set(w, [i])
    }
  })
  return { sentences, index }
}

let loading: Promise<ExampleData> | null = null

export function loadExamples(): Promise<ExampleData> {
  loading ??= fetch(examplesUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`examples: ${r.status}`)
      return r.json() as Promise<[string, string][]>
    })
    .then(indexExamples)
    .catch((e: unknown) => {
      loading = null
      throw e
    })
  return loading
}

/** Sentences with the word in its own form get a head start over plurals, other persons… */
const OWN_FORM_BONUS = 3000

/** The simplest sentences that contain one of the forms (and every `also` word), best first. */
export function pickExamples(data: ExampleData, q: ExampleQuery, limit = 6): Example[] {
  if (!q.forms.length) return []
  const own = new Set(data.index.get(q.forms[0]) ?? [])
  const found = new Set<number>()
  for (const f of q.forms) for (const i of data.index.get(f) ?? []) found.add(i)
  const ranked = [...found].sort((a, b) => (own.has(a) ? a - OWN_FORM_BONUS : a) - (own.has(b) ? b - OWN_FORM_BONUS : b))
  const out: Example[] = []
  for (const i of ranked) {
    const [es, en] = data.sentences[i]
    if (q.also.length) {
      const t = new Set(tokens(es))
      if (!q.also.every((w) => t.has(w))) continue
    }
    out.push({ es, en })
    if (out.length >= limit) break
  }
  return out
}

export async function findExamples(q: ExampleQuery, limit = 6): Promise<Example[]> {
  return pickExamples(await loadExamples(), q, limit)
}
