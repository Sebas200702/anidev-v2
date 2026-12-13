/**
 * TrailerMoreMenu — the "Más" popover that holds the tickets on small screens.
 *
 * @module domains/player/components/TrailerDockBar/TrailerMoreMenu
 * @remarks
 * Below `sm` the ticket row does not fit (shared-patterns 15.6): subtitles,
 * speed, the informational quality and "Abrir en YouTube" collapse into this
 * popover, which opens below (or above when short on room), closes on Escape and outside press, and
 * keeps the same choices as the desktop tickets.
 */
import { IconCheck, IconDots, IconExternalLink } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import {
  getMenuPositionClass,
  useMenuPlacement,
} from '../TicketMenu/use-menu-placement'
import { getCaptionsLabel, getQualityLabel, getSpeedLabel } from './helpers'
import { TICKET } from './TrailerMenu'
import type { TrailerTicketsProps } from './TrailerTickets'

const HEADING =
  'font-label px-3 pt-2 pb-1 text-[10px] tracking-[0.16em] text-neutral-400 uppercase'
const ITEM =
  'focus-visible:outline-focus flex h-9 w-full cursor-pointer items-center gap-2 rounded-editorial px-3 text-left text-sm text-neutral-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-checked:text-neutral-50'

interface MoreItemProps {
  label: string
  isChecked: boolean
  onSelect: () => void
}

function MoreItem({ label, isChecked, onSelect }: MoreItemProps) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={isChecked}
      className={ITEM}
      onClick={onSelect}
    >
      <span className="flex-1 truncate">{label}</span>
      {isChecked ? <IconCheck aria-hidden="true" className="size-4" /> : null}
    </button>
  )
}

/** "Más" ticket plus its popover. */
export function TrailerMoreMenu(props: TrailerTicketsProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLSpanElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const position = useMenuPlacement(isOpen, rootRef, menuRef)
  const tracks = props.captions?.tracks ?? []
  const choose = (apply: () => void) => () => {
    apply()
    setIsOpen(false)
  }

  useEffect(() => {
    if (!isOpen) return
    const onPress = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen])

  return (
    <span ref={rootRef} className="relative sm:hidden">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className={TICKET}
        onClick={() => setIsOpen((open) => !open)}
      >
        <IconDots aria-hidden="true" className="size-4 text-neutral-300" />
        Más
      </button>
      {isOpen ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Más opciones del tráiler"
          className={`border-border-strong bg-surface-raised shadow-lift absolute z-20 w-64 rounded-editorial border-2 p-1 ${getMenuPositionClass(position)}`}
        >
          <p className={HEADING}>
            Subtítulos · {getCaptionsLabel(props.captions)}
          </p>
          {tracks.length === 0 ? (
            <p className="px-3 py-1 text-xs text-neutral-400">
              Este vídeo no ofrece subtítulos
            </p>
          ) : (
            <>
              <MoreItem
                label="Desactivados"
                isChecked={!props.captions?.active}
                onSelect={choose(() => props.onSetCaptions(null))}
              />
              {tracks.map((track) => (
                <MoreItem
                  key={track.languageCode}
                  label={track.label}
                  isChecked={props.captions?.active === track.languageCode}
                  onSelect={choose(() =>
                    props.onSetCaptions(track.languageCode)
                  )}
                />
              ))}
            </>
          )}
          <p className={HEADING}>Velocidad</p>
          {props.rates.map((rate) => (
            <MoreItem
              key={rate}
              label={getSpeedLabel(rate)}
              isChecked={rate === props.rate}
              onSelect={choose(() => props.onSetRate(rate))}
            />
          ))}
          <p className={HEADING}>Calidad</p>
          <p className="px-3 py-1 text-xs text-neutral-400">
            {getQualityLabel(props.qualityHeight)} · la decide YouTube
          </p>
          <a
            href={props.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            className={`${ITEM} mt-1`}
          >
            <IconExternalLink aria-hidden="true" className="size-4" />
            Abrir en YouTube
          </a>
        </div>
      ) : null}
    </span>
  )
}
