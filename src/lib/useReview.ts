import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from './db'
import { usePrefs } from './prefs'
import { ensureCards, queueStats } from './review'

/** Keeps flashcards in step with the notebook: new words and new translations get their cards. */
export function useCardSync() {
  const signature = useLiveQuery(async () => {
    let n = 0
    let sum = 0
    await db.entries.each((e) => {
      n++
      sum += e.updatedAt % 1e7
    })
    return `${n}:${sum}`
  }, [])
  useEffect(() => {
    if (signature) void ensureCards()
  }, [signature])
}

/** Cards due now and new cards available today, for the current study settings. Refreshes every minute. */
export function useQueueStats() {
  const { studyLang, direction, newPerDay, sessionSize } = usePrefs()
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 60_000)
    return () => clearInterval(t)
  }, [])
  return useLiveQuery(
    () => queueStats({ lang: studyLang, direction, newPerDay, size: sessionSize }),
    [studyLang, direction, newPerDay, sessionSize, tick],
  )
}
