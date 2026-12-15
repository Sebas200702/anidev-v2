// @vitest-environment happy-dom
/**
 * KindSettings loads a kind's settings only once the aside opens.
 *
 * @module domains/player/__tests__/components/kind-settings-lazy
 */
import { KindSettings } from '@player/components/SettingsAside/KindSettings'
import { closeSettings, openSettings } from '@player/services/settings-aside'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const loaded = vi.hoisted(() => ({ music: 0 }))

vi.mock('@player/components/SettingsAside/MusicSettings', () => {
  loaded.music += 1
  return { MusicSettings: () => <div data-music-settings /> }
})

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

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  closeSettings()
})

describe('KindSettings', () => {
  it('fetches the kind tree only after the aside opens, then keeps it mounted', async () => {
    await act(async () =>
      root.render(<KindSettings kind="music" target={host} />)
    )
    expect(loaded.music).toBe(0)
    expect(host.querySelector('[data-music-settings]')).toBeNull()

    await act(async () => openSettings())
    await vi.waitFor(() =>
      expect(host.querySelector('[data-music-settings]')).not.toBeNull()
    )
    expect(loaded.music).toBe(1)

    await act(async () => closeSettings())
    expect(host.querySelector('[data-music-settings]')).not.toBeNull()
  })

  it('renders nothing for an unknown kind', async () => {
    await act(async () =>
      root.render(<KindSettings kind="podcast" target={host} />)
    )
    await act(async () => openSettings())
    expect(host.innerHTML).toBe('')
  })
})
