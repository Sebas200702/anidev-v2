/**
 * Audio (SUB/DUB) and source selectors under the player.
 *
 * @module anime/components/videojs-episode-player/source-picker
 */
import type {
  AudioTrackGroup,
  EpisodePlaybackSource,
} from '../episode-player/types'

const AUDIO_LABELS: Record<AudioTrackGroup, string> = {
  sub: 'SUB',
  dub: 'DUB',
}

const fieldLabel =
  'font-label text-[10px] uppercase tracking-[0.2em] text-neutral-400'

interface SourcePickerProps {
  audioGroups: readonly AudioTrackGroup[]
  audio: AudioTrackGroup
  onAudioChange: (audio: AudioTrackGroup) => void
  sources: readonly EpisodePlaybackSource[]
  activeSourceId: number
  onSourceChange: (id: number) => void
}

export const SourcePicker = ({
  audioGroups,
  audio,
  onAudioChange,
  sources,
  activeSourceId,
  onSourceChange,
}: SourcePickerProps) => (
  <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-neutral-900 pt-4">
    <div className="flex flex-col gap-2">
      <span className={fieldLabel}>Audio</span>
      <div className="flex rounded-[2px] border border-neutral-700">
        {audioGroups.map((group) => (
          <button
            key={group}
            type="button"
            aria-pressed={group === audio}
            onClick={() => onAudioChange(group)}
            className="h-9.5 px-4 font-label text-xs tracking-[0.18em] text-neutral-300 transition-colors hover:text-white aria-pressed:bg-neutral-50 aria-pressed:text-neutral-950"
          >
            {AUDIO_LABELS[group]}
          </button>
        ))}
      </div>
    </div>

    <div className="flex flex-col gap-2">
      <span className={fieldLabel}>Source</span>
      <div className="flex flex-wrap gap-2">
        {sources.map((source) => (
          <button
            key={source.id}
            type="button"
            aria-pressed={source.id === activeSourceId}
            onClick={() => onSourceChange(source.id)}
            className="flex h-9.5 items-center gap-2 rounded-[2px] border-2 border-neutral-700 px-3.5 font-label text-xs uppercase tracking-[0.14em] text-neutral-300 transition-colors hover:border-neutral-400 hover:text-white aria-pressed:border-brand-700 aria-pressed:bg-white/5 aria-pressed:text-white"
          >
            {source.provider}
            <span className="text-[11px] normal-case tracking-normal text-neutral-400">
              {source.quality ?? source.serverName}
            </span>
          </button>
        ))}
      </div>
    </div>
  </div>
)
