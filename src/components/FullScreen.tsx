import { Outlet } from 'react-router'
import { Toaster } from './Toaster'

/** Layout for full-screen pages (welcome, flashcards, paste a list, trainers): no tab bar, toasts at the top. */
export function FullScreen() {
  return (
    <>
      <Outlet />
      <Toaster top />
    </>
  )
}
