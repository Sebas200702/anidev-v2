// @vitest-environment happy-dom
import { PlaybackView } from '@player/components/SettingsAside/views/PlaybackView'
import { DEFAULT_PREFS } from '@player/constants'
import type { PlayerPrefs } from '@player/types'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

let root: Root
let host: HTMLElement
const onChange = vi.fn()
const prefs = (over: Partial<PlayerPrefs> = {}): PlayerPrefs => ({
  ...DEFAULT_PREFS,
  ...over,
})

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  onChange.mockClear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

const mount = (value: PlayerPrefs) =>
  act(async () =>
    root.render(<PlaybackView prefs={value} onChange={onChange} />)
  )
/** The preference object an interaction produced, from `base`. */
const applied = (base: PlayerPrefs): PlayerPrefs => {
  const change = onChange.mock.calls.at(-1)?.[0] as (
    p: PlayerPrefs
  ) => PlayerPrefs
  return change(base)
}
const control = (selector: string, text?: string) =>
  [...host.querySelectorAll<HTMLElement>(selector)].find(
    (el) => text === undefined || el.textContent?.includes(text)
  ) as HTMLElement

describe('PlaybackView interactions', () => {
  it('adds the episode kind to auto-next when it is off', async () => {
    const base = prefs({
      queue: { ...DEFAULT_PREFS.queue, autoNext: [] },
    })
    await mount(base)
    await act(async () => control('[role=switch]', 'Auto-play next').click())
    expect(applied(base).queue.autoNext).toEqual(['episode'])
  })

  it('removes the episode kind from auto-next when it is on', async () => {
    const base = prefs({
      queue: { ...DEFAULT_PREFS.queue, autoNext: ['episode', 'music'] },
    })
    await mount(base)
    await act(async () => control('[role=switch]', 'Auto-play next').click())
    expect(applied(base).queue.autoNext).toEqual(['music'])
  })

  it('changes how opening and ending skips work', async () => {
    await mount(prefs())
    await act(async () => control('[aria-pressed=false]', 'Never').click())
    expect(applied(prefs()).video.skipSegments).toBe('never')
  })

  it('changes what happens when returning to an episode', async () => {
    await mount(prefs())
    await act(async () => control('[role=radio]', 'Always start over').click())
    expect(applied(prefs()).video.resume).toBe('start')
  })

  it('changes the crossfade', async () => {
    await mount(prefs())
    const slider =
      host.querySelectorAll<HTMLInputElement>('input[type=range]')[0]
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )?.set
      setter?.call(slider, '7')
      slider?.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(applied(prefs()).crossfadeSeconds).toBe(7)
  })

  it('toggles floating on scroll', async () => {
    const base = prefs({ floatOnScroll: true })
    await mount(base)
    await act(async () => control('[role=switch]', 'Float on scroll').click())
    expect(applied(base).floatOnScroll).toBe(false)
  })

  it('changes the mini player place and keeps its other fields', async () => {
    const base = prefs()
    await mount(base)
    const places = [
      ...host.querySelectorAll<HTMLElement>('[aria-pressed=false]'),
    ]
    const target = places.at(-1) as HTMLElement
    await act(async () => target.click())
    const next = applied(base)
    expect(next.mini.place).not.toBe(base.mini.place)
    expect(next.mini.width).toBe(base.mini.width)
  })

  it('changes the mini player width', async () => {
    const base = prefs()
    await mount(base)
    const slider =
      host.querySelectorAll<HTMLInputElement>('input[type=range]')[1]
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )?.set
      setter?.call(slider, '320')
      slider?.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(applied(base).mini.width).toBe(320)
  })
})
