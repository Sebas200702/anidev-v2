/**
 * Tests for the pure rules of the song page script: when the player docks on
 * the page, which item a click plays and what the like button shows next.
 *
 * @module domains/music/__tests__/components/music-page-helpers
 */
import { describe, expect, it } from 'vitest'
import {
  applyLike,
  buildPlayItem,
  getDockAction,
  getPlayLabel,
} from '@music/components/music-page/helpers'

const item = {
  uid: 'server',
  kind: 'music' as const,
  resourceId: 'music:7',
  title: 'Tank!',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId: 7, mode: 'audio' as const },
}

describe('getDockAction', () => {
  it('mounts the dock once this song is the one playing', () => {
    expect(
      getDockAction({
        currentId: 'music:7',
        pageId: 'music:7',
        isMounted: false,
      })
    ).toBe('mount')
  })

  it('removes the dock when another song or nothing is current', () => {
    expect(
      getDockAction({
        currentId: 'music:9',
        pageId: 'music:7',
        isMounted: true,
      })
    ).toBe('unmount')
    expect(
      getDockAction({
        currentId: undefined,
        pageId: 'music:7',
        isMounted: true,
      })
    ).toBe('unmount')
  })

  it('does nothing when the dock already matches', () => {
    expect(
      getDockAction({
        currentId: 'music:7',
        pageId: 'music:7',
        isMounted: true,
      })
    ).toBe('none')
    expect(
      getDockAction({
        currentId: 'music:9',
        pageId: 'music:7',
        isMounted: false,
      })
    ).toBe('none')
  })
})

describe('buildPlayItem', () => {
  it('gives each play a fresh uid and keeps the rest', () => {
    const first = buildPlayItem(item)
    const second = buildPlayItem(item)
    expect(first.uid).not.toBe('server')
    expect(first.uid).not.toBe(second.uid)
    expect(first).toMatchObject({ resourceId: 'music:7', title: 'Tank!' })
  })

  it('applies the chosen mode, version and resolution', () => {
    const played = buildPlayItem(item, {
      mode: 'video',
      version: 2,
      resolution: '1080p',
    })
    expect(played.payload).toEqual({
      musicId: 7,
      mode: 'video',
      version: 2,
      resolution: '1080p',
    })
  })

  it('leaves the original item untouched', () => {
    buildPlayItem(item, { mode: 'video', version: 2, resolution: '720p' })
    expect(item.payload).toEqual({ musicId: 7, mode: 'audio' })
  })
})

describe('getPlayLabel', () => {
  it('says what pressing the button does', () => {
    expect(getPlayLabel({ isThisSong: false, status: 'playing' })).toBe(
      'Reproducir'
    )
    expect(getPlayLabel({ isThisSong: true, status: 'playing' })).toBe('Pausar')
    expect(getPlayLabel({ isThisSong: true, status: 'paused' })).toBe(
      'Continuar'
    )
    expect(getPlayLabel({ isThisSong: true, status: 'loading' })).toBe(
      'Preparando…'
    )
  })
})

describe('applyLike', () => {
  it('flips the state and moves the count by one', () => {
    expect(applyLike({ isLiked: false, count: 4 })).toEqual({
      isLiked: true,
      count: 5,
    })
    expect(applyLike({ isLiked: true, count: 5 })).toEqual({
      isLiked: false,
      count: 4,
    })
  })

  it('never goes below zero', () => {
    expect(applyLike({ isLiked: true, count: 0 }).count).toBe(0)
  })
})
