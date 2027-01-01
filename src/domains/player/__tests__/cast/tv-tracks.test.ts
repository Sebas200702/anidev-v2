import { describe, expect, it } from 'vitest'

import { takeTextTrack } from '@player/cast/tv-tracks'

const tracks = [
  { trackId: 1, type: 'AUDIO' },
  { trackId: 2, type: 'TEXT', trackContentId: '/api/stream/en.vtt' },
  { trackId: 3, type: 'TEXT', trackContentId: '/api/stream/es.vtt' },
]

describe('takeTextTrack', () => {
  it('keeps the audio track active and hands over the chosen subtitles', () => {
    expect(takeTextTrack([1, 3], tracks)).toEqual({
      activeTrackIds: [1],
      url: '/api/stream/es.vtt',
    })
  })

  it('returns no subtitles when none is chosen', () => {
    expect(takeTextTrack([1], tracks)).toEqual({
      activeTrackIds: [1],
      url: undefined,
    })
    expect(takeTextTrack(undefined, undefined)).toEqual({
      activeTrackIds: [],
      url: undefined,
    })
  })
})
