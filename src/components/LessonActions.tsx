import { Camera, FileUp, Layers, Loader2, Plus, type LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { addLessonPhotos } from '../lib/photos'
import { toast } from '../lib/toast'
import { useAddFiles } from './useAddFiles'
import { useSheet } from './sheet-context'

/**
 * The four things you do with a lesson, one tap each: a photo (of the board, a handout), a file (Word, PDF…),
 * a new word, and a recap of the lesson's words.
 */
export function LessonActions({ lessonId, canRecap, from }: { lessonId: string; canRecap: boolean; from: string }) {
  const navigate = useNavigate()
  const { openEntry } = useSheet()
  const photoRef = useRef<HTMLInputElement>(null)
  const [savingPhotos, setSavingPhotos] = useState(false)
  const files = useAddFiles(lessonId)

  async function addPhotos(list: FileList | null) {
    const picked = [...(list ?? [])]
    if (photoRef.current) photoRef.current.value = ''
    if (!picked.length) return
    setSavingPhotos(true)
    try {
      await addLessonPhotos(lessonId, picked)
      toast(picked.length === 1 ? 'Photo added to the lesson' : `${picked.length} photos added to the lesson`)
    } catch {
      toast('Couldn’t save the photo. The phone may be out of space.')
    } finally {
      setSavingPhotos(false)
    }
  }

  const recap = () =>
    canRecap ? navigate(`/review/session?lesson=${lessonId}`, { state: { from } }) : toast('Add a few words with a translation first, then recap them here.')

  return (
    <div className="grid grid-cols-4 gap-2">
      <Action label="Photo" hint="Add photos to this lesson" icon={Camera} busy={savingPhotos} onClick={() => photoRef.current?.click()} />
      <Action label="File" hint="Add a Word file, PDF or other file to this lesson" icon={FileUp} busy={files.busy} onClick={files.pick} />
      <Action label="Word" hint="Add a word to this lesson" icon={Plus} onClick={() => openEntry({ lessonId })} />
      <Action label="Recap" hint="Recap this lesson’s words" icon={Layers} onClick={recap} />
      <input
        ref={photoRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        aria-label="Choose photos for this lesson"
        onChange={(e) => void addPhotos(e.target.files)}
      />
      {files.input}
    </div>
  )
}

function Action({ label, hint, icon: Icon, busy, onClick }: { label: string; hint: string; icon: LucideIcon; busy?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      aria-label={hint}
      className="flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-2xl bg-surface-2 px-1 text-[13px] font-semibold text-ink transition active:scale-[0.97]"
    >
      <span className="grid size-9 place-items-center rounded-full bg-surface text-primary shadow-card">
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Icon className="size-5" strokeWidth={2} aria-hidden="true" />}
      </span>
      <span aria-hidden="true">{label}</span>
    </button>
  )
}
