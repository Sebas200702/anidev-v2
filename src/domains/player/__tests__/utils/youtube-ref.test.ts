import { describe, expect, it } from 'vitest'
import { parseYouTubeRef } from '@player/utils/youtube-ref'

const ID = 'dQw4w9WgXcQ'

describe('parseYouTubeRef', () => {
  it.each([
    [`https://youtu.be/${ID}`, { id: ID, startSeconds: 0, isShort: false }],
    [
      `https://www.youtube.com/watch?v=${ID}`,
      { id: ID, startSeconds: 0, isShort: false },
    ],
    [
      `https://www.youtube.com/watch?feature=share&v=${ID}`,
      { id: ID, startSeconds: 0, isShort: false },
    ],
    [
      `https://m.youtube.com/watch?v=${ID}`,
      { id: ID, startSeconds: 0, isShort: false },
    ],
    [
      `https://www.youtube.com/embed/${ID}`,
      { id: ID, startSeconds: 0, isShort: false },
    ],
    [
      `https://www.youtube-nocookie.com/embed/${ID}`,
      { id: ID, startSeconds: 0, isShort: false },
    ],
    [
      `https://www.youtube.com/shorts/${ID}`,
      { id: ID, startSeconds: 0, isShort: true },
    ],
  ])('parses %s', (url, expected) => {
    expect(parseYouTubeRef(url)).toEqual(expected)
  })

  it.each([
    [`https://youtu.be/${ID}?t=90`, 90],
    [`https://www.youtube.com/watch?v=${ID}&t=90s`, 90],
    [`https://www.youtube.com/watch?v=${ID}&t=1m30s`, 90],
    [`https://www.youtube.com/watch?v=${ID}&t=1h2m3s`, 3723],
    [`https://www.youtube.com/embed/${ID}?start=45`, 45],
    [`https://www.youtube.com/watch?v=${ID}&t=abc`, 0],
  ])('reads the start time of %s', (url, seconds) => {
    expect(parseYouTubeRef(url)?.startSeconds).toBe(seconds)
  })

  it.each([
    '',
    'not a url',
    'https://example.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/feed/subscriptions',
    'https://youtu.be/',
  ])('rejects %j', (input) => {
    expect(parseYouTubeRef(input)).toBeUndefined()
  })
})
