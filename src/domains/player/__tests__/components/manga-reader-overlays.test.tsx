// @vitest-environment happy-dom
/**
 * Reader overlays: direction toast, tap-zone help, zoom minimap, the mobile
 * top bar overflow menu and the pan reset.
 *
 * @module domains/player/__tests__/components/manga-reader-overlays
 */
import { DirectionToast } from '@player/components/MangaReader/DirectionToast'
import { ImmersiveTopBar } from '@player/components/MangaReader/ImmersiveTopBar'
import { TapZoneHelp } from '@player/components/MangaReader/TapZoneHelp'
import { ZoomMinimap } from '@player/components/MangaReader/ZoomMinimap'
import { usePan } from '@player/components/MangaReader/use-pan'
import { act, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let root: Root
let host: HTMLElement

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  vi.useRealTimers()
  await act(async () => root.unmount())
  host.remove()
})

const render = (node: React.ReactNode) => act(async () => root.render(node))
const text = () => host.textContent ?? ''

describe('direction toast', () => {
  it('stays hidden on first render, shows on change, then fades after 1.5s', async () => {
    vi.useFakeTimers()
    await render(<DirectionToast direction="rtl" />)
    expect(host.querySelector('[data-manga-toast]')).toBeNull()
    await render(<DirectionToast direction="ltr" />)
    expect(text()).toContain('Comic')
    expect(text()).toContain('Left to right')
    await act(async () => void vi.advanceTimersByTime(1500))
    expect(host.querySelector('[data-manga-toast]')).toBeNull()
  })
})

describe('tap zone help', () => {
  const labels = () =>
    [...host.querySelectorAll('[data-zone]')].map((el) => el.textContent)

  it('flips with the reading direction (30 / 40 / 30)', async () => {
    await render(<TapZoneHelp direction="rtl" onClose={() => {}} />)
    expect(labels()).toEqual([
      expect.stringContaining('Next page'),
      expect.stringContaining('Controls'),
      expect.stringContaining('Previous page'),
    ])
    await render(<TapZoneHelp direction="ltr" onClose={() => {}} />)
    expect(labels()[0]).toContain('Previous page')
    expect(labels()[2]).toContain('Next page')
  })

  it('uses top and bottom zones in vertical reading', async () => {
    await render(<TapZoneHelp direction="vertical" onClose={() => {}} />)
    expect(labels()[0]).toContain('Scroll up')
    expect(labels()[2]).toContain('Scroll down')
  })

  it('closes on click', async () => {
    const onClose = vi.fn()
    await render(<TapZoneHelp direction="rtl" onClose={onClose} />)
    await act(async () =>
      host.querySelector<HTMLElement>('[data-manga-zone-help]')?.click()
    )
    expect(onClose).toHaveBeenCalled()
  })
})

describe('zoom minimap', () => {
  it('draws the viewport rectangle and resets the zoom', async () => {
    const onReset = vi.fn()
    await render(
      <ZoomMinimap
        url="/p.webp"
        rect={{ left: 0.25, top: 0.1, width: 0.5, height: 0.4 }}
        onReset={onReset}
      />
    )
    const box = host.querySelector<HTMLElement>('[data-manga-minimap] i')
    expect(box?.style.left).toBe('25%')
    expect(box?.style.top).toBe('10%')
    expect(box?.style.width).toBe('50%')
    expect(box?.style.height).toBe('40%')
    const reset = [...host.querySelectorAll('button')].find(
      (el) => el.textContent?.trim() === 'Reset zoom'
    )
    await act(async () => reset?.click())
    expect(onReset).toHaveBeenCalled()
  })
})

describe('mobile top bar', () => {
  const props = {
    title: 'Frieren',
    chapterLabel: 'Ch. 2',
    language: 'en',
    isLanguageOpen: false,
    isReadingOpen: false,
    isSettingsOpen: false,
    languageMenu: null,
    readingMenu: null,
    onExit: vi.fn(),
    onLanguage: vi.fn(),
    onReading: vi.fn(),
    onSettings: vi.fn(),
    onQueue: vi.fn(),
  }
  const more = () =>
    host.querySelector<HTMLElement>('button[aria-label="More options"]')

  it('keeps reading, settings and queue behind a more menu', async () => {
    await render(<ImmersiveTopBar {...props} />)
    expect(host.querySelector('[data-manga-more-menu]')).toBeNull()
    await act(async () => more()?.click())
    const item = (label: string) =>
      [
        ...host.querySelectorAll<HTMLElement>('[data-manga-more-menu] button'),
      ].find((el) => el.textContent?.trim() === label)
    await act(async () => item('Queue')?.click())
    expect(props.onQueue).toHaveBeenCalled()
    expect(host.querySelector('[data-manga-more-menu]')).toBeNull()
    await act(async () => more()?.click())
    await act(async () => item('Settings')?.click())
    expect(props.onSettings).toHaveBeenCalled()
  })
})

const Harness = (props: { zoom: number; onPan: (y: number) => void }) => {
  const { pan, update } = usePan(
    { width: 400, height: 600 },
    { width: 400, height: 1200 },
    props.zoom,
    'a'
  )
  useEffect(() => props.onPan(pan.y), [pan.y, props])
  ;(globalThis as { __update?: typeof update }).__update = update
  return null
}

describe('pan reset', () => {
  it('returns to the top edge when the zoom goes back to 1', async () => {
    const seen: number[] = []
    const onPan = (y: number) => void seen.push(y)
    await render(<Harness zoom={2} onPan={onPan} />)
    await act(async () =>
      (globalThis as { __update?: (p: object, s: object) => void }).__update?.(
        { x: 0, y: -400 },
        { width: 800, height: 2400 }
      )
    )
    expect(seen.at(-1)).toBe(-400)
    await render(<Harness zoom={1} onPan={onPan} />)
    expect(seen.at(-1)).toBe(300)
  })
})
