// @vitest-environment happy-dom
/**
 * Unit tests for the preview button of a card.
 *
 * @module domains/player/__tests__/components/preview-button
 */
import { PreviewButton } from '@player/components/PreviewButton'
import { previewSlot, previewStore } from '@player/services/preview'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLElement
let root: Root
const mount = (node: React.ReactNode) =>
  act(() => {
    root.render(node)
  })
const button = () => host.querySelector('button') as HTMLButtonElement

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  vi.spyOn(previewSlot, 'prime').mockImplementation(() => {})
  vi.spyOn(previewSlot, 'release').mockImplementation(() => {})
  vi.spyOn(previewSlot, 'start').mockResolvedValue(undefined)
  vi.spyOn(previewSlot, 'stop').mockImplementation(() => {})
  previewStore.setState({ status: 'idle', position: 0, duration: 0 }, false)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
})

describe('PreviewButton', () => {
  it('renders the ring when the card carries its own audio', () => {
    const html = renderToStaticMarkup(
      <PreviewButton
        musicId={1}
        audioUrl="/media/music/1/audio"
        duration={200}
      />
    )
    expect(html).toContain('aria-label="Play 30-second preview"')
    expect(html).toContain('aria-pressed="false"')
  })

  it('renders no control when the card has no audio', () => {
    expect(renderToStaticMarkup(<PreviewButton musicId={1} />)).toBe('')
    expect(
      renderToStaticMarkup(<PreviewButton musicId={1} audioUrl={null} />)
    ).toBe('')
  })

  it('a click starts the preview synchronously with the card audio', () => {
    mount(
      <PreviewButton
        musicId={1}
        audioUrl="/media/music/1/audio"
        duration={90}
      />
    )
    act(() => button().click())
    expect(previewSlot.start).toHaveBeenCalledWith(1, {
      audioUrl: '/media/music/1/audio',
      duration: 90,
    })
  })

  it('a second click stops it and the label says so', () => {
    mount(<PreviewButton musicId={1} audioUrl="/media/music/1/audio" />)
    act(() => previewStore.setState({ musicId: 1, status: 'playing' }))
    expect(button().getAttribute('aria-label')).toBe('Stop preview')
    expect(button().getAttribute('aria-pressed')).toBe('true')
    act(() => button().click())
    expect(previewSlot.stop).toHaveBeenCalled()
    expect(previewSlot.start).not.toHaveBeenCalled()
  })

  it('primes on pointer down and focus, never on hover', () => {
    mount(<PreviewButton musicId={1} audioUrl="/media/music/1/audio" />)
    button().dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    button().dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
    expect(previewSlot.start).not.toHaveBeenCalled()
    expect(previewSlot.prime).not.toHaveBeenCalled()
    act(() => {
      button().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    })
    expect(previewSlot.prime).toHaveBeenCalledTimes(1)
    act(() => button().focus())
    expect(previewSlot.prime).toHaveBeenCalledTimes(2)
    expect(previewSlot.start).not.toHaveBeenCalled()
  })

  it('a card pointer enter only primes; it never starts a preview', () => {
    host.innerHTML = ''
    const card = document.createElement('article')
    card.setAttribute('data-preview-card', '')
    host.append(card)
    const inner = createRoot(card)
    act(() => {
      inner.render(
        <PreviewButton musicId={1} audioUrl="/media/music/1/audio" />
      )
    })
    act(() => {
      card.dispatchEvent(new PointerEvent('pointerenter'))
    })
    expect(previewSlot.prime).toHaveBeenCalledWith(1, expect.any(Object))
    expect(previewSlot.start).not.toHaveBeenCalled()
    act(() => inner.unmount())
  })

  it('explains a failed preview and stays clickable to retry', () => {
    mount(<PreviewButton musicId={1} audioUrl="/media/music/1/audio" />)
    act(() => previewStore.setState({ musicId: 1, status: 'error' }, false))
    expect(button().title).toBe('Preview unavailable')
    expect(button().dataset.previewError).toBe('')
    expect(button().getAttribute('aria-pressed')).toBe('false')
    expect(button().disabled).toBe(false)
    expect(button().getAttribute('aria-label')).toBe('Play 30-second preview')
    act(() => button().click())
    expect(previewSlot.start).toHaveBeenCalled()
  })

  it('shows the error only on the card that failed', () => {
    mount(<PreviewButton musicId={2} audioUrl="/media/music/2/audio" />)
    act(() => previewStore.setState({ musicId: 1, status: 'error' }, false))
    expect(button().title).toBe('')
    expect(button().dataset.previewError).toBeUndefined()
  })
})
