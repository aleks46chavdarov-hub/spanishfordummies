import { Camera, FileUp, Loader2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { addFiles, fileKind, MAX_FILE_MB } from '../lib/files'
import { readWordFile, WORD_FILE_TYPES } from '../lib/fileImport'
import { sheetFromText } from '../lib/grammarCapture'
import type { OcrProgress } from '../lib/ocr'
import { toast } from '../lib/toast'
import { Button } from './ui'

/**
 * "Photo or file" on the Words and Grammar pages. The app reads what it sees and keeps it:
 * - Words: the words marked in red or yellow (or every line) go to the check list, then into Words.
 * - Grammar: a photo becomes a grammar sheet (the photo is kept too); a file goes to the grammar library.
 *   Words marked in red or yellow in either are offered for Words as well.
 */
export function CaptureCard({ target }: { target: 'words' | 'grammar' }) {
  const navigate = useNavigate()
  const cameraRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<OcrProgress | 'saving' | null>(null)

  async function forWords(file: File) {
    if (fileKind(file.name, file.type) === 'image') {
      navigate('/add/list?photo', { state: { scanBlob: file } })
      return
    }
    const r = await readWordFile(file)
    navigate('/add/list', { state: r })
  }

  async function forGrammar(file: File) {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      toast(`“${file.name}” is over ${MAX_FILE_MB} MB, so not added.`)
      return
    }
    const kind = fileKind(file.name, file.type)
    if (kind === 'image') {
      const { readPhotoMarked } = await import('../lib/ocr')
      setBusy({ stage: 'loading', progress: 0 })
      const { text, marked } = await readPhotoMarked(file, setBusy)
      setBusy('saving')
      const sheet = await sheetFromText(text, 'From a photo')
      // The photo itself stays in the library, next to the sheet.
      await addFiles([new File([file], `${sheet.title}.${file.type.split('/')[1] || 'jpg'}`, { type: file.type })])
      if (marked.length) {
        navigate('/add/list', {
          state: {
            text: marked.join('\n'),
            all: text,
            note: `Saved in Grammar as “${sheet.title}”. These ${marked.length} ${marked.length === 1 ? 'word was' : 'words were'} marked in red or yellow: add them to Words too.`,
          },
        })
      } else {
        toast(`Saved in Grammar as “${sheet.title}”. Scanning can misread letters: check it against the photo.`)
        navigate(`/grammar/${sheet.id}`)
      }
      return
    }
    setBusy('saving')
    const { files } = await addFiles([file])
    if (kind === 'word') {
      const r = await readWordFile(file).catch(() => null)
      if (r?.all) {
        navigate('/add/list', { state: { ...r, note: `Saved in Grammar. ${r.note} Add them to Words too.` } })
        return
      }
    }
    toast(`“${file.name}” saved in Grammar.`)
    if (files[0]) navigate(`/files/${files[0].id}`, { state: { from: '/grammar' } })
  }

  async function pick(list: FileList | null, input: HTMLInputElement | null) {
    const file = list?.[0]
    if (input) input.value = ''
    if (!file) return
    try {
      await (target === 'words' ? forWords(file) : forGrammar(file))
    } catch (e) {
      const ocr = (e as { name?: string; kind?: string }).kind
      toast(
        ocr === 'load'
          ? navigator.onLine
            ? 'Couldn’t load the photo reader. Check your connection and try again.'
            : 'You’re offline. The photo reader downloads once (about 7 MB), then works offline.'
          : ocr === 'read'
            ? 'Couldn’t read this photo. Try a sharper one, closer to the page.'
            : (e as Error).message || 'Couldn’t open this file.',
      )
    } finally {
      setBusy(null)
    }
  }

  const words = target === 'words'
  const status =
    busy === 'saving'
      ? 'Saving…'
      : busy?.stage === 'reading'
        ? `Reading the photo… ${Math.round(busy.progress * 100)}%`
        : busy
          ? busy.downloading
            ? 'Getting the photo reader (first time only)…'
            : 'Getting ready…'
          : null

  return (
    <section className="rounded-3xl border-2 border-dashed border-line bg-surface/70 p-4" aria-label={words ? 'Add words from a photo or file' : 'Add grammar from a photo or file'}>
      <p className="font-semibold">{words ? 'Words from a photo or file' : 'Grammar from a photo or file'}</p>
      <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">
        {words
          ? 'Photograph your notes or open a Word, Excel or text file. Words you marked in red or yellow come in first.'
          : 'Photograph a grammar page or add a Word, PDF or slides file. It’s kept here, and words marked in red or yellow can go to Words.'}
      </p>
      {status ? (
        <p role="status" className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">
          <Loader2 className="size-5 animate-spin" aria-hidden="true" /> {status}
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => cameraRef.current?.click()}>
            <Camera className="size-5" aria-hidden="true" /> Photo
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <FileUp className="size-5" aria-hidden="true" /> File
          </Button>
        </div>
      )}
      <input ref={cameraRef} type="file" accept="image/*" className="hidden" aria-label="Choose or take a photo" onChange={(e) => void pick(e.target.files, e.target)} />
      <input
        ref={fileRef}
        type="file"
        accept={words ? WORD_FILE_TYPES : undefined}
        className="hidden"
        aria-label="Choose a file"
        onChange={(e) => void pick(e.target.files, e.target)}
      />
    </section>
  )
}
