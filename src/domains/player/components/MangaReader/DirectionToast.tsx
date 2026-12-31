/**
 * DirectionToast — centre toast confirming a reading direction change.
 *
 * @module domains/player/components/MangaReader/DirectionToast
 * @remarks
 * Mockup FIG. 14: shows for 1.5 seconds when the direction changes, never on
 * the first render. Presentational: the direction comes in as a prop.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { ReadingDirection } from '@player/engines/manga'
import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowsVertical,
} from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'

/** How long the toast stays on screen. */
const TOAST_MS = 1500

const LABELS: Record<ReadingDirection, string> = {
  rtl: 'Manga · Right to left',
  ltr: 'Comic · Left to right',
  vertical: 'Webtoon · Vertical',
}

const ICONS = {
  rtl: IconArrowLeft,
  ltr: IconArrowRight,
  vertical: IconArrowsVertical,
} as const

/** Props of {@link DirectionToast}. */
export interface DirectionToastProps {
  direction: ReadingDirection
}

/** Toast shown when `direction` changes. */
export function DirectionToast({ direction }: Readonly<DirectionToastProps>) {
  const previous = useRef(direction)
  const [shown, setShown] = useState<ReadingDirection | null>(null)
  useEffect(() => {
    if (previous.current === direction) return
    previous.current = direction
    setShown(direction)
    const timer = setTimeout(() => setShown(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [direction])
  if (!shown) return null
  const Icon = ICONS[shown]
  return (
    <output
      data-manga-toast
      className="font-label bg-surface/85 rounded-editorial pointer-events-none absolute top-1/2 left-1/2 z-30 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 border border-neutral-500 px-4 py-2.5 text-11 tracking-[0.18em] whitespace-nowrap text-neutral-50 uppercase"
    >
      <Icon aria-hidden="true" className="text-brand-300 size-4" />
      {clientText(LABELS[shown])}
    </output>
  )
}
