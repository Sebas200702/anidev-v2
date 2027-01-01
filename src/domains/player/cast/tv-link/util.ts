/**
 * Feeds the AniDev receiver: screen settings, subtitle style and episode
 * facts go out, and a request for the next episode comes back.
 *
 * @module domains/player/cast/tv-link/util
 */
import {
  CAST_NAMESPACE,
  parseReceiverMessage,
  senderMessage,
  type SenderDraft,
} from '@player/cast/protocol'
import { basicTvEpisode, loadTvEpisode } from '@player/cast/tv-facts'
import { episodeKey } from '@player/cast/tv-screen'
import type { CastControl, ReceiverMedia } from '@player/cast/types'
import type { TvLinkDeps, TvSession } from './types'

/**
 * @remarks Everything the loading screen shows goes out before the media
 * does: messages sent after the load arrive when that screen is over.
 */
export function withTvScreen(
  control: CastControl,
  session: TvSession,
  deps: TvLinkDeps
): CastControl {
  /** Counts loads: facts of a replaced episode are not sent. */
  let loads = 0
  /** Episode the TV already describes, so a reload keeps its full facts. */
  let described: string | undefined
  const send = (draft: SenderDraft) =>
    session
      .sendMessage(CAST_NAMESPACE, senderMessage(draft))
      // A receiver without the channel still plays the video.
      .catch(() => undefined)
  const sendStyle = () => send({ type: 'subtitle-style', style: deps.style() })
  const sendUi = () =>
    send({
      type: 'ui',
      ui: { ...deps.ui(), device: session.getCastDevice().friendlyName },
    })
  const describe = (media: ReceiverMedia) => {
    const mine = loads
    const context = deps.context()
    const basic = basicTvEpisode(media, context)
    if (!basic) return
    if (episodeKey(basic) !== described)
      void send({ type: 'episode', episode: basic })
    described = episodeKey(basic)
    void loadTvEpisode(media, context).then((episode) => {
      if (episode && mine === loads) void send({ type: 'episode', episode })
    })
  }
  const onMessage = (_: string, data: string) => {
    if (parseReceiverMessage(data)?.type === 'next') deps.playNext()
  }
  session.addMessageListener(CAST_NAMESPACE, onMessage)
  const stopUi = deps.watchUi(() => void sendUi())

  return {
    ...control,
    async load(media) {
      loads += 1
      void sendUi()
      void sendStyle()
      describe(media)
      await control.load(media)
    },
    setTextStyle(style) {
      control.setTextStyle(style)
      void sendStyle()
    },
    end() {
      stopUi()
      session.removeMessageListener(CAST_NAMESPACE, onMessage)
      control.end()
    },
  }
}
