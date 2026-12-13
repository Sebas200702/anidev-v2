/**
 * Notice — centered status message of the lyric view, with an optional retry.
 *
 * @module domains/player/components/LyricsStage/Notice
 */

const MESSAGE =
  'font-label text-xs tracking-[0.16em] text-neutral-300 uppercase'

/** Status text with an optional Retry button. */
export function Notice(props: { children: string; onRetry?: () => void }) {
  return (
    <div className="grid flex-1 place-items-center gap-3 p-6 text-center">
      <p className={MESSAGE} role="status">
        {props.children}
      </p>
      {props.onRetry ? (
        <button
          type="button"
          onClick={props.onRetry}
          className="font-label focus-visible:outline-focus rounded-editorial h-9 cursor-pointer border-2 border-neutral-500 px-4 text-[11px] tracking-[0.16em] text-neutral-50 uppercase hover:border-neutral-50 focus-visible:outline-2"
        >
          Retry
        </button>
      ) : null}
    </div>
  )
}
