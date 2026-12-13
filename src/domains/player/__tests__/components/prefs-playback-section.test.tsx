// @vitest-environment happy-dom
/**
 * Playback preferences: every control writes its own preference.
 *
 * @module domains/player/__tests__/components/prefs-playback-section
 */
import { PlaybackSection } from '@player/components/PrefsPanel/PlaybackSection'
import { DEFAULT_PREFS } from '@player/constants'
import type { PlayerPrefs } from '@player/types'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

let cleanup: (() => void) | undefined
afterEach(() => cleanup?.())

/** Renders the section and returns the prefs after one interaction. */
const interact = (act_: (host: HTMLElement) => void): PlayerPrefs => {
  const onChange = vi.fn()
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  cleanup = () => {
    act(() => root.unmount())
    host.remove()
  }
  act(() =>
    root.render(<PlaybackSection prefs={DEFAULT_PREFS} onChange={onChange} />)
  )
  act(() => act_(host))
  const change = onChange.mock.calls[0][0] as (p: PlayerPrefs) => PlayerPrefs
  return change(DEFAULT_PREFS)
}

const press = (host: HTMLElement, selector: string) =>
  (host.querySelector(selector) as HTMLElement).click()

const pressOption = (host: HTMLElement, legend: string, text: string) => {
  const group = [...host.querySelectorAll('fieldset')].find(
    (fieldset) => fieldset.querySelector('legend')?.textContent === legend
  )
  const button = [...(group?.querySelectorAll('button') ?? [])].find(
    (candidate) => candidate.textContent?.toLowerCase() === text.toLowerCase()
  )
  button?.click()
}

const slide = (host: HTMLElement, label: string, value: number) => {
  const input = host.querySelector(
    `input[aria-label="${label}"]`
  ) as HTMLInputElement
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value'
  )?.set
  setter?.call(input, String(value))
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('PlaybackSection', () => {
  it('toggles auto-play next', () => {
    const next = interact((host) =>
      press(host, '[aria-label="Auto-play next"]')
    )
    expect(next.video.autoEnqueueNext).toBe(
      !DEFAULT_PREFS.video.autoEnqueueNext
    )
    expect(next.mini).toEqual(DEFAULT_PREFS.mini)
  })

  it('picks a skip mode', () => {
    const next = interact((host) =>
      pressOption(host, 'Skip opening / ending', 'auto')
    )
    expect(next.video.skipSegments).toBe('auto')
  })

  it('picks the resume behaviour', () => {
    const next = interact((host) =>
      pressOption(host, 'When returning to an episode', 'ask')
    )
    expect(next.video.resume).toBe('ask')
  })

  it('sets the crossfade length', () => {
    const next = interact((host) => slide(host, 'Crossfade between tracks', 4))
    expect(next.crossfadeSeconds).toBe(4)
  })

  it('toggles float on scroll', () => {
    const next = interact((host) =>
      press(host, '[aria-label="Float on scroll"]')
    )
    expect(next.floatOnScroll).toBe(!DEFAULT_PREFS.floatOnScroll)
  })

  it('picks the mini player snapping', () => {
    const next = interact((host) =>
      pressOption(host, 'Mini player positions', 'free')
    )
    expect(next.mini.snap).toBe('free')
    expect(next.video).toEqual(DEFAULT_PREFS.video)
  })

  it('resizes the mini player', () => {
    const next = interact((host) => slide(host, 'Mini player size', 360))
    expect(next.mini.width).toBe(360)
  })
})
