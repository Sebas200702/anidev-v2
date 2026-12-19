/**
 * Showcase entries of the episode subtitle style and timeline preview.
 *
 * @module domains/player/showcase/episode-extra-entries
 */
import PreviewBubbleShowcase from '@player/components/EpisodeDockBar/preview-bubble-showcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { episodeItemFixture } from '@player/fixtures'
import { textControl, numberControl } from './controls'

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
      numberControl('seconds', 'Time (s)'),
      textControl('chapterTitle', 'Chapter'),
    ],
    stageClass: 'max-w-md',
  },
]
