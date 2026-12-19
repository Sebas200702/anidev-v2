/**
 * Unit tests for sibling variant URL prediction.
 *
 * @module domains/streaming/__tests__/playlist/quality/siblings
 */
import { describe, expect, it } from 'vitest'
import { planSiblings } from '@streaming/playlist/quality'

const urls = (url: string, provider = 'direct') =>
  planSiblings(url, provider)?.candidates.map((candidate) => candidate.url)

describe('planSiblings', () => {
  it('swaps the height segment right before the playlist file name', () => {
    const plan = planSiblings(
      'https://cdn.example/hls/720/index.m3u8',
      'direct'
    )
    expect(plan?.height).toBe(720)
    expect(plan?.candidates.map(({ height }) => height)).toEqual([
      1080, 480, 360,
    ])
    expect(urls('https://cdn.example/hls/720/index.m3u8')?.[0]).toBe(
      'https://cdn.example/hls/1080/index.m3u8'
    )
  })

  it('keeps the live query string and never rewrites it', () => {
    expect(
      urls('https://cdn.example/hls/720/index.m3u8?token=720&e=1')?.[0]
    ).toBe('https://cdn.example/hls/1080/index.m3u8?token=720&e=1')
  })

  it('never matches the host or a numeric id elsewhere in the path', () => {
    expect(
      planSiblings('https://720.cdn.example/a/b.m3u8', 'direct')
    ).toBeUndefined()
    expect(
      planSiblings('https://cdn.example/1080/show/ep1.m3u8', 'direct')
    ).toBeUndefined()
  })

  it('uses the height next to the file name when an id also looks like one', () => {
    const plan = planSiblings(
      'https://cdn.example/1080/show/480/index.m3u8',
      'direct'
    )
    expect(plan?.height).toBe(480)
    expect(plan?.candidates[0]?.url).toBe(
      'https://cdn.example/1080/show/1080/index.m3u8'
    )
  })

  it('matches a height suffix on the file name only', () => {
    expect(urls('https://cdn.example/v/ep_720p.m3u8')?.[0]).toBe(
      'https://cdn.example/v/ep_1080p.m3u8'
    )
    expect(
      planSiblings('https://cdn.example/ep_720p/x.m3u8', 'direct')
    ).toBeUndefined()
  })

  it('returns nothing for providers without patterns', () => {
    expect(
      planSiblings('https://cdn.example/720/i.m3u8', 'sun')
    ).toBeUndefined()
  })
})
