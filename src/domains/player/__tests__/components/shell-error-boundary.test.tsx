// @vitest-environment happy-dom
/**
 * A render crash in the shell never leaves a silent frozen player.
 *
 * @module domains/player/__tests__/components/shell-error-boundary
 */
import { ShellErrorBoundary } from '@player/components/MediaShell/ShellErrorBoundary'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

let root: Root
let host: HTMLElement
let mounts = 0
let shouldCrash = true
let crashError: Error = new Error('Minified React error #185')

function Crashy() {
  if (shouldCrash) throw crashError
  mounts += 1
  return <p data-testid="player">player alive</p>
}

const render = (props: { onError?: (error: Error) => void } = {}) =>
  act(async () =>
    root.render(
      <ShellErrorBoundary {...props}>
        <Crashy />
      </ShellErrorBoundary>
    )
  )

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  mounts = 0
  shouldCrash = true
  crashError = new Error('Minified React error #185')
  window.sessionStorage.clear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.restoreAllMocks()
})

const button = (label: string) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent === label)

describe('ShellErrorBoundary', () => {
  it('shows an alert with Retry and Reload instead of a blank shell', async () => {
    await render()
    expect(host.querySelector('[role="alert"]')).not.toBeNull()
    expect(button('Retry')).toBeDefined()
    expect(button('Reload page')).toBeDefined()
  })

  it('reports the crash once', async () => {
    const onError = vi.fn()
    await render({ onError })
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error)
  })

  it('Retry remounts the player', async () => {
    await render()
    shouldCrash = false
    await act(async () => button('Retry')?.click())
    expect(host.querySelector('[role="alert"]')).toBeNull()
    expect(host.textContent).toContain('player alive')
    expect(mounts).toBeGreaterThan(0)
  })

  it('Reload page reloads the document', async () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    await render()
    await act(async () => button('Reload page')?.click())
    expect(reload).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })

  it('renders children untouched when nothing crashes', async () => {
    shouldCrash = false
    await render()
    expect(host.querySelector('[role="alert"]')).toBeNull()
    expect(host.textContent).toContain('player alive')
  })

  it('reloads once without calling onError on a stale-chunk load failure', async () => {
    const reload = vi.fn()
    const onError = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    crashError = new TypeError(
      'Failed to fetch dynamically imported module: https://anidev.app/_astro/player.js'
    )

    await render({ onError })

    expect(reload).toHaveBeenCalledTimes(1)
    expect(onError).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('falls back to crash notice and calls onError when chunk reload is in cooldown', async () => {
    const reload = vi.fn()
    const onError = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    crashError = new TypeError(
      'Failed to fetch dynamically imported module: https://anidev.app/_astro/player.js'
    )

    // First crash consumes the reload cooldown.
    await render({ onError })
    expect(reload).toHaveBeenCalledTimes(1)
    expect(onError).not.toHaveBeenCalled()

    // Second crash within cooldown falls back to showing the notice and reporting.
    await act(async () => button('Retry')?.click())

    expect(reload).toHaveBeenCalledTimes(1)
    expect(onError).toHaveBeenCalledTimes(1)
    expect(host.querySelector('[role="alert"]')).not.toBeNull()
    vi.unstubAllGlobals()
  })
})
