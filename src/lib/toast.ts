import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  message: string
  action?: { label: string; run: () => void }
}

let current: Toast | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let seq = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Show a short message at the bottom, optionally with an action such as Undo. */
export function toast(message: string, action?: Toast['action'], ms = 5000) {
  clearTimeout(timer)
  current = { id: ++seq, message, action }
  emit()
  timer = setTimeout(dismissToast, ms)
}

export function dismissToast() {
  current = null
  emit()
}

export function useToast(): Toast | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
