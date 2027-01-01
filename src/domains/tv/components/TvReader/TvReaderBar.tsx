/**
 * TvReaderBar — what is being read, where, and the way to other chapters.
 *
 * @module domains/tv/components/TvReader/TvReaderBar
 */
import type { MangaSessionState } from '@player/services/manga-session'
import { formatPageCounter, getVisibleIndices } from '@player/utils/manga-view'
import { clientText } from '@shared/i18n/translate/client'
import {
  IconAdjustmentsHorizontal,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import { TvControl } from '@tv/components/TvPlayer/TvControl'

export interface TvReaderBarProps {
  /** Title of the manga. */
  title: string
  session: Pick<
    MangaSessionState,
    | 'chapterNumber'
    | 'next'
    | 'pages'
    | 'position'
    | 'previous'
    | 'reading'
    | 'total'
  >
  onPrevious: () => void
  onNext: () => void
  onSettings: () => void
}

export function TvReaderBar({
  title,
  session,
  onPrevious,
  onNext,
  onSettings,
}: Readonly<TvReaderBarProps>) {
  const { chapterNumber: number, pages, position, reading, total } = session
  const share = total > 1 ? (position / (total - 1)) * 100 : 100
  return (
    <div className="bg-surface/95 pointer-events-auto absolute inset-x-0 bottom-0 flex items-center gap-4 px-(--tv-safe-x) pt-4 pb-(--tv-safe-y)">
      <div className="min-w-0 flex-1">
        <p className="font-label text-on-surface-muted text-13 truncate">
          {title}
        </p>
        <h1 className="font-heading text-18 font-bold">
          {number === null
            ? clientText('Chapter')
            : clientText('Chapter {number}', { number })}
        </h1>
      </div>
      <p className="font-label text-15 tabular-nums">
        {formatPageCounter(
          getVisibleIndices(position, reading.mode, pages),
          total
        )}
      </p>
      <div data-tv-zone="row" className="flex items-center gap-2">
        {session.previous ? (
          <TvControl
            name="previous"
            label={clientText('Previous chapter')}
            icon={IconPlayerSkipBackFilled}
            onPress={onPrevious}
          />
        ) : null}
        <TvControl
          name="settings"
          label={clientText('Reading')}
          icon={IconAdjustmentsHorizontal}
          onPress={onSettings}
          hasText
        />
        {session.next ? (
          <TvControl
            name="next"
            label={clientText('Next chapter')}
            icon={IconPlayerSkipForwardFilled}
            onPress={onNext}
          />
        ) : null}
      </div>
      <span
        aria-hidden="true"
        style={{ width: `${share}%` }}
        className="absolute top-0 left-0 h-0.5 bg-neutral-50"
      />
    </div>
  )
}
