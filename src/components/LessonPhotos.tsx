import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, ScanText, Trash2, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router'
import type { Photo } from '../lib/db'
import { addLessonPhotos, deletePhoto, lessonPhotos, photoUrl, releasePhotoUrls, restorePhoto, thumbUrl } from '../lib/photos'
import { toast } from '../lib/toast'
import { SectionTitle } from './ui'

/** A lesson's photos (the board, a handout, your notes): thumbnails, add from the camera or library, tap to view. */
export function LessonPhotos({ lessonId }: { lessonId: string }) {
  const photos = useLiveQuery(() => lessonPhotos(lessonId), [lessonId])
  const [adding, setAdding] = useState(0)
  const [viewing, setViewing] = useState<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function add(files: FileList | null) {
    const list = [...(files ?? [])]
    if (fileRef.current) fileRef.current.value = ''
    if (!list.length) return
    setAdding(list.length)
    try {
      await addLessonPhotos(lessonId, list)
      toast(list.length === 1 ? 'Photo added' : `${list.length} photos added`)
    } catch {
      toast('Couldn’t save the photo. The phone may be out of space.')
    } finally {
      setAdding(0)
    }
  }

  const close = () => {
    setViewing(null)
    releasePhotoUrls()
  }

  const pick = () => fileRef.current?.click()
  const count = photos?.length ?? 0

  return (
    <section aria-labelledby="photos-title">
      <SectionTitle action={count > 0 && <span className="text-sm text-ink-soft">{count}</span>}>
        <span id="photos-title">Photos</span>
      </SectionTitle>
      {photos === undefined ? (
        <div className="h-24" />
      ) : count === 0 && !adding ? (
        <button
          onClick={pick}
          className="flex min-h-24 w-full items-center gap-4 rounded-3xl border-2 border-dashed border-line bg-surface/60 px-5 py-4 text-left hover:bg-surface"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
            <ImagePlus className="size-6" aria-hidden="true" />
          </span>
          <span>
            <span className="block font-semibold">Add photos</span>
            <span className="block text-sm text-ink-soft">The board, a handout or your notes. They stay with this lesson.</span>
          </span>
        </button>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id}>
              <button
                onClick={() => setViewing(i)}
                aria-label={`Open photo ${i + 1} of ${count}`}
                className="block aspect-square w-full overflow-hidden rounded-2xl border border-line bg-surface-2"
              >
                <img src={thumbUrl(p)} alt="" className="size-full object-cover" draggable={false} />
              </button>
            </li>
          ))}
          <li>
            <button
              onClick={pick}
              disabled={!!adding}
              aria-label={adding ? 'Saving photos' : 'Add photos'}
              className="grid aspect-square w-full place-items-center rounded-2xl border-2 border-dashed border-line text-sm font-semibold text-primary hover:bg-surface"
            >
              <span className="grid justify-items-center gap-1">
                {adding ? <Loader2 className="size-6 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-6" aria-hidden="true" />}
                {adding ? 'Saving…' : 'Add'}
              </span>
            </button>
          </li>
        </ul>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        aria-label="Choose photos for this lesson"
        onChange={(e) => void add(e.target.files)}
      />
      {viewing !== null && photos && photos.length > 0 && (
        <PhotoViewer photos={photos} start={viewing} lessonId={lessonId} onClose={close} />
      )}
    </section>
  )
}

