/**
 * Joins the Cast receiver SDK to the TV screen logic: the SDK keeps playing
 * the video, this draws over it.
 *
 * @module domains/player/components/cast-tv/runtime
 */
import { CAST_NAMESPACE, type TvState } from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import {
  createTvModel,
  holdsBack,
  episodeKey,
  reduceTv,
  tvView,
  type TvEvent,
  type TvModel,
} from '@player/cast/tv-screen'
import { createRun, createSend, reportEnd, STATES } from './commands'
import { createHold } from './hold'
import { bindTvKeys } from './keys'
import { createLyrics } from './lyrics'
import { pageReporter } from './report'
import { bindRetry } from './retry'
import { renderClock, renderTv } from './render'
import { createStoryboard } from './storyboard'
import type { CastReceiver, LoadRequest } from './sdk-types'
import { bindSession } from './session'
import { statusTextOf } from './status'
import { createTvSubtitles } from './subtitles'
import { createTakeText } from './take-text'

export function startCastTv({ framework }: CastReceiver) {
  const context = framework.CastReceiverContext.getInstance()
  const player = context.getPlayerManager()
  const { EventType } = framework.events
  const { MessageType } = framework.messages
  const video = document.querySelector('video') as HTMLVideoElement
  const host = document.querySelector('[data-tv-subtitles]') as HTMLElement
  const subtitles = createTvSubtitles(video, host)
  const storyboard = createStoryboard()
  const lyrics = createLyrics()
  let model: TvModel = createTvModel()
  let phase: 'loading' | 'buffering' | 'error' | undefined
  let reported = ''
  /** Episode of the last load: loading it again is not a new episode. */
  let loaded: string | undefined

  const send = createSend(context)
  const reporter = pageReporter()
  const stop = bindSession(framework, reporter, () => model.state)
  const run = createRun(player, send, () => stop('viewer'))
  const hold = createHold(player)
  const dispatch = (event: TvEvent) => {
    const step = reduceTv(model, event)
    model = step.model
    run(step.command)
    const view = tvView(model, Date.now())
    const position = Math.max(model.style.position, view.subtitleFloor)
    subtitles.restyle({ ...model.style, position })
    storyboard.load(model.episode?.storyboardUrl)
    const sung = model.ui.lyrics ? model.track : undefined
    lyrics.load(sung?.musicId, sung?.versionId)
    renderTv(model, view, storyboard.cues(), lyrics.lines())
  }

  const sync = () => {
    const state = hold.isHeld
      ? 'loading'
      : (phase ?? STATES[player.getPlayerState()] ?? 'idle')
    const position = player.getCurrentTimeSec() || 0
    if (state === 'playing') retry.at(position)
    const duration = player.getDurationSec() || 0
    dispatch({ type: 'player', state, position, duration, now: Date.now() })
    reporter.alive({ state, position })
    const key = `${state} ${Math.floor(position / 5)}`
    if (key === reported) return
    reported = key
    send({ type: 'state', state, position, duration: Math.max(duration, 0) })
  }

  const takeSubtitles = createTakeText(player, subtitles, dispatch)
  player.setMessageInterceptor(MessageType.LOAD, (request) => {
    if (retry.isRetry(request)) return request
    const key = episodeKey(model.episode)
    const isReload = key && key === loaded && phase !== 'error'
    phase = isReload && !hold.isHeld ? 'buffering' : 'loading'
    hold.loaded()
    loaded = key
    const isPage = !!request.media?.contentType?.startsWith('image/')
    dispatch({ type: 'load', isPage })
    const status = statusTextOf(request.media?.metadata)
    if (status) context.setApplicationState(status)
    sync()
    const taken = takeSubtitles(request)
    retry.keep(taken)
    return taken
  })
  /** A style edit must keep the subtitles, whatever track ids it repeats. */
  player.setMessageInterceptor(MessageType.EDIT_TRACKS_INFO, (request) =>
    request.activeTrackIds && !request.textTrackStyle
      ? takeSubtitles(request, true)
      : request
  )

  const retry = bindRetry(framework, player, (isRetrying) => {
    // Loading while it is asked for again; playing clears the phase.
    if (isRetrying === undefined) {
      phase = undefined
      // What plays is not held: the order to wait came late.
      hold.loaded()
    } else {
      phase = isRetrying ? 'loading' : 'error'
      sync()
    }
  })

  reportEnd(player, EventType.MEDIA_FINISHED, (message) => {
    send(message)
    dispatch({ type: 'ended', now: Date.now() })
  })
  // A stream changed while paused loads without playing.
  player.addEventListener(EventType.PLAYER_LOAD_COMPLETE, () => {
    if (player.getPlayerState() === 'PAUSED') phase = undefined
  })
  context.addCustomMessageListener(CAST_NAMESPACE, ({ data }) => {
    const message = parseSenderMessage(data)
    if (!message) return
    if (message.type === 'switching') hold.set(message.isOn)
    dispatch({ type: 'message', message, now: Date.now() })
    if (message.type === 'switching') sync()
  })
  setInterval(() => {
    sync()
    dispatch({ type: 'tick', now: Date.now() })
    renderClock(new Date(), model.ui)
  }, 500)

  bindTvKeys(
    window,
    (key, repeat) => dispatch({ type: 'key', key, repeat, now: Date.now() }),
    () => holdsBack(model, Date.now())
  )

  context.start({
    customNamespaces: {
      [CAST_NAMESPACE]: framework.system.MessageType.JSON,
    },
  })
}
