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
import { createEndRelay } from './end'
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
  /** Counts loads: facts of a replaced episode are not sent. */
  let loads = 0
  /** Episode the TV already describes, so a reload keeps its full facts. */
  let described: string | undefined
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
  let choices: string[] = []
  let language: string | null | undefined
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
  const end = createEndRelay(control)
  const onMessage = (_: string, data: string) => {
    const message = parseReceiverMessage(data)
    if (message?.type === 'next') deps.playNext()
    else if (message?.type === 'previous') deps.playPrevious()
    else if (message?.type === 'page') deps.turnPage(message.to)
    else end.hear(message?.type)
  }
  session.addMessageListener(CAST_NAMESPACE, onMessage)
  const stopUi = deps.watchUi(() => confirmSent(sendUi(), 'settings'))

  const others = createMediaFeed(send, deps)
  const stopSkip = deps.watchSkip((label) => announce('skip', label, label))

  /** Audio and quality picks that differ from the ones the TV has. */
  const newChoices = (media: ReceiverMedia) => {
    const { chips } = deps.context()
    const basic = basicTvEpisode(media, deps.context())
    const isReload = !!basic && episodeKey(basic) === described
    const added = isReload ? chips.filter((c) => !choices.includes(c)) : []
    choices = chips
    // Another audio brings its own quality: one notice, the one asked for.
    const isAudio = added.some((chip) => chip.startsWith('Audio '))
    return isAudio
      ? added.filter((chip) => !/quality$|^\d+p$/.test(chip))
      : added
  }
  const announceChoice = (chip: string) => {
    if (chip.startsWith('Audio '))
      announce('audio', chip.slice('Audio '.length), chip)
    else if (chip === 'Auto quality') announce('quality', 'auto', chip)
    else if (/^\d+p$/.test(chip)) announce('quality', chip, `Quality ${chip}`)
  }

  const feed = (media: ReceiverMedia) => {
    loads += 1
    end.reset()
    rate = media.playbackRate ?? 1
    language = media.activeTextLanguage ?? null
    void sendUi()
    void sendStyle()
    describe(media)
    others.feed(media)
  }

  return {
    ...control,
    subscribe: end.subscribe,
    attach(media) {
      control.attach?.(media)
      choices = deps.context().chips
      feed(media)
    },
    async load(media) {
      const picked = newChoices(media)
      feed(media)
      await control.load(media)
      picked.forEach(announceChoice)
    },
    hold: (isOn) => void send({ type: 'switching', isOn }),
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
    },
    end() {
      stopUi()
      stopSkip()
      others.stop()
      session.removeMessageListener(CAST_NAMESPACE, onMessage)
      control.end()
    },
  }
}
