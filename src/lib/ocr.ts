/**
 * On-device OCR with Tesseract (Spanish + Bulgarian). Everything runs on the phone; the engine and the
 * language models come from our own site (/ocr/) the first time, then from the offline cache.
 * Good for printed text; handwriting is better with the ChatGPT bridge.
 */
import type { Worker } from 'tesseract.js'
import { SEP } from './parseList'

export interface OcrProgress {
  /** Getting the reader ready, or reading the photo. */
  stage: 'loading' | 'reading'
  /** 0–1 (only meaningful while reading). */
  progress: number
  /** First scan on this phone: the reader's files (about 7 MB) are being downloaded. */
  downloading?: boolean
}

/** Why a scan failed: the reader couldn't load (offline the first time) or the photo couldn't be read. */
export class OcrError extends Error {
  kind: 'load' | 'read'
  constructor(kind: 'load' | 'read', cause: unknown) {
    super(`OCR ${kind} failed`, { cause })
    this.kind = kind
  }
}

let worker: Promise<Worker> | undefined
let listener: ((p: OcrProgress) => void) | undefined

const ocrDir = () => new URL(`${import.meta.env.BASE_URL}${__OCR_DIR__}`, location.origin).href

async function isDownloaded(): Promise<boolean> {
  try {
    return typeof caches !== 'undefined' && !!(await caches.match(`${ocrDir()}/spa.traineddata.gz`))
  } catch {
    return false
  }
}

function getWorker(): Promise<Worker> {
  worker ??= (async () => {
    const dir = ocrDir()
    const downloading = !(await isDownloaded())
    listener?.({ stage: 'loading', progress: 0, downloading })
    const { createWorker, OEM } = await import('tesseract.js')
    return createWorker(['spa', 'bul'], OEM.LSTM_ONLY, {
      workerPath: `${dir}/worker.min.js`,
      corePath: dir,
      langPath: dir,
      workerBlobURL: false,
      // The service worker already keeps the files offline; a second copy in IndexedDB would cost ~6 MB.
      cacheMethod: 'none',
      logger: (m: { status: string; progress: number }) =>
        listener?.(m.status === 'recognizing text' ? { stage: 'reading', progress: m.progress ?? 0 } : { stage: 'loading', progress: 0, downloading }),
    })
  })().catch((e: unknown) => {
    worker = undefined // let the next try start over (e.g. offline the first time)
    throw e
  })
  return worker
}

/** Big photos are slow to read and don't read better: scale to at most 2000 px on the long side. */
async function prepare(file: Blob): Promise<HTMLCanvasElement | Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    return canvas
  } catch {
    return file // let the reader try the original
  }
}

// Latin letters the reader sometimes gives for Bulgarian ones in print (си → cu, по → no, кyче → куче).
const toCyrillic: Record<string, string> = {
  a: 'а', c: 'с', e: 'е', o: 'о', p: 'р', x: 'х', y: 'у', k: 'к', u: 'и', n: 'п', r: 'г',
  A: 'А', B: 'В', C: 'С', E: 'Е', H: 'Н', K: 'К', M: 'М', O: 'О', P: 'Р', T: 'Т', X: 'Х', Y: 'У',
}
const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0

/**
 * In the Bulgarian part of a line, turns words misread with Latin letters back into Cyrillic.
 * Only words made entirely of look-alike letters; Latin words in brackets, e.g. "една (una)", are left alone.
 */
export function fixBulgarianWords(line: string): string {
  return line
    .split(new RegExp(`(${SEP.source})`))
    .map((part, i) => {
      const outside = part.replace(/\([^)]*\)/g, '')
      if (i % 2 || count(outside, /\p{Script=Cyrillic}/gu) <= count(outside, /\p{Script=Latin}/gu)) return part
      let depth = 0
      return part.replace(/[()]|\p{L}+/gu, (w) => {
        if (w === '(' || w === ')') {
          depth = Math.max(0, depth + (w === '(' ? 1 : -1))
          return w
        }
        const latin = w.match(/\p{Script=Latin}/gu)
        if (!latin || !latin.every((ch) => ch in toCyrillic)) return w
        if (depth && !/\p{Script=Cyrillic}/u.test(w)) return w
        return w.replace(/\p{Script=Latin}/gu, (ch) => toCyrillic[ch])
      })
    })
    .join('')
}

/** Tidies OCR output: one entry per line, no empty or one-character lines, single spaces. */
export function cleanOcrText(text: string): string {
  return text
    .split(/\r?\n/)
    .map((l) => fixBulgarianWords(l.replace(/[ \t]+/g, ' ').replace(/^[\s.,;:·•*_~-]+(?=\p{L})/u, '').trim()))
    .filter((l) => count(l, /\p{L}/gu) >= 2)
    .join('\n')
}

/** Reads the text in a photo. `onProgress` reports getting ready (downloading the first time) and reading. */
export async function readPhoto(file: Blob, onProgress?: (p: OcrProgress) => void): Promise<string> {
  listener = onProgress
  try {
    const image = prepare(file)
    const w = await getWorker().catch((e: unknown) => {
      throw new OcrError('load', e)
    })
    try {
      const { data } = await w.recognize(await image)
      return cleanOcrText(data.text)
    } catch (e) {
      throw new OcrError('read', e)
    }
  } finally {
    listener = undefined
  }
}
