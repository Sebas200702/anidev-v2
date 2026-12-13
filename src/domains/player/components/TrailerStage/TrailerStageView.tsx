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
import { IconPlayerPlayFilled } from '@tabler/icons-react'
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
export function TrailerStageView(props: TrailerStageViewProps) {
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
        <img
          src={props.posterUrl}
          alt=""
          onError={swapPoster(props.fallbackPosterUrl)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="bg-surface-raised absolute inset-0" />
      )}
      <div className={`absolute inset-0 ${scrimClass}`} />
      <div className="relative flex flex-col items-center gap-3.5 px-4 text-center">
        {state === 'play' ? (
          <button
            type="button"
            aria-label="Play trailer"
            onClick={props.onPlay}
            className="focus-visible:outline-focus bg-surface-raised/80 grid size-16 cursor-pointer place-items-center rounded-full border-2 border-neutral-700 text-neutral-50 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 group-data-[mode=mini]/layer:size-10"
          >
            <IconPlayerPlayFilled
              aria-hidden="true"
              className="size-8 group-data-[mode=mini]/layer:size-5"
            />
          </button>
        ) : null}
        {isLoading ? (
          <p
            role="status"
            className="font-label text-xs tracking-[0.16em] text-neutral-50 uppercase"
          >
            Loading…
          </p>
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
    </div>
  )
}
