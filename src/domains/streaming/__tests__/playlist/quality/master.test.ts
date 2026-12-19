/**
 * Unit tests for the synthetic master playlist and RESOLUTION annotation.
 *
 * @module domains/streaming/__tests__/playlist/quality/master
 */
import { describe, expect, it } from 'vitest'
import {
  annotateResolutions,
  scaleBandwidth,
  synthesizeMaster,
} from '@streaming/playlist/quality'

describe('synthesizeMaster', () => {
  it('lists variants highest first with estimated attributes', () => {
    const master = synthesizeMaster([
      { url: 'https://cdn.example/480/i.m3u8', height: 480 },
      { url: 'https://cdn.example/1080/i.m3u8', height: 1080 },
    ])
    const lines = master.split('\n')
    expect(lines[0]).toBe('#EXTM3U')
    expect(lines[1]).toMatch(
      /^#EXT-X-STREAM-INF:BANDWIDTH=\d+,RESOLUTION=1920x1080$/
    )
    expect(lines[2]).toBe('https://cdn.example/1080/i.m3u8')
    expect(lines[3]).toMatch(/RESOLUTION=854x480$/)
  })

  it('keeps a known bandwidth and extra attributes', () => {
    const master = synthesizeMaster([
      {
        url: 'u.m3u8',
        height: 720,
        bandwidth: 123456,
        extraAttributes: 'SUBTITLES="subs"',
      },
    ])
    expect(master).toContain(
      'BANDWIDTH=123456,RESOLUTION=1280x720,SUBTITLES="subs"'
    )
  })
})

describe('annotateResolutions', () => {
  const master = [
    '#EXTM3U',
    '#EXT-X-STREAM-INF:BANDWIDTH=5500000',
    '1080/index.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720',
    '720/index.m3u8',
    '#EXT-X-STREAM-INF:BANDWIDTH=100',
    'mystery.m3u8',
  ].join('\n')

  it('adds RESOLUTION only where missing and inferable', () => {
    const lines = annotateResolutions(master).split('\n')
    expect(lines[1]).toBe(
      '#EXT-X-STREAM-INF:BANDWIDTH=5500000,RESOLUTION=1920x1080'
    )
    expect(lines[3]).toBe(
      '#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720'
    )
    expect(lines[5]).toBe('#EXT-X-STREAM-INF:BANDWIDTH=100,RESOLUTION=426x240')
  })
})

describe('scaleBandwidth', () => {
  it('scales the declared bandwidth by the height ratio, monotonic', () => {
    expect(scaleBandwidth(2_000_000, 720, 1080)).toBe(3_000_000)
    expect(scaleBandwidth(2_000_000, 720, 360)).toBe(1_000_000)
    const ladder = [1080, 720, 480, 360].map((height) =>
      scaleBandwidth(4_000_000, 720, height)
    )
    expect(ladder).toEqual([...ladder].sort((a, b) => b - a))
  })
})

describe('master hygiene', () => {
  it('de-duplicates variants that share a height, first one wins', () => {
    const master = synthesizeMaster([
      { url: 'a.m3u8', height: 720, bandwidth: 2 },
      { url: 'b.m3u8', height: 720, bandwidth: 3 },
    ])
    expect(master.match(/EXT-X-STREAM-INF/g)).toHaveLength(1)
    expect(master).toContain('a.m3u8')
  })

  it('annotates only one variant per inferred height (CRLF input)', () => {
    const text = [
      '#EXTM3U',
      '#EXT-X-STREAM-INF:BANDWIDTH=5500000',
      'a.m3u8',
      '#EXT-X-STREAM-INF:BANDWIDTH=3600000',
      'b.m3u8',
      '',
    ].join('\r\n')
    const result = annotateResolutions(text)
    expect(result.match(/RESOLUTION=1920x1080/g)).toHaveLength(1)
    expect(result).toContain('#EXT-X-STREAM-INF:BANDWIDTH=3600000\nb.m3u8')
    expect(result).not.toContain('\r')
  })

  it('keeps a quoted CODECS list intact when annotating', () => {
    const text = [
      '#EXTM3U',
      '#EXT-X-STREAM-INF:BANDWIDTH=5500000,CODECS="avc1.64,mp4a.40"',
      '1080/i.m3u8',
      '#EXT-X-STREAM-INF:BANDWIDTH=900000',
      '480/i.m3u8',
    ].join('\n')
    expect(annotateResolutions(text)).toContain(
      'BANDWIDTH=5500000,CODECS="avc1.64,mp4a.40",RESOLUTION=1920x1080'
    )
  })
})
