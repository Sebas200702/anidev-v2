/**
 * Test helper: mounts an element in a real React root attached to the
 * happy-dom document, with automatic cleanup.
 *
 * @module domains/player/__tests__/helpers/mount
 */
import { type ReactElement, act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach } from 'vitest'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const cleanups = new Set<() => void>()
afterEach(() => {
  for (const cleanup of [...cleanups]) cleanup()
})

/** Renders `element` into the document body and returns its host. */
export const mount = (element: ReactElement) => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const unmount = () => {
    if (!cleanups.delete(unmount)) return
    act(() => root.unmount())
    host.remove()
  }
  cleanups.add(unmount)
  act(() => root.render(element))
  return { host, unmount }
}

/** Clicks an element inside `act`. */
export const click = (element: Element | null) =>
  act(() => {
    ;(element as HTMLElement).click()
  })
