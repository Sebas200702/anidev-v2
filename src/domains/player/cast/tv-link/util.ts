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
import type { CastControl, ReceiverMedia } from '@player/cast/types'
import { createChoices } from './choices'
import { createEndRelay } from './end'
import { createHandover } from './handover'
import { createMoveOn } from './move-on'
import { createEpisodeFeed } from './episode'
import { createMediaFeed } from './media'
import type { TvChange, TvLinkDeps, TvSession } from './types'

/**
 * @remarks Everything the loading screen shows goes out before the media
 * does: messages sent after the load arrive when that screen is over.
 */
export function withTvScreen(
  control: CastControl,
  session: TvSession,
  deps: TvLinkDeps
): CastControl {
  const send = (draft: SenderDraft) =>
    session
      .sendMessage(CAST_NAMESPACE, senderMessage(draft))
      .then(() => true)
      // Without the channel the video still plays.
      .catch(() => false)
  const confirmSent = (sent: Promise<boolean>, change: TvChange) =>
    void sent.then((isSent) => isSent && deps.confirm(change))
  /** Shows the change on the TV, then says so here. */
  const announce = (change: TvChange, value: string, title: string) =>
    void send({ type: 'notice', title }).then(
      (isSent) => isSent && deps.confirm(change, value)
    )
  // Speed and choices the TV has, to announce only real changes.
  let rate = 1
  let language: string | null | undefined
  const sendStyle = () => send({ type: 'subtitle-style', style: deps.style() })
  const sendUi = () =>
    send({
      type: 'ui',
      ui: { ...deps.ui(), device: session.getCastDevice().friendlyName },
    })
  const episodes = createEpisodeFeed(send, deps)
  const end = createEndRelay(control)
  const choices = createChoices(deps, announce, episodes.isShown)
  const moveOn = createMoveOn({
    uid: () => deps.playingUid(),
    next: () => deps.context().next,
    play: () => deps.playNext(),
  })
  const handover = createHandover(send, deps)
  /** What the TV was last given, for it to be asked for again. */
  let given: ReceiverMedia | undefined
  const retry = () => {
    if (!given) return
    const startAt = control.getSnapshot().position
    void control.load({ ...given, startAt, isPaused: false }).catch(() => {})
  }
  const onMessage = (_: string, data: string) => {
    const message = parseReceiverMessage(data)
    if (message?.type === 'next') deps.playNext()
    else if (message?.type === 'previous') deps.playPrevious()
    else if (message?.type === 'page') deps.turnPage(message.to)
    else if (message?.type === 'retry') retry()
    else if (message?.type === 'moved') handover.moved(message.uid)
    else {
      // Armed first: it holds even if the page trips on the end.
      if (message?.type === 'ended') moveOn.ended()
      else if (message?.type === 'stay') moveOn.cancel()
      end.hear(message?.type)
    }
  }
  session.addMessageListener(CAST_NAMESPACE, onMessage)
  const stopUi = deps.watchUi(() => confirmSent(sendUi(), 'settings'))

  const others = createMediaFeed(send, deps)
  const stopQueue = deps.watchReading(() => {
    episodes.refresh()
    handover.sendQueue()
  })
  const stopSkip = deps.watchSkip((label) => announce('skip', label, label))

  const feed = (media: ReceiverMedia) => {
    end.reset()
    moveOn.cancel()
    given = media
    rate = media.playbackRate ?? 1
    language = media.activeTextLanguage ?? null
    void sendUi()
    void sendStyle()
    handover.feed()
    episodes.feed(media)
    others.feed(media)
  }

  const attach = (media: ReceiverMedia) => {
    control.attach?.(media)
    choices.reset()
    feed(media)
  }

  return {
    ...control,
    subscribe: end.subscribe,
    attach,
    async load(media) {
      if (handover.isTaken()) return attach(media)
      const picked = choices.added(media)
      feed(media)
      await control.load(media)
      picked.forEach(choices.announce)
    },
    hold: (isOn) =>
      void send({ type: 'switching', isOn, to: deps.switchingTo() }),
    setRate(next) {
      control.setRate(next)
      if (next !== rate) announce('speed', `${next}x`, `Speed ${next}x`)
      rate = next
    },
    setTextStyle(style) {
      control.setTextStyle(style)
      confirmSent(sendStyle(), 'settings')
    },
    setTextTrack(next) {
      control.setTextTrack(next)
      if (next !== language) deps.confirm('subtitles')
      language = next
      handover.sendQueue()
    },
    end() {
      moveOn.cancel()
      stopUi()
      stopSkip()
      stopQueue()
      others.stop()
      session.removeMessageListener(CAST_NAMESPACE, onMessage)
      control.end()
    },
  }
}
