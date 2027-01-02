/**
 * Joins the Cast receiver SDK to the TV screen logic: the SDK keeps playing
 * the video, this draws over it.
 *
 * @module domains/player/components/cast-tv/runtime
 */
import {
  CAST_NAMESPACE,
  PROTOCOL_VERSION,
  type TvState,
} from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import {
  createTvModel,
  episodeKey,
  reduceTv,
  tvView,
  type TvEvent,
  type TvModel,
} from '@player/cast/tv-screen'
import { takeTextTrack } from '@player/cast/tv-tracks'
import { createRun, reportEnd, STATES } from './commands'
import { createHold } from './hold'
import { bindTvKeys } from './keys'
import { createLyrics } from './lyrics'
import { renderClock, renderTv } from './render'
import { createStoryboard } from './storyboard'
import type { CastReceiver, LoadRequest } from './sdk-types'
import { statusTextOf } from './status'
import { createTvSubtitles } from './subtitles'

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

  const send = (message: object) =>
    context.sendCustomMessage(CAST_NAMESPACE, undefined, {
      v: PROTOCOL_VERSION,
      ...message,
    })
  const run = createRun(player, send, () => context.stop())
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
    const duration = player.getDurationSec() || 0
    dispatch({ type: 'player', state, position, duration, now: Date.now() })
    const key = `${state} ${Math.floor(position / 5)}`
    if (key === reported) return
    reported = key
    send({ type: 'state', state, position, duration: Math.max(duration, 0) })
  }

  let subtitleUrl: string | undefined
  const takeSubtitles = (request: LoadRequest, isEdit = false) => {
    const { activeTrackIds, url, label } = takeTextTrack(
      request.activeTrackIds,
      request.media?.tracks ?? player.getMediaInformation()?.tracks
    )
    request.activeTrackIds = activeTrackIds
    subtitles.load(url)
    if (isEdit && url !== subtitleUrl)
      dispatch({ type: 'subtitles', label, now: Date.now() })
    subtitleUrl = url
    return request
  }
  player.setMessageInterceptor(MessageType.LOAD, (request) => {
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
    return takeSubtitles(request)
  })
  /** A style edit must keep the subtitles, whatever track ids it repeats. */
  player.setMessageInterceptor(MessageType.EDIT_TRACKS_INFO, (request) =>
    request.activeTrackIds && !request.textTrackStyle
      ? takeSubtitles(request, true)
      : request
  )

  reportEnd(player, EventType.MEDIA_FINISHED, send)
  player.addEventListener(EventType.PLAYING, () => {
    phase = undefined
  })
  // A stream changed while paused loads without playing.
  player.addEventListener(EventType.PLAYER_LOAD_COMPLETE, () => {
    if (player.getPlayerState() === 'PAUSED') phase = undefined
  })
  player.addEventListener(EventType.ERROR, () => {
    phase = 'error'
    sync()
  })
  context.addCustomMessageListener(CAST_NAMESPACE, ({ data }) => {
    const message = parseSenderMessage(data)
    if (!message) return
    if (message.type !== 'switching')
      return dispatch({ type: 'message', message, now: Date.now() })
    hold.set(message.isOn)
    sync()
  })
  setInterval(() => {
    sync()
    dispatch({ type: 'tick', now: Date.now() })
    renderClock(new Date(), model.ui)
  }, 500)

  bindTvKeys(window, (key, repeat) =>
    dispatch({ type: 'key', key, repeat, now: Date.now() })
  )

  context.start({
    customNamespaces: {
      [CAST_NAMESPACE]: framework.system.MessageType.JSON,
    },
  })
}
