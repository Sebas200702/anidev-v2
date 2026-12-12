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
import {
  IconAlertTriangle,
  IconLink,
  IconPlaylistAdd,
} from '@tabler/icons-react'
import type { TrailerLinkFeedback } from '@player/utils/trailer-item'
import { formatClock } from '@player/utils/format-time'
import { useId } from 'react'

/** Props of {@link TrailerLinkPanelView}. */
export interface TrailerLinkPanelViewProps {
  value: string
  feedback: TrailerLinkFeedback
  onChange: (value: string) => void
  onPlayNow: () => void
  onEnqueue: () => void
}

const ACTION =
  'font-label focus-visible:outline-focus inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-editorial border-2 px-4 text-[11px] tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50'

const getBorder = (status: TrailerLinkFeedback['status']) => {
  if (status === 'valid') return 'border-brand-400'
  return status === 'invalid' ? 'border-danger' : 'border-border-strong'
}

/** Link field plus the play and queue actions. */
export function TrailerLinkPanelView(props: TrailerLinkPanelViewProps) {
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
        className={`bg-surface flex h-11 items-center gap-2 rounded-editorial border-2 px-3 ${getBorder(feedback.status)}`}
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
          aria-label="Enlace de YouTube"
          aria-describedby={hintId}
          aria-invalid={feedback.status === 'invalid'}
          placeholder="Pega un enlace de YouTube…"
          onChange={(event) => props.onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm text-neutral-50 outline-none placeholder:text-neutral-400"
        />
      </label>
      <div id={hintId} aria-live="polite" className="text-xs text-neutral-300">
        {feedback.status === 'empty' ? (
          <p>
            Pega un enlace de YouTube; también vale uno de Shorts o con minuto
            de inicio.
          </p>
        ) : null}
        {feedback.status === 'invalid' ? (
          <p className="text-danger flex items-center gap-1.5 text-[13px]">
            <IconAlertTriangle aria-hidden="true" className="size-4" />
            No parece un enlace de YouTube.
          </p>
        ) : null}
        {feedback.status === 'valid' ? (
          <ul className="flex flex-col gap-1">
            <li>
              <span className="font-label tracking-[0.12em] uppercase">
                ID {feedback.ref.id}
              </span>
              {feedback.ref.startSeconds > 0
                ? ` · Empezar en ${formatClock(feedback.ref.startSeconds)}`
                : null}
            </li>
            {feedback.ref.isShort ? (
              <li>Es un vídeo vertical. Se verá con barras a los lados.</li>
            ) : null}
            {feedback.isList ? (
              <li>
                Es un vídeo dentro de una lista. Solo se añade el vídeo
                indicado.
              </li>
            ) : null}
          </ul>
        ) : null}
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!isValid}
          className={`${ACTION} flex-1 border-neutral-50 bg-neutral-50 text-surface`}
        >
          Reproducir ahora
        </button>
        <button
          type="button"
          disabled={!isValid}
          onClick={props.onEnqueue}
          className={`${ACTION} border-neutral-500 text-neutral-50 hover:border-neutral-50`}
        >
          <IconPlaylistAdd aria-hidden="true" className="size-4" />
          Añadir a la cola
        </button>
      </div>
    </form>
  )
}
