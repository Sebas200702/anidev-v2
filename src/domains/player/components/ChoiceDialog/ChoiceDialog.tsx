/**
 * ChoiceDialog — the in-app question that replaces `window.confirm`.
 *
 * @module domains/player/components/ChoiceDialog/ChoiceDialog
 * @remarks
 * A native `<dialog>` opened with `showModal()`: focus stays inside the
 * dialog (the page behind is inert) and Escape dismisses it. The main choice
 * takes the focus first. Mounted once in the shell; `askChoice` opens it.
 */
import {
  answerChoice,
  getPendingChoice,
  subscribeChoice,
} from '@player/services/ask-choice'
import { useEffect, useRef, useSyncExternalStore } from 'react'

const button =
  'focus-visible:outline-focus tap-target cursor-pointer rounded-editorial border-2 px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2'

/** The open question, or nothing. */
export function ChoiceDialog() {
  const request = useSyncExternalStore(
    subscribeChoice,
    getPendingChoice,
    () => undefined
  )
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !request) return
    if (!dialog.open) dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-primary]')?.focus()
    const onCancel = (event: Event) => {
      event.preventDefault()
      answerChoice(null)
    }
    // A press on the backdrop lands on the dialog itself.
    const onBackdrop = (event: MouseEvent) => {
      if (event.target === dialog) answerChoice(null)
    }
    dialog.addEventListener('cancel', onCancel)
    dialog.addEventListener('click', onBackdrop)
    return () => {
      dialog.removeEventListener('cancel', onCancel)
      dialog.removeEventListener('click', onBackdrop)
    }
  }, [request])
  if (!request) return null
  return (
    <dialog
      ref={ref}
      aria-labelledby="choice-title"
      aria-describedby={request.description ? 'choice-hint' : undefined}
      className="border-border-strong bg-surface-raised shadow-hard text-on-surface backdrop:bg-scrim/70 m-auto flex w-[min(92vw,420px)] flex-col gap-4 rounded-editorial border-2 p-5 motion-safe:animate-scrim-in"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="choice-title"
          className="font-heading text-base font-bold text-neutral-50"
        >
          {request.title}
        </h2>
        {request.description ? (
          <p id="choice-hint" className="text-sm text-neutral-300">
            {request.description}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => answerChoice(null)}
          className={`${button} border-border text-neutral-300 hover:bg-white/10`}
        >
          Cancel
        </button>
        {request.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            data-primary={choice.isPrimary || undefined}
            onClick={() => answerChoice(choice.id)}
            className={`${button} ${choice.isPrimary ? 'border-brand-500 bg-brand-600 text-neutral-50 hover:bg-brand-500' : 'border-border-strong text-neutral-50 hover:bg-white/10'}`}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </dialog>
  )
}
