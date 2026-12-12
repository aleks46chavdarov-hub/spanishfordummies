/**
 * Practice answers (exercises, verb drills, numbers and the time), kept so the Lessons page can show how each
 * grammar topic is going. Scores use your most recent answers only, so they go up as you improve.
 */
import { db, type PracticeLog } from './db'
import { topicLabels, type Topic } from './exerciseBank'

/** How many recent answers a score is based on. */
export const RECENT_ANSWERS = 20

/** Saves one answer. Never throws: a score is never worth an error message. */
export async function logPractice(topic: string, right: boolean): Promise<void> {
  try {
    await db.practiceLogs.add({ id: crypto.randomUUID(), topic, right, at: Date.now() })
  } catch {
    // ignore
  }
}

const OTHER: Record<string, string> = {
  'ex:verbs': 'Verbs in context',
  'ex:translate': 'Translating into Spanish',
  'ex:nouns': 'el or la? Your nouns',
  'verb:regular': 'Regular verbs',
  'verb:stem': 'Shoe verbs (e → ie, o → ue…)',
  'verb:zco': '-zco verbs (conozco)',
  'verb:go': '-go verbs (tengo, hago)',
  'verb:irregular': 'Irregular verbs (ser, ir…)',
  'num:words': 'Numbers in words',
  'num:digits': 'Numbers you hear',
  'num:time': 'Telling the time',
}

/** Every topic the app can score, in the order of the practice screens. */
export const ALL_TOPICS: string[] = [...(Object.keys(topicLabels) as Topic[]).map((t) => `ex:${t}`), ...Object.keys(OTHER)]

export function skillLabel(topic: string): string {
  if (OTHER[topic]) return OTHER[topic]
  const t = topic.slice(3) as Topic
  return topic.startsWith('ex:') && topicLabels[t] ? topicLabels[t] : topic
}

/** Where to practise a topic. */
export function skillLink(topic: string): string {
  const [area, name] = topic.split(':')
  if (area === 'verb') return `/practice/verbs?group=${name}`
  if (area === 'num') return `/practice/numbers?mode=${name}`
  if (name === 'verbs' || name === 'translate' || name === 'nouns') return `/practice/exercises?kind=${name}`
  return `/practice/exercises?kind=choice&topics=${name}`
}

export interface Skill {
  topic: string
  label: string
  to: string
  right: number
  total: number
  /** Share right among the recent answers, 0–1. */
  pct: number
  /** When it was last practised (ms). */
  last: number
}

/** A score per practised topic, from its most recent answers. Weakest first. */
export function skillScores(logs: PracticeLog[], recent = RECENT_ANSWERS): Skill[] {
  const by = new Map<string, PracticeLog[]>()
  for (const l of logs) {
    const list = by.get(l.topic)
    if (list) list.push(l)
    else by.set(l.topic, [l])
  }
  return [...by.entries()]
    .map(([topic, list]) => {
      const last = list.sort((a, b) => b.at - a.at).slice(0, recent)
      const right = last.filter((l) => l.right).length
      return { topic, label: skillLabel(topic), to: skillLink(topic), right, total: last.length, pct: right / last.length, last: last[0].at }
    })
    .sort((a, b) => a.pct - b.pct || b.total - a.total || a.label.localeCompare(b.label))
}

/** A friendly word for a score. */
export function skillWord(s: Pick<Skill, 'pct' | 'total'>): string {
  if (s.total < 5) return 'Just started'
  if (s.pct >= 0.9) return 'Solid'
  if (s.pct >= 0.7) return 'Getting there'
  return 'Needs practice'
}
