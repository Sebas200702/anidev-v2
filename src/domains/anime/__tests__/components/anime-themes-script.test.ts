// @vitest-environment happy-dom
/**
 * Unit tests for the shared theme preview player.
 *
 * @module domains/anime/__tests__/components/anime-themes-script
 */
import { initThemePlayer } from '@anime/components/anime-themes/script'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

class FakeAudio extends EventTarget {
  static last: FakeAudio | undefined
  static nextPlay: () => Promise<void> = () => Promise.resolve()
  src = ''
  preload = ''
  currentTime = 0
  duration = Number.NaN
  pause = vi.fn()
  play = vi.fn(() => FakeAudio.nextPlay())
  constructor() {
    super()
    FakeAudio.last = this
  }
}

vi.stubGlobal('Audio', FakeAudio)

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const buttons = (source: string) => [
  ...document.querySelectorAll<HTMLButtonElement>(
    `[data-theme-play="${source}"]`
  ),
]
const click = (element: Element) =>
  element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
const card = (id: string) => document.getElementById(id) as HTMLElement
const audio = () => FakeAudio.last as FakeAudio

let dispose: () => void

beforeEach(() => {
  FakeAudio.nextPlay = () => Promise.resolve()
  document.body.innerHTML = `
    <article id="grid" data-theme-card>
      <button data-theme-play="a.mp3"><svg id="icon"></svg></button>
      <span data-theme-time="1:30">1:30</span>
    </article>
    <div id="list" data-theme-card>
      <button data-theme-play="a.mp3"></button>
    </div>
    <button data-theme-play="b.mp3"></button>
    <button id="empty" data-theme-play=""></button>
  `
  dispose = initThemePlayer()
})

afterEach(() => dispose())

describe('initThemePlayer', () => {
  it('plays a source and presses every twin', () => {
    click(document.getElementById('icon') as Element)
    expect(audio().src).toBe('a.mp3')
    expect(audio().preload).toBe('none')
    for (const twin of buttons('a.mp3'))
      expect(twin.getAttribute('aria-pressed')).toBe('true')
  })

  it('stops when a twin is clicked again', () => {
    click(buttons('a.mp3')[0])
    click(buttons('a.mp3')[1])
    expect(audio().pause).toHaveBeenCalled()
    expect(buttons('a.mp3')[0].getAttribute('aria-pressed')).toBe('false')
    expect(card('grid').style.getPropertyValue('--theme-progress')).toBe('0%')
  })

  it('switches to another source, resetting the first', () => {
    click(buttons('a.mp3')[0])
    click(buttons('b.mp3')[0])
    expect(audio().src).toBe('b.mp3')
    expect(buttons('a.mp3')[0].getAttribute('aria-pressed')).toBe('false')
    expect(buttons('b.mp3')[0].getAttribute('aria-pressed')).toBe('true')
  })

  it('reports progress on the cards and restores the clock', () => {
    click(buttons('a.mp3')[0])
    audio().currentTime = 15
    audio().duration = 60
    audio().dispatchEvent(new Event('timeupdate'))
    expect(card('grid').style.getPropertyValue('--theme-progress')).toBe('25%')
    expect(card('list').style.getPropertyValue('--theme-progress')).toBe('25%')
    const clock = card('grid').querySelector('[data-theme-time]')
    expect(clock?.textContent).toBe('0:15')
    audio().dispatchEvent(new Event('ended'))
    expect(clock?.textContent).toBe('1:30')
  })

  it('disables every twin of a source that fails to load', () => {
    click(buttons('a.mp3')[0])
    audio().dispatchEvent(new Event('error'))
    for (const twin of buttons('a.mp3')) {
      expect(twin.disabled).toBe(true)
      expect(twin.getAttribute('aria-label')).toBe('Preview unavailable')
    }
    audio().dispatchEvent(new Event('error'))
    expect(buttons('b.mp3')[0].disabled).toBe(false)
  })

  it('resets the button when playback is refused', async () => {
    FakeAudio.nextPlay = () => Promise.reject(new Error('NotAllowed'))
    click(buttons('a.mp3')[0])
    await flush()
    expect(buttons('a.mp3')[0].getAttribute('aria-pressed')).toBe('false')
  })

  it('keeps a newer preview when an older play is refused', async () => {
    FakeAudio.nextPlay = () => Promise.reject(new Error('Aborted'))
    click(buttons('a.mp3')[0])
    FakeAudio.nextPlay = () => Promise.resolve()
    click(buttons('b.mp3')[0])
    await flush()
    expect(buttons('b.mp3')[0].getAttribute('aria-pressed')).toBe('true')
  })

  it('ignores sourceless buttons and stray clicks', () => {
    click(document.getElementById('empty') as Element)
    click(document.body)
    document.dispatchEvent(new MouseEvent('click'))
    expect(document.querySelector('[aria-pressed]')).toBeNull()
  })

  it('replaces the previous listener and stops on dispose', () => {
    const second = initThemePlayer()
    click(buttons('a.mp3')[0])
    expect(buttons('a.mp3')[0].getAttribute('aria-pressed')).toBe('true')
    second()
    expect(buttons('a.mp3')[0].getAttribute('aria-pressed')).toBe('false')
    click(buttons('a.mp3')[0])
    expect(buttons('a.mp3')[0].getAttribute('aria-pressed')).toBe('false')
  })
})
