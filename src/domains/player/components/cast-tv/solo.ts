/**
 * Joins the queue the TV follows by itself to the SDK and to the screen.
 *
 * @module domains/player/components/cast-tv/solo
 */
import {
  senderMessage,
  type SenderDraft,
  type TvQueueItem,
} from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import { basicTvEpisode, loadTvEpisode } from '@player/cast/tv-facts'
import type { TvEvent, TvModel } from '@player/cast/tv-screen'
import { createSolo, openTvItem } from '@player/cast/tv-solo'
import type { ReceiverMedia } from '@player/cast/types'
import type { CastReceiver, LoadRequest } from './sdk-types'
import { soloRequest } from './solo-request'
import { soloTrack } from './solo-track'

interface Screen {
  model(): TvModel
  send(message: object): void
}

export const bindSolo = (
  { CastReceiverContext, events, system }: CastReceiver['framework'],
  { model, send }: Screen,
  dispatch: (event: TvEvent) => void
) => {
  const context = CastReceiverContext.getInstance()
  const player = context.getPlayerManager()
  /** What the TV opened last, until its facts are complete. */
  let described: ReceiverMedia | undefined
  let chips: string[] = []

  const show = (draft: SenderDraft) => {
    const message = parseSenderMessage(senderMessage(draft))
    if (message) dispatch({ type: 'message', message, now: Date.now() })
  }
  const say = (title: string, origin: string) =>
    dispatch({ type: 'say', title, origin, now: Date.now() })
  const sender = () => (model().ui.sender === 'computer' ? 'computer' : 'phone')
  const stopWaiting = () => show({ type: 'switching', isOn: false })

  const describe = async (media: ReceiverMedia) => {
    const facts = await loadTvEpisode(media, { chips, next: solo.next() })
    if (facts && described === media)
      show({ type: 'episode', episode: { ...facts, next: solo.next() } })
  }
  const play = (media: ReceiverMedia, item: TvQueueItem) => {
    described = media
    const next = solo.next()
    const episode = basicTvEpisode(media, { chips, next })
    if (episode) show({ type: 'episode', episode })
    const isVideo = media.contentType.startsWith('video/')
    const track = soloTrack(item, isVideo, next)
    if (track) show({ type: 'track', track })
    void player.load(soloRequest(media, player.getPlaybackRate?.()))
    void describe(media)
  }

  const solo = createSolo({
    isAlone: () => context.getSenders().length === 0,
    open: (item, queue, signal) => {
      chips = queue.chips
      return openTvItem(item, queue, { origin: location.origin, signal })
    },
    play,
    position: () => model().position,
    onStuck() {
      stopWaiting()
      say('Could not open what comes next', `Cast again from your ${sender()}`)
    },
    onUnable() {
      stopWaiting()
      say(
        `Your ${sender()} is not connected`,
        'Cast again from it to turn the pages'
      )
    },
    tellMoved: (uid) => send({ type: 'moved', uid }),
  })

  /** The card of what follows says what this TV can open. */
  const refreshNext = () => {
    const { episode, track } = model()
    const next = solo.next()
    if (episode) show({ type: 'episode', episode: { ...episode, next } })
    if (track) show({ type: 'track', track: { ...track, next } })
  }

  const { SENDER_CONNECTED, SENDER_DISCONNECTED } = system.EventType
  context.addEventListener(SENDER_CONNECTED, () => solo.joined())
  context.addEventListener(SENDER_DISCONNECTED, () => {
    if (context.getSenders().length > 0) return
    const { state, isOver, chapter } = model()
    if (state !== 'idle' || isOver) {
      const goesOn = solo.next() ? 'Your queue keeps playing' : 'Still playing'
      say(
        `Your ${sender()} disconnected`,
        chapter ? 'Cast again from it to turn the pages' : goesOn
      )
      refreshNext()
    }
    solo.left()
  })
  // Skips are found by the length of the source, known once it is loaded.
  player.addEventListener(events.EventType.PLAYER_LOAD_COMPLETE, () => {
    const durationSeconds = player.getDurationSec()
    if (!described?.tv || described.tv.durationSeconds || !durationSeconds)
      return
    described = { ...described, tv: { ...described.tv, durationSeconds } }
    void describe(described)
  })

  return {
    ...solo,
    /** A load reached the player, from here or from a sender. */
    loading({ customData }: LoadRequest) {
      if (customData?.isSolo) return
      described = undefined
      solo.taken()
    },
    /** Between two items, or about to open one: not the time to close. */
    isGoingOn: () =>
      solo.isBusy() || (!!model().isOver && solo.next() !== undefined),
  }
}
