/**
 * Everything the TV draws over the video, from one model.
 *
 * @module domains/player/components/cast-tv/stage
 */
import { type TvModel, tvView } from '@player/cast/tv-screen'
import { createLyrics } from './lyrics'
import { renderTv } from './render'
import { createStoryboard } from './storyboard'
import { createTvSubtitles } from './subtitles'

export const createStage = () => {
  const video = document.querySelector('video') as HTMLVideoElement
  const host = document.querySelector('[data-tv-subtitles]') as HTMLElement
  const subtitles = createTvSubtitles(video, host)
  const storyboard = createStoryboard()
  const lyrics = createLyrics()
  return {
    subtitles,
    draw(model: TvModel) {
      const view = tvView(model, Date.now())
      const position = Math.max(model.style.position, view.subtitleFloor)
      subtitles.restyle({ ...model.style, position })
      storyboard.load(model.episode?.storyboardUrl)
      const sung = model.ui.lyrics ? model.track : undefined
      lyrics.load(sung?.musicId, sung?.versionId)
      renderTv(model, view, storyboard.cues(), lyrics.lines())
    },
  }
}
