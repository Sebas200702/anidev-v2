// @vitest-environment happy-dom
/**
 * The dock's slots are known on the very first client render, so the queue
 * column portals in without waiting for an effect.
 *
 * @module domains/player/__tests__/components/use-dock-first-render
 */
import { type DockRefs, useDock } from '@player/components/MediaShell/use-dock'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const renders: DockRefs[] = []
const Probe = () => {
  renders.push(useDock())
  return null
}

describe('useDock first render', () => {
  it('returns the queue slot before any effect ran', async () => {
    document.body.innerHTML =
      '<div data-player-dock></div><aside data-player-queue></aside><div id="host"></div>'
    renders.length = 0
    const root = createRoot(document.getElementById('host') as HTMLElement)
    await act(() => root.render(<Probe />))
    expect(renders[0]?.queue).toBe(
      document.querySelector('[data-player-queue]')
    )
    expect(renders[0]?.element).not.toBeNull()
    await act(() => root.unmount())
  })
})
