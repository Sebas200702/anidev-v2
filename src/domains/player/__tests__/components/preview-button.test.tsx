// @vitest-environment happy-dom
/**
 * Unit tests for the preview button of a card.
 *
 * @module domains/player/__tests__/components/preview-button
 */
import { PreviewButton } from '@player/components/PreviewButton'
import {
  clearUnavailablePreviews,
  markPreviewUnavailable,
  previewSlot,
  previewStore,
} from '@player/services/preview'
import { act, Profiler } from 'react'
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
  clearUnavailablePreviews()
  Object.defineProperty(navigator, 'connection', {
    value: undefined,
    configurable: true,
  })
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

  const mountInCard = () => {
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
    return { card, inner }
  }
  const fire = (target: Element, event: Event) =>
    act(() => {
      target.dispatchEvent(event)
    })

  it('a card pointer enter only primes; it never starts a preview', () => {
    const { card, inner } = mountInCard()
    fire(card, new PointerEvent('pointerenter'))
    expect(previewSlot.prime).toHaveBeenCalledWith(1, expect.any(Object))
    expect(previewSlot.start).not.toHaveBeenCalled()
    act(() => inner.unmount())
  })

  it('primes on card focusin and on touchstart', () => {
    const { card, inner } = mountInCard()
    fire(card, new FocusEvent('focusin', { bubbles: true }))
    expect(previewSlot.prime).toHaveBeenCalledTimes(1)
    fire(card, new Event('touchstart'))
    expect(previewSlot.prime).toHaveBeenCalledTimes(2)
    act(() => inner.unmount())
  })

  it('never primes just because the card is in view', () => {
    const observe = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: (e: unknown[]) => void) {
          cb([{ isIntersecting: true }])
        }
        observe = observe
        disconnect = vi.fn()
      }
    )
    vi.useFakeTimers()
    const { inner } = mountInCard()
    vi.advanceTimersByTime(1000)
    expect(previewSlot.prime).not.toHaveBeenCalled()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    act(() => inner.unmount())
  })

  it('does not prime on intent under Save-Data', () => {
    Object.defineProperty(navigator, 'connection', {
      value: { saveData: true },
      configurable: true,
    })
    const { card, inner } = mountInCard()
    fire(card, new PointerEvent('pointerenter'))
    fire(card, new Event('touchstart'))
    expect(previewSlot.prime).not.toHaveBeenCalled()
    act(() => inner.unmount())
  })

  it('releases an abandoned hover and keeps an active track', () => {
    const { card, inner } = mountInCard()
    fire(card, new PointerEvent('pointerenter'))
    fire(card, new PointerEvent('pointerleave'))
    expect(previewSlot.release).toHaveBeenCalledWith(1)
    vi.mocked(previewSlot.release).mockClear()
    act(() => previewStore.setState({ musicId: 1, status: 'playing' }))
    fire(card, new PointerEvent('pointerenter'))
    fire(card, new PointerEvent('pointerleave'))
    expect(previewSlot.release).not.toHaveBeenCalled()
    act(() => inner.unmount())
  })

  it('keeps the element when a touch pointer leaves before the click', () => {
    const { card, inner } = mountInCard()
    fire(card, new Event('touchstart'))
    fire(card, new PointerEvent('pointerleave', { pointerType: 'touch' }))
    expect(previewSlot.release).not.toHaveBeenCalled()
    act(() => inner.unmount())
  })

  it('re-primes after its preview ended only while the pointer is on the card', () => {
    const { card, inner } = mountInCard()
    fire(card, new PointerEvent('pointerenter'))
    act(() => previewStore.setState({ musicId: 1, status: 'playing' }))
    vi.mocked(previewSlot.prime).mockClear()
    act(() => previewStore.setState({ status: 'idle' }))
    expect(previewSlot.prime).toHaveBeenCalledTimes(1)
    fire(card, new PointerEvent('pointerleave'))
    act(() => previewStore.setState({ musicId: 1, status: 'playing' }))
    vi.mocked(previewSlot.prime).mockClear()
    act(() => previewStore.setState({ status: 'idle' }))
    expect(previewSlot.prime).not.toHaveBeenCalled()
    act(() => inner.unmount())
  })

  it('shows a track that failed twice as unavailable and disabled', () => {
    markPreviewUnavailable(1)
    mount(<PreviewButton musicId={1} audioUrl="/media/music/1/audio" />)
    expect(button().disabled).toBe(true)
    expect(button().getAttribute('aria-label')).toBe('No preview')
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

  it('position ticks re-render only the active button', () => {
    const commits = { active: 0, other: 0 }
    const count = (key: 'active' | 'other') => (_id: string, phase: string) => {
      if (phase === 'update') commits[key] += 1
    }
    mount(
      <>
        <Profiler id="active" onRender={count('active')}>
          <PreviewButton musicId={1} audioUrl="/media/music/1/audio" />
        </Profiler>
        <Profiler id="other" onRender={count('other')}>
          <PreviewButton musicId={2} audioUrl="/media/music/2/audio" />
        </Profiler>
      </>
    )
    act(() =>
      previewStore.setState({ musicId: 1, status: 'playing', duration: 30 })
    )
    commits.active = 0
    commits.other = 0
    act(() => previewStore.setState({ position: 15 }))
    act(() => previewStore.setState({ position: 16 }))
    expect(commits.active).toBeGreaterThan(0)
    expect(commits.other).toBe(0)
  })

  it('the active button receives the updated progress', () => {
    mount(<PreviewButton musicId={1} audioUrl="/media/music/1/audio" />)
    act(() =>
      previewStore.setState({ musicId: 1, status: 'playing', duration: 30 })
    )
    act(() => previewStore.setState({ position: 15 }))
    expect(button().style.getPropertyValue('--p')).toBe('50%')
  })

  it('shows the error only on the card that failed', () => {
    mount(<PreviewButton musicId={2} audioUrl="/media/music/2/audio" />)
    act(() => previewStore.setState({ musicId: 1, status: 'error' }, false))
    expect(button().title).toBe('')
    expect(button().dataset.previewError).toBeUndefined()
  })
})
