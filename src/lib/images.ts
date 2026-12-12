/** Photo helpers: decode, scale down, re-encode as JPEG. Everything stays on the device. */

/** Draws the image on a canvas, at most `maxSide` px on the long side (never enlarged). */
export function scaled(img: ImageBitmap, maxSide: number): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.width * scale))
  canvas.height = Math.max(1, Math.round(img.height * scale))
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't save the photo"))), 'image/jpeg', quality),
  )
}

/** Longest side of a kept photo: sharp enough to read notes, about 0.3–0.6 MB. */
const KEEP_SIDE = 2000
const THUMB_SIDE = 360

/** A photo to keep with a lesson, plus a small thumbnail for lists. Falls back to the original file. */
export async function shrinkPhoto(file: Blob): Promise<{ blob: Blob; thumb?: Blob }> {
  let img: ImageBitmap
  try {
    img = await createImageBitmap(file)
  } catch {
    return { blob: file } // the browser can't decode it: keep it as it is
  }
  try {
    const small = file.type === 'image/jpeg' && file.size < 1_000_000 && Math.max(img.width, img.height) <= KEEP_SIDE
    const blob = small ? file : await toJpeg(scaled(img, KEEP_SIDE), 0.85)
    const thumb = await toJpeg(scaled(img, THUMB_SIDE), 0.75)
    return { blob, thumb }
  } catch {
    return { blob: file }
  } finally {
    img.close()
  }
}

/** For backups: a photo as text (a data: URL). */
export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error ?? new Error("Couldn't read the photo"))
    r.readAsDataURL(b)
  })
}

/** Back from a data: URL to a photo. Throws on anything that isn't a base64 data URL. */
export function dataUrlToBlob(url: string): Blob {
  const m = /^data:([^;,]*)(;[^,]*)?;base64,(.*)$/s.exec(url)
  if (!m) throw new Error('Not a photo')
  const bin = atob(m[3])
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: m[1] || 'application/octet-stream' })
}
