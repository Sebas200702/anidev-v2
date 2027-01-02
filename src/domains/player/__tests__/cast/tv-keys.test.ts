import { describe, expect, it, vi } from 'vitest'
import { bindTvKeys } from '@player/components/cast-tv/keys'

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
})
