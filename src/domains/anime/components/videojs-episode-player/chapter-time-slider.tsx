/**
 * Time slider split into chapter segments with a scrub thumbnail preview.
 *
 * @module anime/components/videojs-episode-player/chapter-time-slider
 * @remarks
 * Segments come from the media's `kind="chapters"` track; without one the
 * slider renders a single segment. The thumbnail reads the storyboard track.
 */
import { Slider, TimeSlider } from '@videojs/react'
import { isSkippableChapter } from './use-active-chapter'

export const ChapterTimeSlider = () => (
  <TimeSlider.Root
    label="Seek"
    className="group/slider relative flex h-4 w-full cursor-pointer items-center"
  >
    <TimeSlider.Chapters
      className="flex h-1 w-full gap-0.5"
      renderChapter={(props, state) => (
        <div
          {...props}
          className="relative h-1 w-[var(--media-slider-chapter-width)] transition-[height] group-data-[pointing]/slider:h-1.5"
        >
          <TimeSlider.Track
            className={`relative h-full w-full overflow-hidden ${
              state.cue && isSkippableChapter(state.cue.text)
                ? 'bg-brand-300/45'
                : 'bg-white/30'
            }`}
          >
            <TimeSlider.Buffer className="absolute inset-y-0 left-0 w-[var(--media-slider-chapter-buffer)] bg-white/45" />
            <TimeSlider.Fill className="absolute inset-y-0 left-0 w-[var(--media-slider-chapter-fill)] bg-brand-700" />
          </TimeSlider.Track>
        </div>
      )}
    />
    <TimeSlider.Thumb className="absolute left-[var(--media-slider-fill)] size-3.5 -translate-x-1/2 rounded-full bg-neutral-50" />
    <TimeSlider.Preview className="pointer-events-none absolute bottom-6 left-[var(--media-slider-pointer)] hidden -translate-x-1/2 flex-col overflow-hidden rounded-[2px] border border-neutral-500 bg-neutral-950 group-data-[pointing]/slider:flex">
      <Slider.Thumbnail.Root className="block w-40 data-[hidden]:hidden">
        <Slider.Thumbnail.Image className="block w-full" />
      </Slider.Thumbnail.Root>
      <div className="flex justify-center gap-2 px-2 py-1 font-label text-[11px] uppercase tracking-[0.12em]">
        <TimeSlider.Value type="pointer" />
        <TimeSlider.ChapterTitle className="text-brand-300" />
      </div>
    </TimeSlider.Preview>
  </TimeSlider.Root>
)
