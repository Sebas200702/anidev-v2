/**
 * Unit tests for the automatic source fallback state of the episode player.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/source-fallback
 */
import { describe, expect, it } from 'vitest'
import {
  INITIAL_SOURCE_FALLBACK_STATE,
  resolveActiveSourceId,
  sourceFallbackReducer,
} from '@anime/components/videojs-episode-player/source-fallback'

const available = ['10', '40', '50', '60']

describe('resolveActiveSourceId', () => {
  it('starts on the highest-priority source', () => {
    expect(
      resolveActiveSourceId(INITIAL_SOURCE_FALLBACK_STATE, available)
    ).toBe('10')
  })

  it('keeps the selected source while it is still available', () => {
    const state = { ...INITIAL_SOURCE_FALLBACK_STATE, selectedId: '50' }
    expect(resolveActiveSourceId(state, available)).toBe('50')
  })

  it('falls back to the first source when the selection is gone', () => {
    const state = { ...INITIAL_SOURCE_FALLBACK_STATE, selectedId: '99' }
    expect(resolveActiveSourceId(state, available)).toBe('10')
  })

  it('returns null when there is nothing to play', () => {
    expect(resolveActiveSourceId(INITIAL_SOURCE_FALLBACK_STATE, [])).toBeNull()
  })
})

describe('sourceFallbackReducer — fail', () => {
  it('moves to the next source by priority when the active one fails', () => {
    const state = sourceFallbackReducer(INITIAL_SOURCE_FALLBACK_STATE, {
      type: 'fail',
      failedId: '10',
      available,
    })
    expect(state.selectedId).toBe('40')
    expect(state.failedIds).toEqual(['10'])
    expect(state.isExhausted).toBe(false)
  })

  it('skips sources that already failed', () => {
    const afterFirst = sourceFallbackReducer(INITIAL_SOURCE_FALLBACK_STATE, {
      type: 'fail',
      failedId: '10',
      available,
    })
    const afterSecond = sourceFallbackReducer(afterFirst, {
      type: 'fail',
      failedId: '40',
      available,
    })
    expect(afterSecond.selectedId).toBe('50')
    expect(afterSecond.failedIds).toEqual(['10', '40'])
  })

  it('wraps around to an untried source above a manual pick', () => {
    const picked = sourceFallbackReducer(INITIAL_SOURCE_FALLBACK_STATE, {
      type: 'select',
      id: '50',
    })
    const state = sourceFallbackReducer(picked, {
      type: 'fail',
      failedId: '50',
      available,
    })
    expect(state.selectedId).toBe('10')
  })

  it('marks the audio group exhausted when every source failed', () => {
    let state = INITIAL_SOURCE_FALLBACK_STATE
    for (const failedId of available) {
      state = sourceFallbackReducer(state, {
        type: 'fail',
        failedId,
        available,
      })
    }
    expect(state.isExhausted).toBe(true)
    expect(state.failedIds).toEqual(available)
  })

  it('ignores a repeated error from a source that already failed', () => {
    const once = sourceFallbackReducer(INITIAL_SOURCE_FALLBACK_STATE, {
      type: 'fail',
      failedId: '10',
      available,
    })
    expect(
      sourceFallbackReducer(once, { type: 'fail', failedId: '10', available })
    ).toBe(once)
  })
})

describe('sourceFallbackReducer — select and reset', () => {
  it('a manual pick clears the exhausted state and retries that source', () => {
    const exhausted = {
      selectedId: '60',
      failedIds: [...available],
      isExhausted: true,
    }
    const state = sourceFallbackReducer(exhausted, { type: 'select', id: '40' })
    expect(state).toEqual({
      selectedId: '40',
      failedIds: ['10', '50', '60'],
      isExhausted: false,
    })
  })

  it('reset returns to the initial state (audio switch)', () => {
    const dirty = { selectedId: '50', failedIds: ['10'], isExhausted: false }
    expect(sourceFallbackReducer(dirty, { type: 'reset' })).toEqual(
      INITIAL_SOURCE_FALLBACK_STATE
    )
  })
})
