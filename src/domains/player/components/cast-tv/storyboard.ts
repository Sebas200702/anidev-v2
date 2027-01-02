/**
 * The storyboard of the episode, fetched once per URL for the seek preview.
 *
 * @module domains/player/components/cast-tv/storyboard
 */
import type { StoryboardCue } from '@player/engines/episode/previews/types'
import { parseStoryboardVtt } from '@player/engines/episode/previews/util'

export function createStoryboard(fetchImpl: typeof fetch = fetch) {
  let loaded: string | undefined
  let cues: StoryboardCue[] = []
  return {
    cues: () => cues,
    load(url: string | undefined) {
      if (url === loaded) return
      loaded = url
      cues = []
      if (!url) return
      const absolute = new URL(url, location.href).href
      fetchImpl(absolute)
        .then((response) => (response.ok ? response.text() : ''))
        .then((body) => {
          if (loaded === url) cues = parseStoryboardVtt(body, absolute)
        })
        // Without frames the seek shows the time only.
        .catch(() => undefined)
    },
  }
}
