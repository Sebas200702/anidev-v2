/**
 * TrailerLinkPanelView — paste any YouTube link to play or queue it.
 *
 * @module domains/player/components/TrailerLinkPanel/TrailerLinkPanelView
 * @remarks
 * Field with inline feedback from `getTrailerLinkFeedback` (shared-patterns
 * 15.6): empty hint, valid (id, start time, Shorts and list notes) and error.
 * No lookup is made for a title or thumbnail, so typing a link never talks to
 * YouTube. Presentational; the connected panel owns the value.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconLink, IconPlaylistAdd } from '@tabler/icons-react'
import type { TrailerLinkFeedback as Feedback } from '@player/utils/trailer-item'
import { useId } from 'react'
import { TrailerLinkFeedback } from './TrailerLinkFeedback'

/** Props of {@link TrailerLinkPanelView}. */
export interface TrailerLinkPanelViewProps {
  value: string
  feedback: Feedback
  onChange: (value: string) => void
  onPlayNow: () => void
  onEnqueue: () => void
}

const ACTION =
  'font-label focus-visible:outline-focus inline-flex cursor-pointer items-center justify-center gap-2 rounded-editorial border-2 px-3 py-1.5 text-11 tracking-[0.18em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none'

const getBorder = (status: Feedback['status']) => {
  if (status === 'valid') return 'border-brand-400'
  return status === 'invalid' ? 'border-danger' : 'border-border-strong'
}

/** Link field plus the play and queue actions. */
export function TrailerLinkPanelView(
  props: Readonly<TrailerLinkPanelViewProps>
) {
  const { feedback } = props
  const hintId = useId()
  const isValid = feedback.status === 'valid'
  return (
    <form
      className="flex max-w-xl flex-col gap-2.5"
      onSubmit={(event) => {
        event.preventDefault()
        if (isValid) props.onPlayNow()
      }}
    >
      <label
        className={`bg-surface flex h-11 items-center gap-2 rounded-editorial border-2 px-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${getBorder(feedback.status)}`}
      >
        <IconLink
          aria-hidden="true"
          className="size-4 shrink-0 text-neutral-400"
        />
        <input
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          value={props.value}
          aria-label={clientText('YouTube link')}
          aria-describedby={hintId}
          aria-invalid={feedback.status === 'invalid'}
          placeholder={clientText('Paste a YouTube link…')}
          onChange={(event) => props.onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm text-neutral-50 focus-visible:outline-none placeholder:text-neutral-400"
        />
      </label>
      <TrailerLinkFeedback id={hintId} feedback={feedback} />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!isValid}
          className={`${ACTION} flex-1 border-border-strong bg-neutral-50 text-surface shadow-hard-sm`}
        >
          {clientText('Play now')}
        </button>
        <button
          type="button"
          disabled={!isValid}
          onClick={props.onEnqueue}
          className={`${ACTION} border-neutral-300 text-neutral-50 hover:border-neutral-50`}
        >
          <IconPlaylistAdd aria-hidden="true" className="size-4" />
          {clientText('Add to queue')}
        </button>
      </div>
    </form>
  )
}
