import { describe, expect, it, vi } from 'vitest'

import { createLyrics } from '@player/components/cast-tv/lyrics'
import { pageTvDeps } from '@player/cast/tv-link/deps'
import { setTvUi } from '@player/cast/tv-ui'
import { lyricsPrefsStore } from '@player/services/lyrics'

describe('lyrics on the TV', () => {
  it('asks for the lines of the version that plays', () => {
    const fetchImpl = vi.fn(async () => new Response('{}'))
    createLyrics(fetchImpl as unknown as typeof fetch).load(7, 42)

    expect(fetchImpl).toHaveBeenCalledWith('/api/music/7/lyrics?cut=version:42')
  })

  it('follows the lyrics button of the player', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    // A chosen accent: reading the page's needs a canvas.
    setTvUi({ accent: '#112233' })
    const deps = pageTvDeps({ getStyle: vi.fn() } as never)
    const listener = vi.fn()
    const stop = deps.watchUi(listener)
    const was = deps.ui().lyrics

    lyricsPrefsStore.getState().toggleVisible()

    expect(deps.ui().lyrics).toBe(!was)
    expect(listener).toHaveBeenCalledOnce()
    stop()
    lyricsPrefsStore.getState().toggleVisible()
    setTvUi({ accent: undefined })
    vi.unstubAllGlobals()
  })
})
