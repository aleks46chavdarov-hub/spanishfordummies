import { useRef, useState } from 'react'
import { addFiles, fileTitle, MAX_FILE_MB, type AddResult } from '../lib/files'
import { toast } from '../lib/toast'

function summary(r: AddResult): string {
  const parts: string[] = []
  if (r.files.length) parts.push(r.files.length === 1 ? `“${fileTitle(r.files[0])}” added` : `${r.files.length} files added`)
  if (r.photos) parts.push(r.photos === 1 ? 'The picture went to Photos' : `${r.photos} pictures went to Photos`)
  if (r.tooBig.length) parts.push(`${r.tooBig.length === 1 ? `“${r.tooBig[0]}” is` : `${r.tooBig.length} files are`} over ${MAX_FILE_MB} MB, so not added`)
  return `${parts.join('. ')}.`
}

/**
 * A hidden file picker for a lesson (or the grammar library, without a lesson), with a toast when done.
 * Any kind of file: Word, PDF, PowerPoint, Excel, text, recordings. Pictures picked for a lesson go to its photos.
 */
export function useAddFiles(lessonId?: string, onAdded?: (r: AddResult) => void) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function add(list: FileList | null) {
    const files = [...(list ?? [])]
    if (ref.current) ref.current.value = ''
    if (!files.length) return
    setBusy(true)
    try {
      const r = await addFiles(files, lessonId)
      toast(summary(r))
      onAdded?.(r)
    } catch {
      toast('Couldn’t save the file. The phone may be out of space.')
    } finally {
      setBusy(false)
    }
  }

  const input = (
    <input
      ref={ref}
      type="file"
      multiple
      className="hidden"
      aria-label={lessonId ? 'Choose files for this lesson' : 'Choose files for your grammar library'}
      onChange={(e) => void add(e.target.files)}
    />
  )
  return { pick: () => ref.current?.click(), input, busy }
}
