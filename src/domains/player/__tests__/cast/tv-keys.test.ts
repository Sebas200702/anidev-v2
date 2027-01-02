import { describe, expect, it, vi } from 'vitest'
import { bindTvKeys } from '@player/components/cast-tv/keys'
import {
  createTvModel,
  holdsBack,
  reduceTv,
  tvView,
} from '@player/cast/tv-screen'

const press = (target: EventTarget, type: string, key: string) => {
  const event = Object.assign(new Event(type, { cancelable: true }), {
    key,
    repeat: false,
  })
  target.dispatchEvent(event)
  return event
}

describe('bindTvKeys', () => {
  it('keeps OK from the SDK, which would toggle a second time', () => {
    const target = new EventTarget()
    const onKey = vi.fn()
    const sdk = vi.fn()
    bindTvKeys(target, onKey)
    target.addEventListener('keydown', sdk)
    target.addEventListener('keyup', sdk)

    const down = press(target, 'keydown', 'Enter')
    press(target, 'keyup', 'Enter')

    expect(sdk).not.toHaveBeenCalled()
    expect(down.defaultPrevented).toBe(true)
    expect(onKey).toHaveBeenCalledTimes(1)
  })

  it('keeps the arrows that seek, which would jump twice as far', () => {
    const target = new EventTarget()
    const sdk = vi.fn()
    bindTvKeys(target, vi.fn())
    target.addEventListener('keydown', sdk)

    press(target, 'keydown', 'ArrowRight')
    press(target, 'keydown', 'ArrowLeft')

    expect(sdk).not.toHaveBeenCalled()
  })

  it('leaves the other keys to everyone', () => {
    const target = new EventTarget()
    const sdk = vi.fn()
    bindTvKeys(target, vi.fn())
    target.addEventListener('keydown', sdk)

    press(target, 'keydown', 'ArrowUp')

    expect(sdk).toHaveBeenCalledTimes(1)
  })

  it('keeps Back from closing the app while it has something to close', () => {
    const target = new EventTarget()
    let isOpen = true
    bindTvKeys(
      target,
      () => (isOpen = false),
      () => isOpen
    )

    const down = press(target, 'keydown', 'BrowserBack')
    const up = press(target, 'keyup', 'BrowserBack')
    const next = press(target, 'keydown', 'BrowserBack')

    expect(down.defaultPrevented).toBe(true)
    expect(up.defaultPrevented).toBe(true)
    expect(next.defaultPrevented).toBe(false)
  })
})

describe('holdsBack', () => {
  const idle = createTvModel()

  it('holds Back over a bar, a mark, a card or something playing', () => {
    expect(holdsBack(idle, 100)).toBe(false)
    expect(holdsBack({ ...idle, infoUntil: 200 }, 100)).toBe(true)
    expect(holdsBack({ ...idle, aim: { to: 1, until: 200 } }, 100)).toBe(true)
    expect(holdsBack({ ...idle, nextAt: 0 }, 100)).toBe(true)
    expect(holdsBack({ ...idle, isEndShown: true }, 100)).toBe(true)
    expect(holdsBack({ ...idle, state: 'playing' }, 100)).toBe(true)
    expect(holdsBack({ ...idle, isLeaving: true }, 100)).toBe(true)
  })
})

describe('Back while something plays', () => {
  const key = (name: string) => ({ type: 'key' as const, key: name, now: 100 })
  const playing = { ...createTvModel(), state: 'playing' as const }
  const asked = reduceTv(playing, key('BrowserBack')).model

  it('asks before it disconnects', () => {
    expect(asked.isLeaving).toBe(true)
    expect(tvView(asked, 100).isLeaving).toBe(true)
    expect(reduceTv(asked, key('Enter')).command).toEqual({ type: 'stop' })
  })

  it('goes on watching with a second Back', () => {
    const step = reduceTv(asked, key('BrowserBack'))

    expect(step.model.isLeaving).toBeFalsy()
    expect(step.command).toBeUndefined()
  })

  it('answers no other key while it asks', () => {
    expect(reduceTv(asked, key('ArrowRight')).model).toBe(asked)
  })
})
