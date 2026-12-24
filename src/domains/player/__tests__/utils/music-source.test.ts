/**
 * Unit tests for music source URLs and version/resolution options.
 *
 * @module domains/player/__tests__/utils/music-source
 */
import {
  buildMusicSourceUrl,
  getDefaultSource,
  getResolutionOptions,
  getVersionOptions,
  hasVideoSource,
} from '@player/utils/music-source'
import { describe, expect, it } from 'vitest'

const source = (version: number, resolution?: string) => ({
  provider: 'a',
  audioUrl: 'x',
  version,
  resolution,
  videoUrl: resolution ? 'v' : undefined,
})

const sources = [
  source(1, '480p'),
  source(1, '720p'),
  source(2, '720p'),
  source(2, '1080p'),
  source(3),
]

describe('buildMusicSourceUrl', () => {
  it('builds the audio and video proxy URLs', () => {
    expect(buildMusicSourceUrl({ musicId: 7, mode: 'audio' })).toBe(
      '/media/music/7/audio'
    )
    expect(buildMusicSourceUrl({ musicId: 7, mode: 'video' })).toBe(
      '/media/music/7/video'
    )
  })

  it('adds the version and the resolution to the query', () => {
    expect(
      buildMusicSourceUrl({
        musicId: 7,
        mode: 'video',
        version: 2,
        resolution: '1080p',
      })
    ).toBe('/media/music/7/video?version=2&resolution=1080p')
  })

  it('never sends the resolution to the audio file', () => {
    expect(
      buildMusicSourceUrl({
        musicId: 7,
        mode: 'audio',
        version: 2,
        resolution: '1080p',
      })
    ).toBe('/media/music/7/audio?version=2')
  })
})

describe('source options', () => {
  it('lists the distinct versions in order', () => {
    expect(getVersionOptions(sources)).toEqual([1, 2, 3])
  })

  it('lists the video resolutions of a version, best first', () => {
    expect(getResolutionOptions(sources, 2)).toEqual(['1080p', '720p'])
    expect(getResolutionOptions(sources, 3)).toEqual([])
  })

  it('without a version it lists every resolution once', () => {
    expect(getResolutionOptions(sources)).toEqual(['1080p', '720p', '480p'])
  })

  it('without a choice, the first file of the list is what plays', () => {
    expect(getDefaultSource(sources, {})).toEqual({
      defaultVersion: 1,
      defaultResolution: '480p',
    })
  })

  it('a chosen version or resolution narrows what plays', () => {
    expect(getDefaultSource(sources, { version: 2 }).defaultResolution).toBe(
      '720p'
    )
    expect(getDefaultSource(sources, { resolution: '1080p' })).toEqual({
      defaultVersion: 2,
      defaultResolution: '1080p',
    })
  })

  it('a track without video still has a version', () => {
    expect(getDefaultSource([source(3)], {})).toEqual({
      defaultVersion: 3,
      defaultResolution: undefined,
    })
  })

  it('knows whether a version has video', () => {
    expect(hasVideoSource(sources, 1)).toBe(true)
    expect(hasVideoSource(sources, 3)).toBe(false)
    expect(hasVideoSource([], undefined)).toBe(false)
  })
})
