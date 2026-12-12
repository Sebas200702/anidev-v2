/**
 * Unit tests for the synthetic master playlist and RESOLUTION annotation.
 *
 * @module domains/streaming/__tests__/playlist/quality/master
 */
import { describe, expect, it } from 'vitest'
import {
  annotateResolutions,
  synthesizeMaster,
} from '../../../playlist/quality'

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
    const lines = annotateResolutions(
      master,
      'https://cdn.example/m.m3u8'
    ).split('\n')
    expect(lines[1]).toBe(
      '#EXT-X-STREAM-INF:BANDWIDTH=5500000,RESOLUTION=1920x1080'
    )
    expect(lines[3]).toBe(
      '#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720'
    )
    expect(lines[5]).toBe('#EXT-X-STREAM-INF:BANDWIDTH=100,RESOLUTION=426x240')
  })
})
