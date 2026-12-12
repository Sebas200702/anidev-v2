/**
 * Unit tests for the media layer geometry.
 *
 * @module domains/player/__tests__/components/layer-sync
 */
import { computeLayerBox } from '@player/components/MediaShell/layer-sync'
import { describe, expect, it } from 'vitest'

describe('computeLayerBox', () => {
  it('moves by transform and sizes in pixels', () => {
    expect(
      computeLayerBox({ left: 24, top: 96.5, width: 800, height: 450 })
    ).toEqual({
      transform: 'translate3d(24px, 96.5px, 0)',
      width: '800px',
      height: '450px',
    })
  })
})
