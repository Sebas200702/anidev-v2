/**
 * Joins the Cast receiver SDK to the TV screen logic: the SDK keeps playing
 * the video, this draws over it.
 *
 * @module domains/player/components/cast-tv/runtime
 */
import {
  CAST_NAMESPACE,
  parseSenderMessage,
  PROTOCOL_VERSION,
  type TvState,
} from '@player/cast/protocol'
import {
  createTvModel,
  reduceTv,
  tvView,
  type TvCommand,
  type TvEvent,
  type TvModel,
} from '@player/cast/tv-screen'
import { takeTextTrack } from '@player/cast/tv-tracks'
import { renderClock, renderTv } from './render'
import { createStoryboard } from './storyboard'
import type { CastReceiver, LoadRequest } from './sdk-types'
import { createTvSubtitles } from './subtitles'

const STATES: Record<string, TvState> = {
  IDLE: 'idle',
  PLAYING: 'playing',
  PAUSED: 'paused',
  BUFFERING: 'buffering',
}

export function startCastTv({ framework }: CastReceiver) {
  const context = framework.CastReceiverContext.getInstance()
  const player = context.getPlayerManager()
  const { EventType } = framework.events
  const { MessageType } = framework.messages
  const video = document.querySelector('video') as HTMLVideoElement
  const host = document.querySelector('[data-tv-subtitles]') as HTMLElement
  const subtitles = createTvSubtitles(video, host)
  const storyboard = createStoryboard()
  let model: TvModel = createTvModel()
  let phase: 'loading' | 'error' | undefined
  let reported = ''

  const send = (message: object) =>
    context.sendCustomMessage(CAST_NAMESPACE, undefined, {
      v: PROTOCOL_VERSION,
      ...message,
    })
  const run = (command: TvCommand | undefined) => {
    if (command?.type === 'seek') player.seek(command.to)
    else if (command?.type === 'next') send({ type: 'next' })
    else if (command?.type === 'toggle')
      player.getPlayerState() === 'PAUSED' ? player.play() : player.pause()
  }
  const dispatch = (event: TvEvent) => {
    const step = reduceTv(model, event)
    model = step.model
    run(step.command)
    subtitles.restyle(model.style)
    storyboard.load(model.episode?.storyboardUrl)
    renderTv(model, tvView(model, Date.now()), storyboard.cues())
  }

  const sync = () => {
    const state = phase ?? STATES[player.getPlayerState()] ?? 'idle'
    const position = player.getCurrentTimeSec() || 0
    const duration = player.getDurationSec() || 0
    dispatch({ type: 'player', state, position, duration, now: Date.now() })
    const key = `${state} ${Math.floor(position / 5)}`
    if (key === reported) return
    reported = key
    send({ type: 'state', state, position, duration: Math.max(duration, 0) })
  }

  const takeSubtitles = (request: LoadRequest) => {
    const { activeTrackIds, url } = takeTextTrack(
      request.activeTrackIds,
      request.media?.tracks ?? player.getMediaInformation()?.tracks
    )
    request.activeTrackIds = activeTrackIds
    subtitles.load(url)
    return request
  }
  player.setMessageInterceptor(MessageType.LOAD, (request) => {
    phase = 'loading'
    sync()
    return takeSubtitles(request)
  })
  /** A style-only edit carries no track ids and must keep the subtitles. */
  player.setMessageInterceptor(MessageType.EDIT_TRACKS_INFO, (request) =>
    request.activeTrackIds ? takeSubtitles(request) : request
  )

  player.addEventListener(EventType.PLAYING, () => {
    phase = undefined
  })
  player.addEventListener(EventType.ERROR, () => {
    phase = 'error'
    sync()
  })
  context.addCustomMessageListener(CAST_NAMESPACE, ({ data }) => {
    const message = parseSenderMessage(data)
    if (message) dispatch({ type: 'message', message, now: Date.now() })
  })
  addEventListener('keydown', ({ key }) =>
    dispatch({ type: 'key', key, now: Date.now() })
  )
  setInterval(() => {
    sync()
    dispatch({ type: 'tick', now: Date.now() })
    renderClock(new Date(), model.ui.device)
  }, 500)

  context.start({
    customNamespaces: {
      [CAST_NAMESPACE]: framework.system.MessageType.JSON,
    },
  })
}
