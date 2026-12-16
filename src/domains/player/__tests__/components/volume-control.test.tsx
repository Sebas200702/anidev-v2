// @vitest-environment happy-dom
/**
 * VolumeControl: the Mute button plus a slider that expands on hover/focus,
 * wired to the real player store through the bars.
 *
 * @module domains/player/__tests__/components/volume-control
 */
import { VolumeControl } from '@player/components/VolumeControl'
import { setVolume } from '@player/components/VolumeControl/volume-actions'
import { playerStore } from '@player/stores/use-player-store/store'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

describe('VolumeControl markup', () => {
  const html = (change: object = {}) =>
    renderToStaticMarkup(
      <VolumeControl
        isMuted={false}
        volume={0.4}
        onToggleMute={noop}
        onVolume={noop}
        {...change}
      />
    )

  it('keeps Mute and adds a keyboard range input named Volume', () => {
    const markup = html()
    expect(markup).toContain('aria-label="Mute"')
    expect(markup).toContain('type="range"')
    expect(markup).toContain('aria-label="Volume"')
    expect(markup).toContain('value="0.4"')
  })

  it('shows zero while muted and labels the button Unmute', () => {
    const markup = html({ isMuted: true })
    expect(markup).toContain('aria-label="Unmute"')
    expect(markup).toContain('value="0"')
  })

  it('expands on hover and focus and hides on touch devices', () => {
    const markup = html()
    expect(markup).toContain('group-hover/volume:w-16')
    expect(markup).toContain('group-focus-within/volume:w-16')
    expect(markup).toContain('pointer-coarse:hidden')
  })

  it('renders only Mute when no volume handler is given', () => {
    const markup = html({ onVolume: undefined })
    expect(markup).toContain('aria-label="Mute"')
    expect(markup).not.toContain('type="range"')
  })
})

describe('volume store actions', () => {
  let root: Root
  let host: HTMLElement
  beforeEach(() => {
    ;(
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    playerStore.setState((state) => ({
      prefs: { ...state.prefs, volume: 0.8, isMuted: true },
    }))
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    host.remove()
  })

  it('setVolume writes the volume and unmutes', () => {
    setVolume(0.3)
    const { prefs } = playerStore.getState()
    expect(prefs.volume).toBe(0.3)
    expect(prefs.isMuted).toBe(false)
  })

  it('changing the slider calls onVolume with a number', async () => {
    const onVolume = vi.fn()
    await act(async () =>
      root.render(
        <VolumeControl
          isMuted={false}
          volume={0.5}
          onToggleMute={noop}
          onVolume={onVolume}
        />
      )
    )
    const input = host.querySelector('input') as HTMLInputElement
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )?.set
    await act(async () => {
      setter?.call(input, '0.25')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(onVolume).toHaveBeenCalledWith(0.25)
  })
})
