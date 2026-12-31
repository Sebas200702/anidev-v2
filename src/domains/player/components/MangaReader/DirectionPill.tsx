/**
 * DirectionPill — the reading direction cue of the fullscreen bar.
 *
 * @module domains/player/components/MangaReader/DirectionPill
 * @remarks
 * Mockup FIG. 15: `← RTL`, `LTR →` or `↕ VERT`, 28px, 1px `neutral-500`
 * border, mono 10px. It is one of the three always-together cues (pill,
 * slider fill side, arrow flip).
 */
import { clientText } from '@shared/i18n/translate/client'
import type { ReadingDirection } from '@player/engines/manga'
import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowsVertical,
} from '@tabler/icons-react'

const ICON = 'text-brand-300 size-3.5'

/** Direction pill. */
export function DirectionPill(
  props: Readonly<{ direction: ReadingDirection }>
) {
  const { direction } = props
  return (
    <span
      data-manga-direction
      className="font-label bg-surface/60 rounded-editorial text-10 ml-1 inline-flex h-7 items-center gap-1.5 border border-neutral-500 px-2.5 tracking-[0.16em] text-neutral-50 uppercase"
    >
      {direction === 'rtl' ? (
        <IconArrowLeft aria-hidden="true" className={ICON} />
      ) : null}
      {direction === 'vertical' ? (
        <IconArrowsVertical aria-hidden="true" className={ICON} />
      ) : null}
      {direction === 'vertical' ? clientText('Vert') : direction}
      {direction === 'ltr' ? (
        <IconArrowRight aria-hidden="true" className={ICON} />
      ) : null}
    </span>
  )
}
