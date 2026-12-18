/**
 * "Remember my changes in each title": speed and server of an anime.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  preferServer,
  readTitlePref,
  writeTitlePref,
} from '@player/engines/episode/title-pref'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    },
  })
})

describe('title preference', () => {
  it('keeps speed and server per anime and merges changes', () => {
    writeTitlePref(10, { rate: 1.5 })
    writeTitlePref(10, { server: 'Alpha' })
    expect(readTitlePref(10)).toEqual({ rate: 1.5, server: 'Alpha' })
    expect(readTitlePref(11)).toEqual({})
  })

  it('ignores a speed out of range', () => {
    store.set('anidev:player:episode-title:10', '{"rate":9,"server":3}')
    expect(readTitlePref(10)).toEqual({})
  })

  it('keeps nothing when the viewer asked not to', () => {
    store.set(
      'anidev:player:prefs',
      JSON.stringify({ controls: { isRemembered: false } })
    )
    writeTitlePref(10, { rate: 2 })
    expect(store.has('anidev:player:episode-title:10')).toBe(false)
    store.set('anidev:player:episode-title:11', '{"rate":2}')
    expect(readTitlePref(11)).toEqual({})
  })
})

describe('preferServer', () => {
  const sources = [
    { id: 'a', serverName: 'Alpha' },
    { id: 'b', serverName: 'Beta' },
  ]

  it('moves the remembered server first, keeping the rest in order', () => {
    expect(preferServer(sources, 'Beta').map((s) => s.id)).toEqual(['b', 'a'])
  })

  it('leaves the order when that server is not there', () => {
    expect(preferServer(sources, 'Zed')).toBe(sources)
    expect(preferServer(sources, undefined)).toBe(sources)
  })
})
