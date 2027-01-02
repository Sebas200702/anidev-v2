/**
 * Keeps the TV on the song or the chapter the page plays.
 *
 * @module domains/player/cast/tv-link/media
 */
import type { SenderDraft } from '@player/cast/protocol'
import type { ReceiverMedia } from '@player/cast/types'
import type { TvLinkDeps } from './types'

export const createMediaFeed = (
  send: (draft: SenderDraft) => Promise<boolean>,
  deps: TvLinkDeps
) => {
  /** Chapter the TV has, so a redraw of the reader is not sent twice. */
  let sent = ''
  const sendChapter = () => {
    const chapter = deps.reading()
    const key = JSON.stringify(chapter)
    if (!chapter || key === sent) return
    sent = key
    void send({ type: 'chapter', chapter })
  }
  /** The song the TV has: what follows it changes with the queue. */
  let playing: { isVideo: boolean; key: string } | undefined
  const sendTrack = (isVideo: boolean, isNew = false) => {
    const track = deps.track(isVideo)
    const key = JSON.stringify(track)
    if (!track || (!isNew && key === playing?.key)) return
    playing = { isVideo, key }
    void send({ type: 'track', track })
  }
  const stop = deps.watchReading(() => {
    sendChapter()
    if (playing) sendTrack(playing.isVideo)
  })

  return {
    stop,
    feed(media: ReceiverMedia) {
      const kind = media.metadata?.kind
      sent = ''
      if (kind === 'manga') sendChapter()
      playing = undefined
      if (kind !== 'music') return
      sendTrack(media.contentType.startsWith('video/'), true)
    },
  }
}
