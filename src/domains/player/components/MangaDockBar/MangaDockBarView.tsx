/**
 * MangaDockBarView — the docked reader bar, presentational.
 *
 * @module domains/player/components/MangaDockBar/MangaDockBarView
 * @remarks
 * The shared `ControlBar`, as the manga figure draws it: the hero turns to
 * the next page, then the page numbers around the sectioned page track,
 * previous page, thumbnails │ gear, cast, the immersive view; the meta line
 * (`Ch. 118 — Series` and `ES / Double page / Right to left / Width`)
 * below. Language, reading mode, fit, zoom and enhancement live in the
 * settings aside; other chapters are in the cards under the page.
 */
import { clientText } from '@shared/i18n/translate/client'
import { ControlBar } from '@player/components/ControlBar'
import type { ReadingDirection } from '@player/engines/manga'
import { toggleSettings } from '@player/services/settings-aside'
import { getHeroDirection } from '@player/utils/manga-view'
import {
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconLayoutGrid,
} from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { QUIET } from './constants'
import { PageTrack } from './PageTrack'

export interface MangaDockBarViewProps {
  counter: string
  sections: readonly number[]
  position: number
  total: number
  direction: ReadingDirection
  /** `Ch. 118 — Series`. */
  item: string
  /** What the settings aside has chosen (`ES / Double page / …`). */
  summary?: string
  isTrayOpen: boolean
  isImmersive: boolean
  onNextPage: () => void
  onPreviousPage: () => void
  onSeek: (page: number) => void
  onTray: () => void
  onFullscreen: () => void
  onSettings?: () => void
  isSettingsOpen?: boolean
  /** The cast button, after the gear; omitted in showcases. */
  cast?: ReactNode
}

const NEXT = { left: IconArrowLeft, right: IconArrowRight, down: IconArrowDown }
const PREVIOUS = {
  left: IconArrowRight,
  right: IconArrowLeft,
  down: IconArrowUp,
}
const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

export function MangaDockBarView(props: Readonly<MangaDockBarViewProps>) {
  const [shown = '', total = ''] = props.counter.split(' / ')
  const isLastPage =
    props.total > 0 && Number(shown.split(/[–-]/).pop()) >= props.total
  const heading = getHeroDirection(props.direction)
  const HeroIcon = NEXT[heading]
  const PreviousIcon = PREVIOUS[heading]
  return (
    <ControlBar
      dataName="manga-dock-bar"
      togetherTitle={clientText('Read this chapter with others')}
      hero={
        <button
          type="button"
          aria-label={clientText('Next page')}
          onClick={props.onNextPage}
          className="focus-visible:outline-focus text-surface shadow-hard rounded-editorial max-sm:shadow-hard-sm grid size-14 shrink-0 cursor-pointer place-items-center border-2 border-neutral-50 bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:size-10"
        >
          <HeroIcon aria-hidden="true" className="size-6" />
        </button>
      }
      position={shown}
      duration={total}
      timeline={
        <PageTrack
          sections={props.sections}
          position={props.position}
          total={props.total}
          direction={props.direction}
          onSeek={props.onSeek}
        />
      }
      transport={
        <>
          <button
            type="button"
            aria-label={clientText('Previous page')}
            className={QUIET}
            onClick={props.onPreviousPage}
          >
            <PreviousIcon {...ICON} />
          </button>
          <button
            type="button"
            aria-label={clientText('Thumbnails')}
            aria-pressed={props.isTrayOpen}
            className={QUIET}
            onClick={props.onTray}
          >
            <IconLayoutGrid {...ICON} />
          </button>
        </>
      }
      meta={{
        item: isLastPage
          ? clientText('End of {item}', {
              item: props.item.split(' — ')[0] ?? '',
            })
          : props.item,
        summary: isLastPage ? clientText('Progress saved') : props.summary,
      }}
      afterGear={
        props.cast ? (
          <span className="max-sm:hidden">{props.cast}</span>
        ) : undefined
      }
      onSettings={props.onSettings ?? toggleSettings}
      isSettingsOpen={props.isSettingsOpen}
      onFullscreen={props.onFullscreen}
      fullscreenLabel={clientText('Immersive mode')}
    />
  )
}
