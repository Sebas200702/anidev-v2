/**
 * Bottom control bar of the episode player.
 *
 * @module anime/components/videojs-episode-player/controls
 * @remarks
 * Presentational: reads player state through the typed `usePlayer` and
 * dispatches its actions. Menus use Video.js `Menu` primitives so focus,
 * keyboard and popover placement stay accessible.
 */
import { Menu, useCaptionsOptions, useQualityOptions } from '@videojs/react'
import { ChapterTimeSlider } from './chapter-time-slider'
import { usePlayer } from './episode-player-store'
import { useActiveChapter } from './use-active-chapter'

const formatTime = (seconds: number): string => {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const iconButton =
  'flex size-11 items-center justify-center rounded-[2px] text-neutral-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-brand-300 disabled:opacity-40'

const Icon = ({ d }: { d: string }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
)

interface OptionsMenuProps {
  label: string
  options: ReturnType<typeof useQualityOptions>
}

const OptionsMenu = ({ label, options }: OptionsMenuProps) => {
  if (!options || options.hidden) return null
  return (
    <Menu.Root side="top" align="end">
      <Menu.Trigger
        render={
          <button
            type="button"
            className={`${iconButton} w-auto gap-2 px-3 font-label text-[11px] uppercase tracking-[0.14em]`}
          />
        }
        disabled={options.disabled}
      >
        <span className="text-neutral-400">{label}</span>
        {options.selectedLabel}
      </Menu.Trigger>
      <Menu.Popup className="min-w-44 rounded-[2px] border border-neutral-700 bg-neutral-950/95 py-2 text-sm">
        <Menu.Content>
          <Menu.RadioGroup
            value={options.value}
            onValueChange={options.setValue}
            aria-label={label}
          >
            {options.options.map((option) => (
              <Menu.RadioItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="flex cursor-pointer items-center px-4 py-2 text-neutral-300 data-[checked]:text-neutral-50 data-[highlighted]:bg-white/10"
              >
                {option.label}
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Popup>
    </Menu.Root>
  )
}

interface EpisodePlayerControlsProps {
  /** Link to the next episode; hides the button when absent. */
  nextEpisodeHref?: string
}

export const EpisodePlayerControls = ({
  nextEpisodeHref,
}: EpisodePlayerControlsProps) => {
  const store = usePlayer()
  const paused = usePlayer((s) => s.paused)
  const currentTime = usePlayer((s) => s.currentTime)
  const duration = usePlayer((s) => s.duration)
  const muted = usePlayer((s) => s.muted)
  const isFullscreen = usePlayer((s) => s.isFullscreen)
  const pipAvailability = usePlayer((s) => s.pictureInPictureAvailability)
  const captions = useCaptionsOptions()
  const quality = useQualityOptions()
  const chapter = useActiveChapter()

  return (
    <div
      className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pt-10 pb-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 data-[paused]:opacity-100"
      data-paused={paused ? '' : undefined}
    >
      <ChapterTimeSlider />
      <div className="mt-1 flex items-center gap-0.5">
        <button
          type="button"
          className={iconButton}
          aria-label={paused ? 'Play' : 'Pause'}
          onClick={() => {
            if (paused) {
              store.play().catch(() => undefined)
            } else {
              store.pause()
            }
          }}
        >
          <Icon d={paused ? 'M7 5l12 7-12 7z' : 'M8 5v14M16 5v14'} />
        </button>
        {nextEpisodeHref && (
          <a
            href={nextEpisodeHref}
            className={iconButton}
            aria-label="Next episode"
          >
            <Icon d="M18 5v14M5 5l10 7-10 7z" />
          </a>
        )}
        <button
          type="button"
          className={iconButton}
          aria-label={muted ? 'Unmute' : 'Mute'}
          onClick={() => store.setMuted(!muted)}
        >
          <Icon
            d={
              muted
                ? 'M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6'
                : 'M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 010 6'
            }
          />
        </button>
        <span className="ml-2 font-label text-xs text-neutral-200">
          {formatTime(currentTime)}{' '}
          <span className="text-neutral-400">/ {formatTime(duration)}</span>
        </span>
        {chapter && (
          <span className="ml-3 font-label text-[10px] uppercase tracking-[0.2em] text-brand-300">
            {chapter.text}
          </span>
        )}
        <span className="flex-1" />
        <OptionsMenu label="Subtitles" options={captions} />
        <OptionsMenu label="Quality" options={quality} />
        <button
          type="button"
          className={iconButton}
          aria-label="Picture in picture"
          disabled={pipAvailability !== 'available'}
          onClick={() => {
            store.requestPictureInPicture().catch(() => undefined)
          }}
        >
          <Icon d="M3 5h18v14H3zM12 11h7v6h-7z" />
        </button>
        <button
          type="button"
          className={iconButton}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          onClick={() => {
            if (isFullscreen) {
              store.exitFullscreen().catch(() => undefined)
            } else {
              store.requestFullscreen().catch(() => undefined)
            }
          }}
        >
          <Icon d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
        </button>
      </div>
    </div>
  )
}
