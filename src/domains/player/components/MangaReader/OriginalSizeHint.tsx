/**
 * OriginalSizeHint — quiet note while an original-size page overflows the frame.
 *
 * @module domains/player/components/MangaReader/OriginalSizeHint
 * @remarks
 * Mockup FIG. 18: original fit shows the real size and the page is dragged
 * to move around. The pill never takes pointer events.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconHandMove } from '@tabler/icons-react'

/** Pill at the bottom centre of the reading frame. */
export function OriginalSizeHint() {
  return (
    <output
      data-manga-original-hint
      className="font-label bg-surface/80 rounded-editorial text-10 pointer-events-none absolute bottom-3 left-1/2 z-20 inline-flex h-8 -translate-x-1/2 items-center gap-2 border border-neutral-500 px-3 tracking-[0.16em] whitespace-nowrap text-neutral-50 uppercase backdrop-blur-sm"
    >
      <IconHandMove aria-hidden="true" className="text-brand-300 size-4" />
      {clientText('Original size · drag to pan')}
    </output>
  )
}
