/**
 * Notice — status of the lyric view: looking up, failed, or no lyrics for
 * the song (MusicAudio, FIG. 03: label, microphone, sentence, dashed Retry).
 *
 * @module domains/player/components/LyricsStage/Notice
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconMicrophone2 } from '@tabler/icons-react'

const MESSAGE =
  'block font-label text-xs tracking-[0.16em] text-neutral-300 uppercase'
const RETRY =
  'font-label focus-visible:outline-focus rounded-editorial h-9 cursor-pointer border-2 border-dashed border-neutral-300 px-3 text-11 tracking-[0.16em] text-neutral-50 uppercase hover:border-neutral-50 focus-visible:outline-2'

/** Props of {@link Notice}. */
export interface NoticeProps {
  children: string
  onRetry?: () => void
}

/** Centered status text with an optional Retry button. */
export function Notice(props: Readonly<NoticeProps>) {
  return (
    <div className="grid flex-1 place-content-center place-items-center gap-3 p-6 text-center">
      <output className={MESSAGE}>{props.children}</output>
      {props.onRetry ? (
        <button type="button" onClick={props.onRetry} className={RETRY}>
          {clientText('Retry')}
        </button>
      ) : null}
    </div>
  )
}

/** No lyrics for the song, named when its title is known. */
export function NoLyrics(
  props: Readonly<{ title?: string; onRetry: () => void }>
) {
  const song = props.title ? `“${props.title}”` : clientText('this song')
  return (
    <div className="flex flex-1 flex-col items-start justify-center gap-3.5 px-8 py-6 max-sm:gap-2 max-sm:px-4 max-sm:py-3">
      <span className="font-label text-10 tracking-[0.2em] text-neutral-400 uppercase">
        {clientText('Lyrics')}
      </span>
      <IconMicrophone2
        aria-hidden="true"
        strokeWidth={1.5}
        className="size-12 text-neutral-500 max-sm:size-7"
      />
      <output className="max-w-[32ch] text-base text-neutral-200 max-sm:text-sm">
        {clientText('We don’t have the lyrics for')} {song}
        {clientText('yet.') === 'yet.' ? ' yet.' : clientText('yet.')}
      </output>
      <button type="button" onClick={props.onRetry} className={RETRY}>
        {clientText('Retry')}
      </button>
    </div>
  )
}
