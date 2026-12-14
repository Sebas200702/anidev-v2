/**
 * Showcase entries of the episode subtitle style and timeline preview.
 *
 * @module domains/player/showcase/episode-extra-entries
 */
import PreviewBubbleShowcase from '@player/components/EpisodeDockBar/PreviewBubbleShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import { episodeItemFixture } from '../fixtures'

/** Subtitle style drawer and the timeline hover bubble. */
export const episodeExtraShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'timeline-preview',
    title: 'Timeline preview',
    owner: 'player',
    summary:
      'Bubble over the episode timeline while hovering or scrubbing: a 160 px storyboard frame (here a rectangle of the artwork), the time and the chapter title. Without a storyboard it falls back to a hidden low-quality video, and without that to the time alone.',
    component: PreviewBubbleShowcase,
    fixture: {
      seconds: 96,
      chapterTitle: 'Opening',
      spriteUrl: episodeItemFixture.artworkUrl,
      x: 0,
      y: 0,
      width: 320,
      height: 180,
    },
    controls: [
      { name: 'seconds', label: 'Time (s)', kind: 'number' },
      { name: 'chapterTitle', label: 'Chapter', kind: 'text' },
    ],
    stageClass: 'max-w-md',
  },
]
