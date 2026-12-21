/**
 * Unit tests for the layer mode resolution and the clock format.
 *
 * @module domains/player/__tests__/utils/dock-mode
 */
import { formatClock, formatDuration } from '@player/utils/format-time'
import { resolveDockMode } from '@player/utils/dock-mode'
import { describe, expect, it } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

const playing = makeItem('a')
const other = makeItem('b')

describe('resolveDockMode', () => {
  it('stays docked while the page follows the queue to the next item', () => {
    // Episode 2 is current, the page still shows episode 1 and is on its way
    // to episode 2: no mini-player in between.
    expect(resolveDockMode(other, playing, false, false, true)).toEqual({
      layerMode: 'docked',
      dockState: 'active',
    })
  })

  it('hides the layer with no dock and nothing queued', () => {
    expect(resolveDockMode(undefined, null)).toEqual({
      layerMode: 'hidden',
      dockState: 'none',
    })
  })

  it('shows no mini-player while a click is on its way to the player page', () => {
    // A song card was pressed: the song plays at once, but its player page
    // has not arrived yet. No mini-player flashes in between.
    expect(resolveDockMode(playing, null, false, false, false, true)).toEqual({
      layerMode: 'hidden',
      dockState: 'none',
    })
    expect(resolveDockMode(playing, other, false, false, false, true)).toEqual({
      layerMode: 'hidden',
      dockState: 'idle',
    })
  })

  it('goes mini with no dock while something is current', () => {
    expect(resolveDockMode(playing, null).layerMode).toBe('mini')
  })

  it('docks the item the page shows when it is the current one', () => {
    expect(resolveDockMode(playing, { ...playing, uid: 'new' })).toEqual({
      layerMode: 'docked',
      dockState: 'active',
    })
  })

  it('docks the page item (to replace the current one) when the dock shows another', () => {
    expect(resolveDockMode(playing, other)).toEqual({
      layerMode: 'docked',
      dockState: 'idle',
    })
  })

  it('asks to load the dock item when nothing is current', () => {
    expect(resolveDockMode(undefined, other)).toEqual({
      layerMode: 'docked',
      dockState: 'idle',
    })
  })
})

const trailer = {
  uid: 't',
  kind: 'trailer' as const,
  resourceId: 'trailer:1',
  title: 'Trailer',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: { videoId: 'x' },
} as unknown as Parameters<typeof resolveDockMode>[1]

describe('resolveDockMode trailer facade', () => {
  it('keeps another current item as the mini on page entry', () => {
    expect(resolveDockMode(playing, trailer)).toEqual({
      layerMode: 'mini',
      dockState: 'idle',
    })
  })

  it('shows no layer when nothing is current, on entry or after', () => {
    for (const isPageEntry of [true, false])
      expect(resolveDockMode(undefined, trailer, false, isPageEntry)).toEqual({
        layerMode: 'hidden',
        dockState: 'idle',
      })
  })
})

describe('resolveDockMode without page entry', () => {
  it('keeps an item played over a different dock as a mini-player', () => {
    expect(resolveDockMode(playing, other, false, false)).toEqual({
      layerMode: 'mini',
      dockState: 'idle',
    })
  })

  it('still docks the current item and still loads an empty queue', () => {
    expect(
      resolveDockMode(playing, { ...playing, uid: 'new' }, false, false)
    ).toEqual({ layerMode: 'docked', dockState: 'active' })
    expect(resolveDockMode(undefined, other, false, false)).toEqual({
      layerMode: 'docked',
      dockState: 'idle',
    })
  })
})

describe('resolveDockMode floating', () => {
  it('floats the current item while its dock is out of view', () => {
    expect(resolveDockMode(playing, { ...playing, uid: 'new' }, true)).toEqual({
      layerMode: 'mini',
      dockState: 'active',
    })
  })

  it('ignores the flag when the dock does not show the current item', () => {
    expect(resolveDockMode(playing, other, true).layerMode).toBe('docked')
    expect(resolveDockMode(undefined, other, true).layerMode).toBe('docked')
  })
})

describe('formatClock', () => {
  it.each([
    [0, '00:00'],
    [65.9, '01:05'],
    [3600, '1:00:00'],
    [Number.NaN, '00:00'],
    [-4, '00:00'],
  ])('formats %s as %s', (seconds, expected) => {
    expect(formatClock(seconds)).toBe(expected)
  })
})

describe('formatDuration', () => {
  it.each([
    [0, '--:--'],
    [Number.NaN, '--:--'],
    [Number.POSITIVE_INFINITY, '--:--'],
    [-4, '--:--'],
    [65.9, '01:05'],
    [3600, '1:00:00'],
  ])('formats %s as %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected)
  })
})
