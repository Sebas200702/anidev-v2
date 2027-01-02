// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'

import { createTvSubtitles } from '@player/components/cast-tv/subtitles'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'

describe('tv subtitles', () => {
  it('brings its track back when the Cast player drops or disables it', () => {
    const video = document.createElement('video')
    const host = document.createElement('div')
    const subtitles = createTvSubtitles(video, host)
    subtitles.load('https://anidev.app/es.vtt')
    const element = video.querySelector('track') as HTMLTrackElement
    const track = { mode: 'disabled', activeCues: [], addEventListener() {} }
    Object.defineProperty(element, 'track', { value: track })
    element.remove()

    subtitles.restyle(DEFAULT_SUBTITLE_STYLE)

    expect(element.parentNode).toBe(video)
    expect(track.mode).toBe('hidden')
  })
})
