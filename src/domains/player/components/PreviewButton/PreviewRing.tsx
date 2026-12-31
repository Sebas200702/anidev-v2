/**
 * PreviewRing — the 30 s preview button with its progress ring.
 *
 * @module domains/player/components/PreviewButton/PreviewRing
 * @remarks
 * The small button of a music card: one press starts the 30 s preview, the
 * next one stops it. The ring fills while it plays; a track with no preview
 * shows it disabled. Presentational.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from '@tabler/icons-react'
import type { Ref } from 'react'

/** Props of {@link PreviewRing}. */
export interface PreviewRingProps {
  status: 'idle' | 'loading' | 'playing' | 'unavailable' | 'error'
  /** 0-1 of the 30 s played. */
  progress: number
  onToggle: () => void
  /** Intent to press (pointer down or focus): buffer the audio. */
  onPrime?: () => void
  /** Size and placement classes; defaults to a 36 px button. */
  className?: string
  /** The button element (React 19 passes `ref` as a prop). */
  ref?: Ref<HTMLButtonElement>
}

const getLabel = (status: PreviewRingProps['status']) => {
  if (status === 'unavailable') return clientText('No preview')
  if (status === 'playing' || status === 'loading')
    return clientText('Stop preview')
  return clientText('Play 30-second preview')
}

/** Ring button that starts or stops the preview. */
export function PreviewRing({
  status,
  progress,
  onToggle,
  onPrime,
  className = 'size-9',
  ref,
}: Readonly<PreviewRingProps>) {
  const isPlaying = status === 'playing'
  const isActive = isPlaying || status === 'loading'
  const percent = `${Math.min(Math.max(progress, 0), 1) * 100}%`
  return (
    <button
      ref={ref}
      type="button"
      aria-label={getLabel(status)}
      aria-pressed={isActive}
      aria-busy={status === 'loading'}
      title={status === 'error' ? clientText('Preview unavailable') : undefined}
      data-preview-error={status === 'error' ? '' : undefined}
      disabled={status === 'unavailable'}
      onClick={onToggle}
      onPointerDown={onPrime}
      onFocus={onPrime}
      style={{ '--p': isPlaying ? percent : '0%' } as never}
      className={`focus-visible:outline-focus grid ${className} shrink-0 cursor-pointer place-items-center rounded-full border-2 border-neutral-500 bg-[conic-gradient(var(--color-brand-300)_var(--p),transparent_0)] text-neutral-50 transition-colors hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-busy:animate-pulse aria-pressed:border-brand-300 data-preview-error:border-danger data-preview-error:opacity-60`}
    >
      <span className="bg-surface grid size-6 place-items-center rounded-full">
        {isActive ? (
          <IconPlayerPauseFilled aria-hidden="true" className="size-3.5" />
        ) : (
          <IconPlayerPlayFilled aria-hidden="true" className="size-3.5" />
        )}
      </span>
    </button>
  )
}
