/**
 * LyricsBanner — the note above lyrics that are plain or still aligning.
 *
 * @module domains/player/components/LyricsStage/LyricsBanner
 */
import { IconAlertTriangle, IconLoader2 } from '@tabler/icons-react'

/** Quiet banner: icon, title and one explanatory line. */
export function LyricsBanner(props: { isPending: boolean }) {
  const Icon = props.isPending ? IconLoader2 : IconAlertTriangle
  return (
    <div
      role="status"
      className="border-border-strong bg-surface-raised rounded-editorial mx-4 mt-3 flex items-center gap-3 border px-3.5 py-2.5 text-[13px] text-neutral-200"
    >
      <Icon
        aria-hidden="true"
        className={`size-4 shrink-0 ${props.isPending ? 'text-editorial-ink motion-safe:animate-spin' : 'text-warning'}`}
        strokeWidth={1.75}
      />
      <div>
        {props.isPending ? 'Syncing lyrics…' : 'Unsynced lyrics'}
        <small className="block text-xs text-neutral-400">
          {props.isPending
            ? "We're aligning the lyrics with the audio. They'll appear shortly."
            : 'No timings: plain text, no highlighting or offset.'}
        </small>
      </div>
    </div>
  )
}
