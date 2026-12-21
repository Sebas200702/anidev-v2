import { startAudioBridge } from '@player/engines/audio-chain/bridge'
import {
  setMusicControls,
  musicSessionStore,
} from '@player/engines/audio/session'
import { DEFAULT_AUDIO } from '@player/default-extras'
import { createPlayerStore } from '@player/stores/use-player-store'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => setMusicControls(undefined))

const setup = () => {
  const store = createPlayerStore()
  const chain = { apply: vi.fn() }
  const setNormalize = vi.fn()
  setMusicControls({ setNormalize } as never)
  const stop = startAudioBridge(store, chain as never)
  const change = (audio: Partial<typeof DEFAULT_AUDIO>) =>
    store.setState((state) => ({
      prefs: { ...state.prefs, audio: { ...state.prefs.audio, ...audio } },
    }))
  return { store, chain, setNormalize, stop, change }
}

describe('startAudioBridge', () => {
  it('applies the preferences at once, normalizer included', () => {
    const { chain, setNormalize } = setup()
    expect(chain.apply).toHaveBeenCalledWith(DEFAULT_AUDIO)
    expect(setNormalize).toHaveBeenCalledWith(true)
  })

  it('applies each change to the chain without touching the normalizer', () => {
    const { chain, setNormalize, change } = setup()
    change({ preamp: 4 })
    expect(chain.apply).toHaveBeenCalledTimes(2)
    expect(chain.apply.mock.calls[1]?.[0]).toMatchObject({ preamp: 4 })
    expect(setNormalize).toHaveBeenCalledTimes(1)
  })

  it('moves the songs normalizer when it changes', () => {
    const { setNormalize, change } = setup()
    change({ normalize: false })
    expect(setNormalize).toHaveBeenLastCalledWith(false)
    expect(musicSessionStore.getState().normalize).toBe(false)
  })

  it('ignores changes of other preferences, and stops', () => {
    const { store, chain, stop, change } = setup()
    store.setState((state) => ({ prefs: { ...state.prefs, volume: 0.3 } }))
    expect(chain.apply).toHaveBeenCalledTimes(1)
    stop()
    change({ isMono: true })
    expect(chain.apply).toHaveBeenCalledTimes(1)
  })
})
