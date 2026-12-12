import type { Topic } from './exerciseBank'
import { fold } from './text'

export interface PracticeLink {
  label: string
  to: string
}

const ex = (label: string, topics: Topic[]): PracticeLink => ({ label, to: `/practice/exercises?kind=choice&topics=${topics.join(',')}` })

/** Grammar keywords (Spanish and Bulgarian) in a sheet's title → the matching practice. */
const RULES: { test: RegExp; links: PracticeLink[] }[] = [
  { test: /\bser\b.*\bestar\b|\bestar\b.*\bser\b/, links: [ex('Exercises: ser / estar', ['ser-estar'])] },
  { test: /\bhay\b/, links: [ex('Exercises: hay / tener', ['hay'])] },
  {
    test: /член|articul|показателн|demostrativ/,
    links: [ex('Exercises: articles & este / ese', ['articles', 'demonstratives']), { label: 'el or la? Your nouns', to: '/practice/exercises?kind=nouns' }],
  },
  { test: /предло[гз]|preposici/, links: [ex('Exercises: en / de / a, al / del, y / e', ['prepositions', 'al-del', 'y-o'])] },
  { test: /въпросител|pregunta|interrogativ/, links: [ex('Exercises: question words', ['questions'])] },
  { test: /притежател|posesiv/, links: [ex('Exercises: mi / tu / su', ['possessives'])] },
  { test: /числа|числ|numer/, links: [{ label: 'Numbers trainer', to: '/practice/numbers' }, ex('Exercises: cien / -cientas', ['numbers'])] },
  { test: /часът|\bhora\b/, links: [{ label: 'Tell the time', to: '/practice/numbers?mode=time' }, ex('Exercises: the time', ['time'])] },
  { test: /сезон|месец|времето|\bclima\b|\btiempo\b|\bhace\b/, links: [ex('Exercises: weather, también / tampoco', ['weather', 'tambien'])] },
  {
    test: /глагол|verbo|conjuga/,
    links: [{ label: 'Verb trainer', to: '/practice/verbs' }, { label: 'Verbs in context', to: '/practice/exercises?kind=verbs' }],
  },
]

/** Where to practise what a grammar sheet explains (empty when nothing fits). */
export function practiceFor(sheet: { title: string; subtitle?: string }): PracticeLink[] {
  const text = fold(`${sheet.title} ${sheet.subtitle ?? ''}`)
  const rule = RULES.find((r) => r.test.test(text))
  return rule?.links ?? []
}

/**
 * Every practice that fits a piece of material (a lesson's title, notes and files), in a fixed order,
 * without repeats. Used for "Practise this" on lessons and files.
 */
export function practiceForText(text: string, limit = 4): PracticeLink[] {
  const t = fold(text)
  const out: PracticeLink[] = []
  for (const rule of RULES) {
    if (!rule.test.test(t)) continue
    for (const link of rule.links) if (!out.some((l) => l.to === link.to)) out.push(link)
  }
  return out.slice(0, limit)
}
