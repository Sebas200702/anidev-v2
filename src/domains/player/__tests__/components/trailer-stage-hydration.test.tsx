// @vitest-environment happy-dom
/**
 * Hydration of the trailer stage against the server markup.
 *
 * @module domains/player/__tests__/components/trailer-stage-hydration
 * @remarks
 * The server has no queue; the client restores it before hydrating. The stage
 * must therefore render nothing on the first client pass.
 */
import { dispatch } from '@player/commands'
import { TrailerStage } from '@player/components/TrailerStage'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { act } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeTrailer } from '@player/__tests__/helpers/youtube'

vi.mock('@player/components/MediaShell/browser', () => ({
  toggleFullscreen: () => undefined,
}))

afterEach(() => {
  playerStore.setState(createInitialState(), true)
  vi.restoreAllMocks()
})

const Layer = () => (
  <div>
    <TrailerStage />
    <div data-layer-overlay />
  </div>
)

describe('TrailerStage hydration', () => {
  it('matches the server markup when the client already holds a trailer', async () => {
    const host = document.createElement('div')
    host.innerHTML = renderToString(<Layer />)
    dispatch({ type: 'playNow', item: makeTrailer('abc123') })
    // The real store reads the saved queue at import, so its initial state
    // (the one hydration sees) already holds the trailer.
    vi.spyOn(playerStore, 'getInitialState').mockReturnValue(
      playerStore.getState()
    )
    const errors: unknown[] = []
    const root = await act(async () =>
      hydrateRoot(host, <Layer />, {
        onRecoverableError: (error) => errors.push(error),
      })
    )
    expect(errors).toEqual([])
    await act(async () => root.unmount())
  })
})
