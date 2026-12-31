/**
 * TrailerStageView — the poster facade over the hidden YouTube frame.
 *
 * @module domains/player/components/TrailerStage/TrailerStageView
 * @remarks
 * Layer 2 of the trailer anatomy (architecture §3.3): our own poster covers
 * the iframe before the first play, while paused, loading and at the end, so
 * YouTube's title, logo and "more videos" never show. The error state keeps
 * the poster behind a dark scrim and offers the way out. Presentational; in
 * the mini-player the text collapses and only the play button remains.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import { IconPlayerPlayFilled } from '@tabler/icons-react'
import { CENTER_BUTTON_CLASS } from '@player/components/EpisodeOverlay/CenterPlay'
import { LoadingSpinner } from '@player/components/MediaShell/LoadingSpinner'
import { TrailerStageActions } from './TrailerStageActions'

/** What the stage shows. */
export type TrailerStageState = 'play' | 'loading' | 'ended' | 'error'

/** Props of {@link TrailerStageView}. */
export interface TrailerStageViewProps {
  state: TrailerStageState
  /** Own poster; `undefined` shows the flat surface colour. */
  posterUrl?: string
  /** Used once if `posterUrl` fails to load. */
  fallbackPosterUrl?: string
  /** Privacy caption pinned to the bottom of the frame (docked only). */
  hint?: string
  youtubeUrl: string
  hasNext: boolean
  onPlay: () => void
  onRestart: () => void
  onNext: () => void
}

const swapPoster =
  (fallback?: string) => (event: { currentTarget: HTMLImageElement }) => {
    const image = event.currentTarget
    if (fallback && image.src !== fallback) image.src = fallback
  }

/** Poster, scrim and the state's content. */
export function TrailerStageView(props: Readonly<TrailerStageViewProps>) {
  const { state } = props
  const isLoading = state === 'loading'
  const scrimClass = {
    play: 'bg-surface/35',
    loading: 'bg-surface/70 backdrop-blur-sm',
    ended: 'bg-surface/70 backdrop-blur-sm',
    error: 'bg-surface/70',
  }[state]
  return (
    <div
      data-trailer-stage
      data-state={state}
      className={`absolute inset-0 grid place-items-center ${isLoading ? '' : 'pointer-events-auto'}`}
    >
      {props.posterUrl ? (
        <Picture
          imageUrl={props.posterUrl}
          alt=""
          loading="eager"
          fetchPriority="auto"
          imageStyles="absolute inset-0 size-full"
          onError={swapPoster(props.fallbackPosterUrl)}
        />
      ) : (
        <div className="bg-surface-raised absolute inset-0" />
      )}
      <div className={`absolute inset-0 ${scrimClass}`} />
      <div className="relative flex flex-col items-center gap-3.5 px-4 text-center">
        {state === 'play' ? (
          <button
            type="button"
            aria-label={clientText('Play trailer')}
            onClick={props.onPlay}
            className={`${CENTER_BUTTON_CLASS} group-data-[mode=mini]/layer:size-10!`}
          >
            <IconPlayerPlayFilled
              aria-hidden="true"
              className="size-7 group-data-[mode=mini]/layer:size-5"
            />
          </button>
        ) : null}
        {isLoading ? (
          <output className="flex flex-col items-center gap-3">
            <LoadingSpinner />
            <span className="font-label text-xs tracking-[0.16em] text-neutral-50 uppercase group-data-[mode=mini]/layer:hidden">
              {clientText('Loading…')}
            </span>
          </output>
        ) : null}
        {state === 'ended' || state === 'error' ? (
          <TrailerStageActions
            state={state}
            youtubeUrl={props.youtubeUrl}
            hasNext={props.hasNext}
            onRestart={props.onRestart}
            onNext={props.onNext}
          />
        ) : null}
      </div>
      {props.hint ? (
        <p
          data-trailer-hint
          className="font-label from-surface/90 absolute inset-x-0 bottom-0 bg-linear-to-t to-transparent px-4 pt-8 pb-3 text-11 tracking-[0.2em] text-neutral-300 uppercase group-data-[mode=mini]/layer:hidden"
        >
          {props.hint}
        </p>
      ) : null}
    </div>
  )
}
