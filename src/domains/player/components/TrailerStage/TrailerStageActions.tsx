/**
 * TrailerStageActions — the ended and error content of the trailer stage.
 *
 * @module domains/player/components/TrailerStage/TrailerStageActions
 * @remarks
 * Presentational. In the mini-player (`group/layer` with `data-mode=mini`)
 * the texts collapse and only the icon buttons remain.
 */
import { IconExternalLink, IconRepeat } from '@tabler/icons-react'

/** Props of {@link TrailerStageActions}. */
export interface TrailerStageActionsProps {
  state: 'ended' | 'error'
  youtubeUrl: string
  hasNext: boolean
  onRestart: () => void
  onNext: () => void
}

const BUTTON =
  'font-label focus-visible:outline-focus inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 border-neutral-500 bg-surface/80 px-3 text-[11px] tracking-[0.16em] text-neutral-50 uppercase hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2'
const TEXT = 'group-data-[mode=mini]/layer:hidden'

/** Message plus the way out of an ended or failed trailer. */
export function TrailerStageActions(props: TrailerStageActionsProps) {
  const isError = props.state === 'error'
  return (
    <>
      {isError ? (
        <div
          role="alert"
          className={`flex flex-col items-center gap-1 ${TEXT}`}
        >
          <p className="font-heading text-sm font-bold text-neutral-50">
            Este vídeo no se puede reproducir aquí
          </p>
          <p className="text-xs text-neutral-300">
            El propietario no permite verlo fuera de YouTube.
          </p>
        </div>
      ) : (
        <>
          <p
            className={`font-label text-brand-300 text-xs tracking-[0.16em] uppercase ${TEXT}`}
          >
            Fin del tráiler
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={BUTTON} onClick={props.onRestart}>
              <IconRepeat aria-hidden="true" className="size-4" />
              <span className={TEXT}>Ver otra vez</span>
            </button>
            {props.hasNext ? (
              <button
                type="button"
                className={`${BUTTON} ${TEXT}`}
                onClick={props.onNext}
              >
                Siguiente en la cola
              </button>
            ) : null}
          </div>
        </>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <a
          href={props.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={BUTTON}
        >
          <IconExternalLink aria-hidden="true" className="size-4" />
          <span className={TEXT}>Abrir en YouTube</span>
        </a>
        {isError && props.hasNext ? (
          <button
            type="button"
            className={`${BUTTON} ${TEXT}`}
            onClick={props.onNext}
          >
            Saltar al siguiente
          </button>
        ) : null}
      </div>
    </>
  )
}
