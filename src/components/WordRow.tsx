import { Volume2 } from 'lucide-react'
import type { Entry } from '../lib/db'
import { articleOf, headword, spokenForm } from '../lib/entries'
import type { StudyLang } from '../lib/prefs'
import { canSpeak, speak } from '../lib/speech'

const typeShort: Record<Entry['type'], string> = {
  noun: 'n.',
  verb: 'verb',
  adjective: 'adj.',
  adverb: 'adv.',
  phrase: 'phr.',
  expression: 'expr.',
  other: '·',
}

export function TypeChip({ e }: { e: Pick<Entry, 'type' | 'gender' | 'article' | 'feminine' | 'spanish'> }) {
  const art = articleOf(e)
  const style = !art
    ? 'bg-surface-2 text-ink-soft'
    : art === 'la' || art === 'las' || e.gender === 'f'
      ? 'bg-fem-soft text-fem'
      : art === 'el/la'
        ? 'bg-accent-soft text-ink'
        : 'bg-masc-soft text-masc'
  return (
    <span className={`inline-flex h-7 min-w-12 shrink-0 items-center justify-center rounded-lg px-1.5 text-xs font-bold ${style}`}>
      {art ?? typeShort[e.type]}
    </span>
  )
}

export function WordRow({ e, studyLang, onOpen }: { e: Entry; studyLang: StudyLang; onOpen: () => void }) {
  const primary = studyLang === 'bg' ? e.bg : e.en
  const secondary = studyLang === 'bg' ? e.en : e.bg
  return (
    <li className="flex items-center">
      <button onClick={onOpen} className="flex min-h-15 min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 pr-2 text-left">
        <TypeChip e={e} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-semibold" lang="es">
            {headword(e)}
          </span>
          <span className="block truncate text-sm text-ink-soft">
            {primary ?? secondary ?? <em className="not-italic opacity-60">No translation yet</em>}
            {primary && secondary && <span> · {secondary}</span>}
          </span>
        </span>
      </button>
      {canSpeak && (
        <button
          onClick={() => speak(spokenForm(e))}
          aria-label={`Pronounce ${e.spanish}`}
          className="mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-surface-2 active:text-primary"
        >
          <Volume2 className="size-5" strokeWidth={1.8} />
        </button>
      )}
    </li>
  )
}
