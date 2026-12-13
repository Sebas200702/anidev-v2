/**
 * PreviewRing — the 30 s preview button with its progress ring.
 *
 * @module domains/player/components/PreviewButton/PreviewRing
 * @remarks
 * music.html FIG. 09: a ring button beside the solid full-play button. The
 * ring fills while the preview plays; a track with no preview shows it
 * disabled. Presentational.
 */
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from '@tabler/icons-react'

/** Props of {@link PreviewRing}. */
export interface PreviewRingProps {
  status: 'idle' | 'loading' | 'playing' | 'unavailable' | 'error'
  /** 0-1 of the 30 s played. */
  progress: number
  onToggle: () => void
}

const getLabel = (status: PreviewRingProps['status']) => {
  if (status === 'unavailable') return 'Sin vista previa'
  if (status === 'playing') return 'Pausar vista previa'
  return 'Escuchar 30 s'
}

/** Ring button that starts or stops the preview. */
export function PreviewRing({ status, progress, onToggle }: PreviewRingProps) {
  const isPlaying = status === 'playing'
  const percent = `${Math.min(Math.max(progress, 0), 1) * 100}%`
  return (
    <button
      type="button"
      aria-label={getLabel(status)}
      aria-pressed={isPlaying}
      aria-busy={status === 'loading'}
      disabled={status === 'unavailable'}
      onClick={onToggle}
      style={{ '--p': isPlaying ? percent : '0%' } as never}
      className="focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-neutral-500 bg-[conic-gradient(var(--color-brand-300)_var(--p),transparent_0)] text-neutral-50 transition-colors hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-busy:animate-pulse aria-pressed:border-brand-300"
    >
      <span className="bg-surface grid size-6 place-items-center rounded-full">
        {isPlaying ? (
          <IconPlayerPauseFilled aria-hidden="true" className="size-3.5" />
        ) : (
          <IconPlayerPlayFilled aria-hidden="true" className="size-3.5" />
        )}
      </span>
    </button>
  )
}
