/**
 * PickerFrame — modal frame of the add-to-queue picker, presentational.
 *
 * @module domains/player/components/QueueAddPicker/PickerFrame
 * @remarks
 * A native `<dialog>` opened with `showModal()`: the page behind is inert
 * (focus stays inside) and Escape closes it. Centered 440 px panel from `md`,
 * a bottom sheet below it. A press on the backdrop closes it too. The header
 * holds a back arrow while a sub-view is open.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconArrowLeft, IconX } from '@tabler/icons-react'
import { type ReactNode, useEffect, useRef } from 'react'

/** Slide-in direction of the body: into a sub-view, or back to the root. */
const getViewMotion = (view: string | undefined): string => {
  if (view === 'choose') return 'motion-safe:animate-view-forward'
  return view ? 'motion-safe:animate-view-back' : ''
}

/** Props of {@link PickerFrame}. */
export interface PickerFrameProps {
  /** Small line above the title (`Add to queue`). */
  kicker: string
  /** Anime or manga title. */
  title: string
  children: ReactNode
  onClose: () => void
  /** Shown as a back arrow when set. */
  onBack?: () => void
  /** Current sub-view; a change moves focus into the new view. */
  view?: string
  /** Static render for `/showcase` (no `showModal`). */
  isStatic?: boolean
}

const iconButton =
  'focus-visible:outline-focus tap-target grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-300 hover:bg-veil/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2'

export function PickerFrame({
  kicker,
  title,
  children,
  onClose,
  onBack,
  view,
  isStatic = false,
}: Readonly<PickerFrameProps>) {
  const ref = useRef<HTMLDialogElement>(null)
  const lastView = useRef(view)
  useEffect(() => {
    if (lastView.current === view) return
    lastView.current = view
    ref.current
      ?.querySelector<HTMLElement>(
        '[data-picker-back], [data-picker-body] button:not(:disabled)'
      )
      ?.focus()
  }, [view])
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || isStatic) return
    if (!dialog.open) dialog.showModal()
    const onCloseEvent = () => onClose()
    // A press on the backdrop lands on the dialog itself.
    const onBackdrop = (event: MouseEvent) => {
      if (event.target === dialog) dialog.close()
    }
    dialog.addEventListener('close', onCloseEvent)
    dialog.addEventListener('click', onBackdrop)
    return () => {
      dialog.removeEventListener('close', onCloseEvent)
      dialog.removeEventListener('click', onBackdrop)
    }
  }, [isStatic, onClose])
  return (
    <dialog
      ref={ref}
      open={isStatic || undefined}
      aria-labelledby="queue-add-title"
      className="border-border-strong bg-surface-raised shadow-hard text-on-surface backdrop:bg-scrim/70 flex max-h-[85dvh] w-full max-w-none flex-col border-2 p-0 open:flex not-open:hidden max-md:mx-0 max-md:mt-auto max-md:mb-0 max-md:border-x-0 max-md:border-b-0 max-md:motion-safe:animate-sheet-in md:motion-safe:animate-scrim-in md:m-auto md:max-h-[80dvh] md:w-[440px] md:rounded-editorial"
    >
      <header className="border-border flex items-center gap-2 border-b px-3 py-3">
        {onBack ? (
          <button
            type="button"
            aria-label={clientText('Back')}
            data-picker-back
            onClick={onBack}
            className={iconButton}
          >
            <IconArrowLeft aria-hidden="true" className="size-5" />
          </button>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-1">
          <p className="font-label text-brand-300 text-11 tracking-[0.16em] uppercase">
            {kicker}
          </p>
          <h2
            id="queue-add-title"
            className="font-heading truncate text-base font-bold text-neutral-50"
          >
            {title}
          </h2>
        </div>
        <button
          type="button"
          aria-label={clientText('Close')}
          onClick={() => (isStatic ? onClose() : ref.current?.close())}
          className={iconButton}
        >
          <IconX aria-hidden="true" className="size-5" />
        </button>
      </header>
      <div
        key={view}
        data-picker-body
        className={`flex min-h-0 flex-1 flex-col ${getViewMotion(view)}`}
      >
        {children}
      </div>
    </dialog>
  )
}
