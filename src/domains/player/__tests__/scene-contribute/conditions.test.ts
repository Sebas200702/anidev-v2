/**
 * Contributor conditions: cast, opt-out, saveData, source kind.
 *
 * @module domains/player/__tests__/scene-contribute/conditions
 */
import { describe, expect, it } from 'vitest'
import { writeSetting } from '@settings/utils/settings-store'
import {
  canContribute,
  CONTRIBUTE_PREF_KEY,
  readOptedIn,
  type ContributeConditions,
} from '@player/scene-contribute/conditions'

const base: ContributeConditions = {
  target: { url: 'https://app.test/api/stream/abc.m3u8', format: 'hls' },
  isCasting: false,
  optedIn: true,
  saveData: false,
  origin: 'https://app.test',
}

describe('canContribute', () => {
  it('accepts same-origin /api/stream HLS', () => {
    expect(canContribute(base)).toBe(true)
    expect(
      canContribute({
        ...base,
        target: { url: '/api/stream/x', format: 'HLS' },
      })
    ).toBe(true)
  })
  it.each([
    ['casting', { isCasting: true }],
    ['opted out', { optedIn: false }],
    ['saveData', { saveData: true }],
    ['mp4', { target: { url: base.target.url, format: 'mp4' } }],
    [
      'other origin',
      { target: { url: 'https://cdn.test/api/stream/x', format: 'hls' } },
    ],
    [
      'not the stream proxy',
      { target: { url: 'https://app.test/other/x.m3u8', format: 'hls' } },
    ],
  ])('refuses %s', (_name, patch) => {
    expect(canContribute({ ...base, ...patch })).toBe(false)
  })
})

describe('readOptedIn', () => {
  const store = (value: string | null) => ({ getItem: () => value })
  it('defaults to on', () => {
    expect(readOptedIn(store(null))).toBe(true)
  })
  it('is off only for an explicit 0/false', () => {
    expect(readOptedIn(store('0'))).toBe(false)
    expect(readOptedIn(store('false'))).toBe(false)
    expect(readOptedIn(store('1'))).toBe(true)
  })
  it('follows the settings toggle (anonymous too)', () => {
    const memory = new Map<string, string>()
    const ls = {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => void memory.set(k, v),
    }
    Object.assign(globalThis, {
      localStorage: ls,
      window: { dispatchEvent: () => true },
      StorageEvent: class {},
    })
    expect(readOptedIn()).toBe(true)
    writeSetting('site.privacy.imageSearch', false)
    expect(readOptedIn()).toBe(false)
    writeSetting('site.privacy.imageSearch', true)
    expect(readOptedIn()).toBe(true)
  })
  it('uses a stable key', () => {
    expect(CONTRIBUTE_PREF_KEY).toBe('anidev:image-search-contribute')
  })
})
