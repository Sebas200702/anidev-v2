/**
 * EmptyChapter — quiet message for a chapter with nothing to read yet.
 *
 * @module domains/player/components/MangaReader/EmptyChapter
 * @remarks
 * Mockup FIG. 24: one sentence over the dark scrim (the cover stays behind)
 * plus previous and next chapter tickets. Never an error, never a retry, and
 * it never names a source.
 */
import { clientText } from '@shared/i18n/translate/client'
import { TICKET_CLASS } from '@player/components/TicketMenu'
import { playbackControls } from '@player/services/coordinator'

/** Props of {@link EmptyChapter}. */
export interface EmptyChapterProps {
  hasPrevious: boolean
  hasNext: boolean
  onPrevious: () => void
  onNext: () => void
}

const DISABLED = 'disabled:cursor-not-allowed disabled:opacity-40'

/** Empty chapter state. */
export function EmptyChapter(props: Readonly<EmptyChapterProps>) {
  return (
    <div
      data-manga-empty
      className="bg-surface/80 absolute inset-0 grid place-items-center p-6"
    >
      <div className="flex w-[min(480px,100%)] flex-col items-center gap-3.5 text-center">
        <p className="text-15 text-neutral-300">
          {clientText(
            'No sources found for this chapter. Try again in a moment.'
          )}
        </p>
        <button
          type="button"
          onClick={playbackControls.retry}
          className={TICKET_CLASS}
        >
          {clientText('Try again')}
        </button>
        <div className="flex gap-2.5">
          <button
            type="button"
            disabled={!props.hasPrevious}
            onClick={props.onPrevious}
            className={`${TICKET_CLASS} ${DISABLED}`}
          >
            {clientText('← Prev. ch.')}
          </button>
          <button
            type="button"
            disabled={!props.hasNext}
            onClick={props.onNext}
            className={`${TICKET_CLASS} ${DISABLED} border-dashed border-neutral-300`}
          >
            {clientText('Next ch. →')}
          </button>
        </div>
      </div>
    </div>
  )
}
