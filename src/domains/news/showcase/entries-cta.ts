/**
 * Showcase entry of the closing CTA of `/news`.
 *
 * @module domains/news/showcase/entries-cta
 */
import type { ShowcaseEntry } from '@components/showcase'
import { NewsCta } from '@news/components/news-cta'

const pick = {
  line: 'Black Clover 2nd Season · Episode 13',
  href: '/anime/5114',
  imageUrl: '/media/anime/5114/banner',
}

export const newsCtaShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'news-cta',
    title: 'NewsCta',
    owner: 'news',
    summary: 'Closing CTA of /news: watch, read or play.',
    component: NewsCta,
    fixture: {
      picks: {
        watch: pick,
        read: {
          line: 'One Piece · new chapter',
          spine: 'One Piece',
          href: '/manga/13',
          imageUrl: '/media/manga/13/cover/large',
        },
        play: {
          line: 'Yorushika · Kusuriya opening',
          href: '/music/1',
          imageUrl: '/media/music/1/cover',
          audioUrl: '/media/music/1/audio',
          title: 'Kumo wo Nuke',
          artist: 'Yorushika',
        },
      },
    },
    controls: [{ name: 'picks', label: 'Picks', kind: 'json' }],
  },
]
