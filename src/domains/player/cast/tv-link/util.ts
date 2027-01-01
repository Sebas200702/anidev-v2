/**
 * Feeds the AniDev receiver: screen settings, subtitle style and episode
 * facts go out, and a request for the next episode comes back.
 *
 * @module domains/player/cast/tv-link/util
 */
import {
  CAST_NAMESPACE,
  DEFAULT_TV_UI,
  parseReceiverMessage,
  senderMessage,
  type SenderDraft,
} from '@player/cast/protocol'
import { loadTvEpisode } from '@player/cast/tv-facts'
import type { CastControl } from '@player/cast/types'
import type { TvLinkDeps, TvSession } from './types'

export function withTvScreen(
  control: CastControl,
  session: TvSession,
  deps: TvLinkDeps
): CastControl {
  /** Counts loads: facts of a replaced episode are not sent. */
  let loads = 0
  const send = (draft: SenderDraft) =>
    session
      .sendMessage(CAST_NAMESPACE, senderMessage(draft))
      // A receiver without the channel still plays the video.
      .catch(() => undefined)
  const sendStyle = () => send({ type: 'subtitle-style', style: deps.style() })
  const onMessage = (_: string, data: string) => {
    if (parseReceiverMessage(data)?.type === 'next') deps.playNext()
  }
  session.addMessageListener(CAST_NAMESPACE, onMessage)

  return {
    ...control,
    async load(media) {
      loads += 1
      const mine = loads
      await control.load(media)
      const device = session.getCastDevice().friendlyName
      const accent = deps.accent() ?? DEFAULT_TV_UI.accent
      void send({
        type: 'ui',
        ui: { ...DEFAULT_TV_UI, accent, device },
      })
      void sendStyle()
      void loadTvEpisode(media, deps.context()).then((episode) => {
        if (episode && mine === loads) void send({ type: 'episode', episode })
      })
    },
    setTextStyle(style) {
      control.setTextStyle(style)
      void sendStyle()
    },
    end() {
      session.removeMessageListener(CAST_NAMESPACE, onMessage)
      control.end()
    },
  }
}
