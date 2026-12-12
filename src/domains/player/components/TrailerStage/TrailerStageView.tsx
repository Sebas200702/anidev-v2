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
import {
  IconExternalLink,
  IconPlayerPlayFilled,
  IconRepeat,
} from '@tabler/icons-react'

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

const BUTTON =
  'font-label focus-visible:outline-focus inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 border-neutral-500 bg-surface/80 px-3 text-[11px] tracking-[0.16em] text-neutral-50 uppercase hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2'
const TEXT = 'group-data-[mode=mini]/layer:hidden'

const swapPoster = (fallback?: string) => (event: { currentTarget: HTMLImageElement }) => {
  const image = event.currentTarget
  if (fallback && image.src !== fallback) image.src = fallback
}

/** Poster, scrim and the state's content. */
export function TrailerStageView(props: TrailerStageViewProps) {
  const { state } = props
  const isError = state === 'error'
  return (
    <div
      data-trailer-stage
      data-state={state}
      className={`absolute inset-0 grid place-items-center ${state === 'loading' ? '' : 'pointer-events-auto'}`}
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
      <div
        className={`absolute inset-0 ${isError || state === 'loading' ? 'bg-surface/70 backdrop-blur-sm' : 'bg-surface/35'}`}
      />
      <div className="relative flex flex-col items-center gap-3.5 px-4 text-center">
        {state === 'play' ? (
          <button
            type="button"
            aria-label="Reproducir tráiler"
            onClick={props.onPlay}
            className="focus-visible:outline-focus grid size-16 cursor-pointer place-items-center rounded-full border-2 border-neutral-700 bg-surface-raised/80 text-neutral-50 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 group-data-[mode=mini]/layer:size-10"
          >
            <IconPlayerPlayFilled aria-hidden="true" className="size-7 group-data-[mode=mini]/layer:size-5" />
          </button>
        ) : null}
        {state === 'loading' ? (
          <p className="font-label text-xs tracking-[0.16em] text-neutral-50 uppercase" role="status">
            Cargando…
          </p>
        ) : null}
        {state === 'ended' ? (
          <>
            <p className={`font-label text-brand-300 text-xs tracking-[0.16em] uppercase ${TEXT}`}>
              Fin del tráiler
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className={BUTTON} onClick={props.onRestart}>
                <IconRepeat aria-hidden="true" className="size-4" />
                <span className={TEXT}>Ver otra vez</span>
              </button>
              {props.hasNext ? (
                <button type="button" className={`${BUTTON} ${TEXT}`} onClick={props.onNext}>
                  Siguiente en la cola
                </button>
              ) : null}
            </div>
          </>
        ) : null}
        {isError ? (
          <div role="alert" className={`flex flex-col items-center gap-1 ${TEXT}`}>
            <p className="font-heading text-sm font-bold text-neutral-50">
              Este vídeo no se puede reproducir aquí
            </p>
            <p className="text-xs text-neutral-300">
              El propietario no permite verlo fuera de YouTube.
            </p>
          </div>
        ) : null}
        {state === 'ended' || isError ? (
          <div className="flex flex-wrap justify-center gap-2">
            <a href={props.youtubeUrl} target="_blank" rel="noopener noreferrer" className={BUTTON}>
              <IconExternalLink aria-hidden="true" className="size-4" />
              <span className={TEXT}>Abrir en YouTube</span>
            </a>
            {isError && props.hasNext ? (
              <button type="button" className={`${BUTTON} ${TEXT}`} onClick={props.onNext}>
                Saltar al siguiente
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
