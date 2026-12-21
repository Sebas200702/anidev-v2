/**
 * Unit tests for the HLS quality classifier (cases A to E).
 *
 * @module domains/streaming/__tests__/playlist/quality/classifier
 */
import { describe, expect, it } from 'vitest'
import {
  classifyPlaylist,
  estimateBandwidth,
  inferHeight,
} from '@streaming/playlist/quality'

const MASTER_WITH_RESOLUTION = [
  '#EXTM3U',
  '#EXT-X-STREAM-INF:BANDWIDTH=5500000,RESOLUTION=1920x1080',
  '1080/index.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720',
  '720/index.m3u8',
].join('\n')

const MASTER_WITHOUT_RESOLUTION = [
  '#EXTM3U',
  '#EXT-X-STREAM-INF:BANDWIDTH=5500000',
  '1080/index.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=2500000',
  '720/index.m3u8',
].join('\n')

const MEDIA = [
  '#EXTM3U',
  '#EXT-X-TARGETDURATION:6',
  '#EXTINF:6.0,',
  'seg-1.ts',
  '#EXT-X-ENDLIST',
].join('\n')

const SINGLE_VARIANT_MASTER = [
  '#EXTM3U',
  '#EXT-X-STREAM-INF:BANDWIDTH=2500000',
  'index.m3u8',
].join('\n')

const base = {
  baseUrl: 'https://cdn.example/hls/720/master.m3u8',
  provider: 'direct',
  hasPeerSources: false,
}

describe('classifyPlaylist', () => {
  it('A: master with two variants and RESOLUTION', () => {
    expect(classifyPlaylist({ ...base, text: MASTER_WITH_RESOLUTION })).toBe(
      'A'
    )
  })

  it('B: master with two variants and no RESOLUTION', () => {
    expect(classifyPlaylist({ ...base, text: MASTER_WITHOUT_RESOLUTION })).toBe(
      'B'
    )
  })

  it('C: media playlist whose URL has a predictable height token', () => {
    expect(classifyPlaylist({ ...base, text: MEDIA })).toBe('C')
  })

  it('C: single-variant master resolves the variant URL for the pattern', () => {
    expect(
      classifyPlaylist({
        ...base,
        baseUrl: 'https://cdn.example/hls/master.m3u8',
        text: SINGLE_VARIANT_MASTER.replace('index.m3u8', '720/index.m3u8'),
      })
    ).toBe('C')
  })

  it('D: single quality without predictable siblings but with peers', () => {
    expect(
      classifyPlaylist({
        ...base,
        baseUrl: 'https://cdn.example/a/b.m3u8',
        text: MEDIA,
        hasPeerSources: true,
      })
    ).toBe('D')
  })

  it('E: single quality, nothing else', () => {
    expect(
      classifyPlaylist({
        ...base,
        baseUrl: 'https://cdn.example/a/b.m3u8',
        text: MEDIA,
      })
    ).toBe('E')
  })

  it('E: provider without sibling patterns never reaches C', () => {
    expect(classifyPlaylist({ ...base, provider: 'sun', text: MEDIA })).toBe(
      'E'
    )
  })
})

describe('inferHeight', () => {
  it.each([
    ['https://cdn.example/hls/720/index.m3u8', undefined, 720],
    ['https://cdn.example/hls/ep_1080p.m3u8', undefined, 1080],
    ['https://cdn.example/2024/index.m3u8', 1_800_000, 720],
    ['https://cdn.example/index.m3u8', 5_000_000, 1080],
    ['https://cdn.example/index.m3u8', undefined, undefined],
    ['https://cdn.example/2160/index.m3u8', undefined, 2160],
    ['https://cdn.example/index.m3u8', 2_200_000, 1080],
    ['https://cdn.example/index.m3u8', 1_300_000, 720],
  ])('%s + %s -> %s', (url, bandwidth, expected) => {
    expect(inferHeight(url, bandwidth)).toBe(expected)
  })
})

describe('estimates round-trip through inference', () => {
  it.each([1080, 720, 480, 360, 240])('%sp', (height) => {
    const bandwidth = estimateBandwidth(height)
    expect(inferHeight('https://cdn.example/index.m3u8', bandwidth)).toBe(
      height
    )
  })

  it('is strictly increasing with height', () => {
    const heights = [240, 360, 480, 540, 720, 1080, 1440, 2160]
    const values = heights.map(estimateBandwidth)
    expect(values).toEqual([...values].sort((a, b) => a - b))
    expect(new Set(values).size).toBe(values.length)
  })
})
