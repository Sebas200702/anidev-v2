/**
 * TrailerStageActions — the ended and error content of the trailer stage.
 *
 * @module domains/player/components/TrailerStage/TrailerStageActions
 * @remarks
 * Presentational. Over media every action is a ticket (shared-patterns 15.6
 * and 4): light for the primary one, dashed for the rest. The error state
 * mirrors the exhausted stage (title, body, two buttons). In the mini-player
 * (`group/layer` with `data-mode=mini`) the texts collapse and only the icon
 * buttons remain.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconExternalLink, IconRepeat } from '@tabler/icons-react'

/** Props of {@link TrailerStageActions}. */
export interface TrailerStageActionsProps {
  state: 'ended' | 'error'
  youtubeUrl: string
  hasNext: boolean
  onRestart: () => void
  onNext: () => void
}

const TICKET =
  'font-label focus-visible:outline-focus inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 px-3.5 text-xs tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2'
const LIGHT = `${TICKET} border-neutral-50 bg-neutral-50 text-surface shadow-hard-sm`
const DASHED = `${TICKET} border-dashed border-neutral-50 bg-surface/60 text-neutral-50`
const GHOST = `${TICKET} border-dashed border-neutral-300 bg-surface/60 text-neutral-50`
const BUTTON =
  'font-label focus-visible:outline-focus inline-flex h-[38px] cursor-pointer items-center rounded-editorial border-2 px-3.5 text-xs tracking-[0.14em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2'
const PRIMARY = `${BUTTON} border-brand-700 text-neutral-50`
const SECONDARY = `${BUTTON} border-neutral-700 text-neutral-300`
const TEXT = 'group-data-[mode=mini]/layer:hidden'

/** Message plus the way out of an ended or failed trailer. */
export function TrailerStageActions(props: Readonly<TrailerStageActionsProps>) {
  const { youtubeUrl, hasNext, onNext } = props
  if (props.state === 'error') {
    return (
      <>
        <div role="alert" className={`flex flex-col items-center ${TEXT}`}>
          <p className="font-label mb-2 text-base text-neutral-50">
            {clientText("This video can't be played here")}
          </p>
          <p className="mb-3 text-13 text-neutral-400">
            {clientText("The owner doesn't allow viewing it outside YouTube.")}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={PRIMARY}
          >
            <IconExternalLink
              aria-hidden="true"
              className="hidden size-4 group-data-[mode=mini]/layer:block"
            />
            <span className={TEXT}>{clientText('Open on YouTube')}</span>
          </a>
          {hasNext ? (
            <button
              type="button"
              className={`${SECONDARY} ${TEXT}`}
              onClick={onNext}
            >
              {clientText('Skip to next')}
            </button>
          ) : null}
        </div>
      </>
    )
  }
  return (
    <>
      <p
        className={`font-label text-editorial-ink text-10 tracking-[0.2em] uppercase ${TEXT}`}
      >
        {clientText('End of trailer')}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={LIGHT} onClick={props.onRestart}>
          <IconRepeat aria-hidden="true" className="size-4" />
          <span className={TEXT}>{clientText('Watch again')}</span>
        </button>
        {hasNext ? (
          <button
            type="button"
            className={`${DASHED} ${TEXT}`}
            onClick={onNext}
          >
            {clientText('Next in queue')}
          </button>
        ) : null}
      </div>
      <a
        href={youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={GHOST}
      >
        <IconExternalLink aria-hidden="true" className="size-4" />
        <span className={TEXT}>{clientText('Open on YouTube')}</span>
      </a>
    </>
  )
}
