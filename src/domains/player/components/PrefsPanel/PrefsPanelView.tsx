/**
 * PrefsPanelView — navigation plus the section on screen, presentational.
 *
 * @module domains/player/components/PrefsPanel/PrefsPanelView
 * @remarks
 * Shell FIG. 14-20. From md up the section list sits on the left with the
 * active section marked by a brand bar. Below md the list is the first
 * screen and each section a screen with a back button. Changes apply at
 * once, so the footer only has «Restablecer sección» and «Listo».
 */
import {
  PREFS_SECTIONS,
  type PrefsSectionId,
} from '@player/utils/prefs-sections'
import { IconArrowLeft, IconChevronRight, IconX } from '@tabler/icons-react'
import { useState, type ReactNode } from 'react'

/** Props of {@link PrefsPanelView}. */
export interface PrefsPanelViewProps {
  section: PrefsSectionId
  onSection: (section: PrefsSectionId) => void
  /** Content of `section`. */
  children: ReactNode
  /** Hide the keyboard-only sections (touch devices). */
  hasKeyboard?: boolean
  /** Starts on the section screen below md (showcase and tests). */
  startsOnDetail?: boolean
  onReset: () => void
  onClose: () => void
}

const NAV_ITEM =
  'font-label focus-visible:outline-focus flex h-14 w-full cursor-pointer items-center justify-between gap-2 border-l-4 border-transparent px-4 text-left text-sm tracking-[0.08em] text-neutral-200 uppercase hover:text-neutral-50 focus-visible:outline-2 aria-current:border-brand-700 aria-current:text-neutral-50 md:h-11'

/** The panel body (the frame is the connected component's). */
export function PrefsPanelView(props: PrefsPanelViewProps) {
  const { section, hasKeyboard = true } = props
  const [isDetail, setIsDetail] = useState(props.startsOnDetail ?? false)
  const current = PREFS_SECTIONS.find((entry) => entry.id === section)
  return (
    <div data-prefs-panel className="flex h-full min-h-0 flex-col md:flex-row">
      <nav
        aria-label="Preferencias"
        className={`shrink-0 border-neutral-700 md:flex md:w-52 md:flex-col md:border-r-2 ${isDetail ? 'max-md:hidden' : 'flex flex-col'}`}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <p className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
            Preferencias
          </p>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={props.onClose}
            className="focus-visible:outline-focus cursor-pointer text-neutral-300 hover:text-neutral-50 focus-visible:outline-2 md:hidden"
          >
            <IconX aria-hidden="true" className="size-5" />
          </button>
        </div>
        {PREFS_SECTIONS.filter(
          (entry) => hasKeyboard || !entry.keyboardOnly
        ).map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-current={entry.id === section ? 'true' : undefined}
            onClick={() => {
              props.onSection(entry.id)
              setIsDetail(true)
            }}
            className={NAV_ITEM}
          >
            {entry.label}
            <IconChevronRight
              aria-hidden="true"
              className="size-4 text-neutral-400 md:hidden"
            />
          </button>
        ))}
      </nav>
      <section
        aria-label={current?.label}
        className={`flex min-h-0 min-w-0 flex-1 flex-col ${isDetail ? 'flex' : 'max-md:hidden'}`}
      >
        <header className="flex items-center gap-2 px-5 pt-4">
          <button
            type="button"
            aria-label="Volver a las secciones"
            onClick={() => setIsDetail(false)}
            className="focus-visible:outline-focus cursor-pointer text-neutral-300 hover:text-neutral-50 focus-visible:outline-2 md:hidden"
          >
            <IconArrowLeft aria-hidden="true" className="size-5" />
          </button>
          <h2 className="font-heading text-xl font-bold text-neutral-50">
            {current?.label}
          </h2>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3">
          {props.children}
        </div>
        <footer className="flex justify-between gap-2 border-t border-neutral-700 px-5 py-3">
          <button
            type="button"
            onClick={props.onReset}
            className="button-ghost focus-visible:outline-focus h-9 cursor-pointer px-3 text-xs focus-visible:outline-2"
          >
            Restablecer sección
          </button>
          <button
            type="button"
            onClick={props.onClose}
            className="button-primary focus-visible:outline-focus h-9 cursor-pointer px-5 text-xs focus-visible:outline-2"
          >
            Listo
          </button>
        </footer>
      </section>
    </div>
  )
}
