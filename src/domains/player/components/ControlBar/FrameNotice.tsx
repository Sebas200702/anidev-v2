/**
 * FrameNotice — a passing notice as a dashed chip on the player frame.
 *
 * @module domains/player/components/ControlBar/FrameNotice
 * @remarks Mockup "Anatomía común" B: nothing sits on the frame but
 * passing notices ("Aviso · en pausa"). The chip portals into the dock
 * frame (`[data-player-dock]`) once mounted; with no frame (server render,
 * showcase) it stays a visually hidden live region next to the bar.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

export interface FrameNoticeProps {
  text: string
  /** Accent while inside a skippable section. */
  isAccent?: boolean
}

export function FrameNotice({ text, isAccent }: Readonly<FrameNoticeProps>) {
  const [frame, setFrame] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setFrame(document.querySelector<HTMLElement>('[data-player-dock]'))
  }, [])
  const chip = (
    <span
      role="status"
      data-frame-notice
      className={`font-label bg-surface/60 pointer-events-none absolute top-5 left-5 z-30 inline-flex h-8 items-center rounded-editorial border-2 border-dashed px-3 text-[11px] tracking-[0.16em] uppercase max-sm:top-3 max-sm:left-3 ${isAccent ? 'border-brand-300 text-editorial-ink' : 'border-neutral-400 text-neutral-50'}`}
    >
      {text}
    </span>
  )
  if (!frame)
    return (
      <span role="status" className="sr-only">
        {text}
      </span>
    )
  return createPortal(chip, frame)
}