/** Full-screen photo: swipe or arrows to move, tap (or the zoom button) to zoom, scan the words, delete. */
function PhotoViewer({ photos, start, lessonId, onClose }: { photos: Photo[]; start: number; lessonId: string; onClose: () => void }) {
  const navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ x: number; moved: boolean } | null>(null)
  const [index, setIndex] = useState(start)
  const [zoomed, setZoomed] = useState(false)
  const i = Math.min(index, photos.length - 1)
  const photo = photos[i]

  useEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal()
  }, [])

  const go = (step: number) => {
    const next = Math.max(0, Math.min(photos.length - 1, i + step))
    if (next === i) return
    setZoomed(false)
    setIndex(next)
  }

  // Arrow keys move between photos, wherever the focus is (the arrow buttons disappear at the ends).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /** Zoom in around a point of the photo (fractions of its width and height). */
  const zoomAt = (fx: number, fy: number) => {
    flushSync(() => setZoomed(true))
    const a = area.current
    if (!a) return
    a.scrollLeft = fx * a.scrollWidth - a.clientWidth / 2
    a.scrollTop = fy * a.scrollHeight - a.clientHeight / 2
  }

  const onImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (swipe.current?.moved) return
    if (zoomed) return setZoomed(false)
    // Where on the picture was the tap? (object-contain leaves empty bands around it)
    const img = e.currentTarget
    const box = img.getBoundingClientRect()
    const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight) || 1
    const w = img.naturalWidth * scale
    const h = img.naturalHeight * scale
    const clamp = (v: number) => Math.max(0, Math.min(1, v))
    zoomAt(clamp((e.clientX - box.left - (box.width - w) / 2) / w), clamp((e.clientY - box.top - (box.height - h) / 2) / h))
  }

  async function remove() {
    const gone = await deletePhoto(photo.id)
    dialog.current?.close() // back to the lesson, where the Undo is visible
    if (gone) toast('Photo deleted', { label: 'Undo', run: () => void restorePhoto(gone) })
  }

  function scan() {
    releasePhotoUrls()
    navigate(`/add/list?photo&lesson=${lessonId}`, { state: { scanPhotoId: photo.id } })
  }

  const darkButton = 'grid size-11 place-items-center rounded-full text-white hover:bg-white/10'
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={`Photo ${i + 1} of ${photos.length}`}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-[#0f1524] p-0 text-white backdrop:bg-black/80"
    >
      <div className="pt-safe pb-safe flex h-full flex-col">
        <div className="flex min-h-14 items-center justify-between px-2">
          <button onClick={() => dialog.current?.close()} aria-label="Close" className={darkButton}>
            <X className="size-6" aria-hidden="true" />
          </button>
          <span className="text-sm font-medium tabular-nums text-white/80" aria-hidden="true">
            {i + 1} / {photos.length}
          </span>
          <button
            onClick={() => (zoomed ? setZoomed(false) : zoomAt(0.5, 0.5))}
            aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
            aria-pressed={zoomed}
            className={darkButton}
          >
            {zoomed ? <ZoomOut className="size-6" aria-hidden="true" /> : <ZoomIn className="size-6" aria-hidden="true" />}
          </button>
        </div>

        <div
          ref={area}
          className={`relative min-h-0 flex-1 ${zoomed ? 'overflow-auto' : 'touch-pan-y overflow-hidden'}`}
          onPointerDown={(e) => {
            swipe.current = { x: e.clientX, moved: false }
          }}
          onPointerMove={(e) => {
            if (swipe.current && Math.abs(e.clientX - swipe.current.x) > 10) swipe.current.moved = true
          }}
          onPointerUp={(e) => {
            const s = swipe.current
            if (!s || zoomed) return
            const dx = e.clientX - s.x
            if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1)
          }}
        >
          <img
            key={photo.id}
            src={photoUrl(photo)}
            alt={`Photo ${i + 1} of this lesson`}
            onClick={onImageClick}
            draggable={false}
            className={zoomed ? 'block h-auto w-[250%] max-w-none cursor-zoom-out' : 'size-full cursor-zoom-in select-none object-contain'}
          />
          {!zoomed && i > 0 && (
            <button
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white"
            >
              <ChevronLeft className="size-6" aria-hidden="true" />
            </button>
          )}
          {!zoomed && i < photos.length - 1 && (
            <button
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white"
            >
              <ChevronRight className="size-6" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="px-4 pt-2 text-center text-sm text-white/70">{zoomed ? 'Drag to look around · tap to zoom out' : 'Tap the photo to zoom in'}</p>
        <div className="grid grid-cols-2 gap-2 px-4 pb-4 pt-3">
          <button
            onClick={scan}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-4 font-semibold text-[#1f2a44] hover:bg-white/90"
          >
            <ScanText className="size-5" aria-hidden="true" /> Scan words
          </button>
          <button
            onClick={() => void remove()}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white/10 px-4 font-semibold text-white hover:bg-white/15"
          >
            <Trash2 className="size-5" aria-hidden="true" /> Delete photo
          </button>
        </div>
      </div>
    </dialog>
  )
}
