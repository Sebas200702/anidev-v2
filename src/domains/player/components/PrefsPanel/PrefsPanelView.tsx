/**
 * PrefsPanelView — navigation plus the section on screen, presentational.
 *
 * @module domains/player/components/PrefsPanel/PrefsPanelView
 * @remarks
 * Shell FIG. 14-20. From md up the section list sits on the left with the
 * active section marked by a brand bar. Below md the list is the first
 * screen and each section a screen with a back button. Changes apply at
 * once, so the footer only has "Reset section" and "Done".
 */
import {
  PREFS_SECTIONS,
  type PrefsSectionId,
} from '@player/utils/prefs-sections'
import {
  IconArrowLeft,
  IconBadgeCc,
  IconBook,
  IconChevronRight,
  IconCpu,
  IconKeyboard,
  IconPlayerPlay,
  IconX,
} from '@tabler/icons-react'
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

const SECTION_ICON = {
  playback: IconPlayerPlay,
  subtitles: IconBadgeCc,
  image: IconCpu,
  shortcuts: IconKeyboard,
  reader: IconBook,
} as const

const SectionIcon = ({ id }: { id: PrefsSectionId }) => {
  const Icon = SECTION_ICON[id]
  return <Icon aria-hidden="true" className="size-4 shrink-0" />
}

const NAV_ITEM =
  'font-label focus-visible:outline-focus flex h-14 w-full cursor-pointer items-center gap-2 border-l-[3px] border-transparent px-4 text-left text-[11px] tracking-[0.14em] text-neutral-300 uppercase hover:text-neutral-50 focus-visible:outline-2 aria-current:border-brand-700 aria-current:bg-brand-950 aria-current:text-neutral-50 md:h-10'

/** The panel body (the frame is the connected component's). */
export function PrefsPanelView(props: Readonly<PrefsPanelViewProps>) {
  const { section, hasKeyboard = true } = props
  const [isDetail, setIsDetail] = useState(props.startsOnDetail ?? false)
  const current = PREFS_SECTIONS.find((entry) => entry.id === section)
  return (
    <div data-prefs-panel className="flex h-full min-h-0 flex-col md:flex-row">
      <nav
        aria-label="Preferences"
        className={`shrink-0 border-border md:flex md:w-[168px] md:flex-col md:border-r md:py-3 ${isDetail ? 'max-md:hidden' : 'flex flex-col'}`}
      >
        <div className="flex items-center justify-between px-4 py-3 md:pt-0">
          <p className="font-label text-editorial-ink text-[11px] tracking-[0.2em] uppercase">
            Preferences
          </p>
          <button
            type="button"
            aria-label="Close"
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
            <SectionIcon id={entry.id} />
            {entry.label}
            <IconChevronRight
              aria-hidden="true"
              className="ml-auto size-4 text-neutral-400 md:hidden"
            />
          </button>
        ))}
      </nav>
      <section
        aria-label={current?.label}
        className={`flex min-h-0 min-w-0 flex-1 flex-col ${isDetail ? 'flex' : 'max-md:hidden'}`}
      >
        <header className="flex items-center gap-2 border-b border-border py-3 pr-2 pl-5">
          <button
            type="button"
            aria-label="Back to sections"
            onClick={() => setIsDetail(false)}
            className="focus-visible:outline-focus cursor-pointer text-neutral-300 hover:text-neutral-50 focus-visible:outline-2 md:hidden"
          >
            <IconArrowLeft aria-hidden="true" className="size-5" />
          </button>
          <h2 className="font-heading flex-1 text-base font-bold tracking-[0.14em] text-neutral-50 uppercase">
            {current?.label}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={props.onClose}
            className="focus-visible:outline-focus grid size-9 cursor-pointer place-items-center rounded-editorial text-neutral-50 hover:bg-white/10 focus-visible:outline-2 max-md:hidden"
          >
            <IconX aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
          {props.children}
        </div>
        <footer className="flex justify-between gap-2 border-t border-border px-3 py-2.5">
          <button
            type="button"
            onClick={props.onReset}
            className="button-ghost focus-visible:outline-focus h-9 cursor-pointer px-3 text-xs focus-visible:outline-2"
          >
            Reset section
          </button>
          <button
            type="button"
            onClick={props.onClose}
            className="button-primary focus-visible:outline-focus h-9 cursor-pointer px-5 text-xs focus-visible:outline-2"
          >
            Done
          </button>
        </footer>
      </section>
    </div>
  )
}
