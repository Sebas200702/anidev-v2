// @vitest-environment happy-dom
/**
 * Regression tests for shell controls found failing in the functional audit.
 *
 * @module domains/player/__tests__/components/shell-controls
 */
import { dispatch, resetTransport } from '@player/commands'
import { clearUpNext } from '@player/commands/clear-queue'
import { QueueCrossfade } from '@player/components/QueueColumn/QueueControls'
import { MiniPlayerView } from '@player/components/MiniPlayer/MiniPlayerView'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

vi.mock('@components/confirm', () => ({
  confirmAction: vi.fn(async () => 'confirm'),
}))
vi.mock('@components/toaster', () => ({ toast: vi.fn() }))

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined
let host: HTMLElement

const mount = (node: React.ReactNode) => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root?.render(node))
}

beforeEach(() => {
  resetTransport()
  playerStore.setState(createInitialState(), true)
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  document.body.innerHTML = ''
})

describe('queue "Up next" clear', () => {
  it('removes only the upcoming rows and keeps the current item and history', async () => {
    for (const uid of ['a', 'b', 'c', 'd'])
      dispatch({ type: 'enqueue', item: makeItem(uid) })
    dispatch({ type: 'next', reason: 'user' })
    await clearUpNext()
    const { queue } = playerStore.getState()
    expect(queue.playOrder).toEqual(['a', 'b'])
    expect(queue.cursor).toBe(1)
    expect(queue.history.length).toBeGreaterThan(0)
  })
})

describe('English copy', () => {
  it('labels the queue crossfade slider in English', () => {
    const html = renderToStaticMarkup(
      <QueueCrossfade crossfadeSeconds={0} onCrossfade={vi.fn()} />
    )
    expect(html).toContain('Crossfade')
    expect(html).not.toContain('Fundido')
  })
})

describe('mini-player progress', () => {
  const view = (overrides: {
    onSeek?: (f: number) => void
    onSeekBy?: (d: 1 | -1) => void
  }) => (
    <MiniPlayerView
      title="Song"
      status="playing"
      progress={0.25}
      positionLabel="00:10"
      durationLabel="00:40"
      onToggle={vi.fn()}
      onPrevious={vi.fn()}
      onNext={vi.fn()}
      onClose={vi.fn()}
      onQueue={vi.fn()}
      {...overrides}
    />
  )

  it('exposes the progress line as a seek slider that follows the keyboard', () => {
    const onSeekBy = vi.fn()
    mount(view({ onSeek: vi.fn(), onSeekBy }))
    const slider = host.querySelector<HTMLElement>('[role="slider"]')
    expect(slider?.getAttribute('aria-valuenow')).toBe('25')
    act(() => {
      slider?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
      )
    })
    expect(onSeekBy).toHaveBeenCalledWith(1)
  })

  it('seeks to the pressed fraction of the line', () => {
    const onSeek = vi.fn()
    mount(view({ onSeek, onSeekBy: vi.fn() }))
    const slider = host.querySelector<HTMLElement>('[role="slider"]')
    if (!slider) throw new Error('missing slider')
    slider.getBoundingClientRect = () =>
      ({ left: 100, width: 200, top: 0, height: 12 }) as DOMRect
    slider.setPointerCapture = vi.fn()
    act(() => {
      slider.dispatchEvent(
        new MouseEvent('pointerdown', {
          clientX: 150,
          bubbles: true,
          button: 0,
        })
      )
    })
    expect(onSeek).toHaveBeenCalledWith(0.25)
  })
})
