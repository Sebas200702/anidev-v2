/**
 * EpisodePreview — the hover and scrub bubble over the timeline (E10).
 *
 * @module domains/player/components/EpisodeDockBar/EpisodePreview
 * @remarks
 * 160 px thumbnail, the time and the chapter title in `brand-300` (shared
 * patterns §6). The thumbnail is a storyboard frame when the source has one,
 * otherwise a hidden low-quality video seeked lazily; with neither, only the
 * time and chapter show.
 */
import { Picture } from '@components/picture/Picture'
import {
  PREVIEW_WIDTH_PX,
  pickPreview,
  type PreviewVideo,
  type StoryboardCue,
} from '@player/engines/episode/previews'
import { useEpisodeSession } from '@player/engines/episode/session'
import { formatClock } from '@player/utils/format-time'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { getVideoPreview } from './preview-video'

const FRAME_CLASS =
  'rounded-editorial relative aspect-video overflow-hidden bg-neutral-950'

function StoryboardFrame({ cue }: Readonly<{ cue: StoryboardCue }>) {
  const scale = PREVIEW_WIDTH_PX / cue.width
  return (
    <div
      className={FRAME_CLASS}
      style={{ width: PREVIEW_WIDTH_PX, aspectRatio: cue.width / cue.height }}
    >
      <div
        style={{
          width: cue.width,
          height: cue.height,
          overflow: 'hidden',
          transform: `scale(${scale})`,
          transformOrigin: '0 0',
        }}
      >
        <Picture
          imageUrl={cue.url}
          alt=""
          draggable={false}
          optimize={false}
          placeholder={false}
          sizing="none"
          imageStyles="contents"
          imgAttrs={{ 'data-no-blur': true }}
          imgStyle={{
            maxWidth: 'none',
            transform: `translate(${-cue.x}px, ${-cue.y}px)`,
          }}
        />
      </div>
    </div>
  )
}

function VideoFrame({
  video,
  seconds,
}: Readonly<{
  video: PreviewVideo
  seconds: number
}>) {
  const hostRef = useRef<HTMLDivElement>(null)
  const preview = getVideoPreview(video)
  useLayoutEffect(() => {
    hostRef.current?.append(preview.element)
  }, [preview])
  useEffect(() => preview.show(seconds), [preview, seconds])
  return (
    <div
      ref={hostRef}
      className={FRAME_CLASS}
      style={{ width: PREVIEW_WIDTH_PX }}
    />
  )
}

/** Props of {@link PreviewBubble}. */
export interface PreviewBubbleProps {
  seconds: number
  chapterTitle?: string
  /** Storyboard frame, when the source has one. */
  cue?: StoryboardCue
  /** Source of the hidden preview video, when there is no storyboard. */
  video?: PreviewVideo
}

/** The bubble itself, presentational. */
export function PreviewBubble({
  seconds,
  chapterTitle,
  cue,
  video,
}: Readonly<PreviewBubbleProps>) {
  return (
    <div
      className="rounded-editorial flex flex-col gap-1 border border-neutral-500 bg-neutral-950 p-1"
      data-timeline-preview
    >
      {cue ? <StoryboardFrame cue={cue} /> : null}
      {video ? <VideoFrame video={video} seconds={seconds} /> : null}
      <p className="font-label flex justify-between gap-2 px-1 text-11 tabular-nums">
        <span className="text-neutral-50">{formatClock(seconds)}</span>
        {chapterTitle ? (
          <span className="text-editorial-ink truncate">{chapterTitle}</span>
        ) : null}
      </p>
    </div>
  )
}

/** Props of {@link EpisodePreview}. */
interface EpisodePreviewProps {
  /** Position under the pointer, in seconds. */
  seconds: number
}

/** Bubble content for the position under the pointer. */
export function EpisodePreview({ seconds }: Readonly<EpisodePreviewProps>) {
  const preview = useEpisodeSession((state) => state.preview)
  const chapters = useEpisodeSession((state) => state.chapters)
  const chapter = chapters.find(
    ({ start, end }) => seconds >= start && seconds < end
  )
  return (
    <PreviewBubble
      seconds={seconds}
      chapterTitle={chapter?.title}
      cue={
        preview.kind === 'storyboard'
          ? pickPreview(preview.cues, seconds)
          : undefined
      }
      video={preview.kind === 'video' ? preview.video : undefined}
    />
  )
}

/** Render prop the timelines of the episode bars take. */
export const renderEpisodePreview = (seconds: number) => (
  <EpisodePreview seconds={seconds} />
)
