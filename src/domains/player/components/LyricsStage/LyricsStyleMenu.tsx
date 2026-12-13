/**
 * LyricsStyleMenu — toolbar button that opens the lyrics style panel.
 *
 * @module domains/player/components/LyricsStage/LyricsStyleMenu
 * @remarks
 * Escape closes the panel and returns focus to the button.
 */
import type { LyricsStyle } from '@player/services/lyrics'
import { IconTypography } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { LyricsStylePanel } from './LyricsStylePanel'

/** Props of {@link LyricsStyleMenu}. */
export interface LyricsStyleMenuProps {
  style: LyricsStyle
  previewText?: string
  onChange: (change: Partial<LyricsStyle>) => void
  onReset: () => void
  hasBackground?: boolean
}

/** Icon button plus the panel it toggles. */
export function LyricsStyleMenu(props: Readonly<LyricsStyleMenuProps>) {
  const [isOpen, setIsOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const close = () => {
    setIsOpen(false)
    buttonRef.current?.focus()
  }
  useEffect(() => {
    if (!isOpen) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target)) return
      if (document.querySelector('[data-lyrics-style-panel]')?.contains(target))
        return
      setIsOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [isOpen])
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape is a shortcut; every control stays a button
    <span
      className="contents"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen) close()
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label="Lyrics style"
        aria-expanded={isOpen}
        aria-pressed={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="font-label focus-visible:outline-focus rounded-editorial border-border-strong aria-pressed:border-editorial-accent aria-pressed:bg-editorial-accent/15 grid size-8 cursor-pointer place-items-center border text-neutral-300 hover:border-neutral-50 focus-visible:outline-2"
      >
        <IconTypography aria-hidden="true" className="size-4" />
      </button>
      {isOpen ? (
        <LyricsStylePanel
          style={props.style}
          previewText={props.previewText}
          onChange={props.onChange}
          onReset={props.onReset}
          onClose={close}
          hasBackground={props.hasBackground}
        />
      ) : null}
    </span>
  )
}
