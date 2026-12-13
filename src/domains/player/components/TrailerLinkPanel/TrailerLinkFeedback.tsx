/**
 * TrailerLinkFeedback — the hint, error and notes under the link field.
 *
 * @module domains/player/components/TrailerLinkPanel/TrailerLinkFeedback
 * @remarks
 * Presentational. Empty hint, valid summary (id, start time) with toast-style
 * notes for vertical videos and list links, and the invalid-link error.
 */
import { IconAlertTriangle, IconInfoCircle } from '@tabler/icons-react'
import type { TrailerLinkFeedback as Feedback } from '@player/utils/trailer-item'
import { formatClock } from '@player/utils/format-time'

interface NoteProps {
  title: string
  body: string
  isWarning?: boolean
}

/** Toast-style note under the field (vertical video, list link). */
function Note({ title, body, isWarning }: Readonly<NoteProps>) {
  const Icon = isWarning ? IconAlertTriangle : IconInfoCircle
  return (
    <li className="bg-surface/90 flex items-center gap-3 rounded-editorial border border-neutral-700 px-3.5 py-2.5 text-[13px] text-neutral-50">
      <Icon
        aria-hidden="true"
        className={`size-4 shrink-0 ${isWarning ? 'text-warning' : 'text-editorial-ink'}`}
      />
      <span>
        {title}
        <small className="block text-xs text-neutral-400">{body}</small>
      </span>
    </li>
  )
}

/** Props of {@link TrailerLinkFeedback}. */
export interface TrailerLinkFeedbackProps {
  id: string
  feedback: Feedback
}

/** Live region with the feedback of the pasted link. */
export function TrailerLinkFeedback({
  id,
  feedback,
}: Readonly<TrailerLinkFeedbackProps>) {
  return (
    <div id={id} aria-live="polite" className="text-xs text-neutral-400">
      {feedback.status === 'empty' ? (
        <p>
          Paste a YouTube link. Shorts links and links with a start time work
          too.
        </p>
      ) : null}
      {feedback.status === 'invalid' ? (
        <>
          <p className="text-danger flex items-center gap-1.5 text-[13px]">
            <IconAlertTriangle aria-hidden="true" className="size-4" />
            That doesn't look like a YouTube link.
          </p>
          <p className="mt-1.5">
            Try the link shown when you share the video on YouTube.
          </p>
        </>
      ) : null}
      {feedback.status === 'valid' ? (
        <>
          <p>
            <span className="font-label tracking-[0.12em] uppercase">
              ID {feedback.ref.id}
            </span>
            {feedback.ref.startSeconds > 0
              ? ` · Starts at ${formatClock(feedback.ref.startSeconds)}`
              : null}
          </p>
          {feedback.ref.isShort || feedback.isList ? (
            <ul className="mt-2.5 flex flex-col gap-2">
              {feedback.ref.isShort ? (
                <Note
                  title="This is a vertical video"
                  body="It will show with bars on the sides."
                />
              ) : null}
              {feedback.isList ? (
                <Note
                  isWarning
                  title="This video is part of a playlist"
                  body="Only the linked video is added."
                />
              ) : null}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
