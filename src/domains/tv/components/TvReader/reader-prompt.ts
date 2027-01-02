/**
 * The card of the TV reader: the chapter ended, or has no pages.
 *
 * @module domains/tv/components/TvReader/reader-prompt
 */
import type { MangaSessionState } from '@player/services/manga-session'
import type { PlaybackStatus } from '@player/types'
import { clientText } from '@shared/i18n/translate/client'
import type { PromptButton, TvPrompt } from '@tv/components/TvPlayer/prompt'

interface ReaderPromptInput {
  session: Pick<
    MangaSessionState,
    'status' | 'pages' | 'chapterNumber' | 'next'
  >
  playback: PlaybackStatus
  /** Title of the manga. */
  title: string
  onNext: () => void
  onRestart: () => void
  onRetry: () => void
  onLeave: () => void
}

/** The card to show, `undefined` while there is something to read. */
export const getReaderPrompt = ({
  session: { status, pages, chapterNumber, next },
  playback,
  title,
  onNext,
  onRestart,
  onRetry,
  onLeave,
}: ReaderPromptInput): TvPrompt | undefined => {
  const nextButton: PromptButton[] = next
    ? [
        {
          label: clientText('Chapter {number}', { number: next.number }),
          onPress: onNext,
        },
      ]
    : []
  const leave = { label: clientText('Chapters'), onPress: onLeave }
  if (status === 'ended' && pages.length > 0)
    return {
      id: 'end',
      kind: 'card',
      kicker: clientText('End of chapter {number}', {
        number: chapterNumber ?? '',
      }),
      title: next ? title : clientText('This is the last available chapter.'),
      buttons: [
        ...nextButton,
        ...(next ? [] : [leave]),
        { label: clientText('Reread'), onPress: onRestart },
      ],
    }
  if (pages.length > 0 || playback === 'loading' || playback === 'idle')
    return undefined
  return {
    id: 'empty',
    kind: 'card',
    kicker: title,
    title: clientText(
      'No sources found for this chapter. Try again in a moment.'
    ),
    buttons: [
      { label: clientText('Try again'), onPress: onRetry },
      ...nextButton,
      leave,
    ].slice(0, 2),
  }
}
