/**
 * Content of the About page.
 *
 * @module shared/content/about
 */
import type { ContentSection } from '@components/prose'
import { REPO_URL } from './constants'

export const ABOUT_SECTIONS: readonly ContentSection[] = [
  {
    id: 'what-is-anidev',
    title: 'What is AniDev',
    kanji: '概要',
    blocks: [
      {
        type: 'p',
        text: 'AniDev is an open catalog to discover anime, manga and the music around them. Browse by genre, season, studio or score, read about characters and staff, and follow an anime from its page to the player.',
      },
      {
        type: 'p',
        text: 'It is a web app with no install: the pages are server-rendered, ship very little JavaScript and work on phones, tablets and desktops.',
      },
    ],
  },
  {
    id: 'what-you-can-do',
    title: 'What you can do',
    kanji: '機能',
    blocks: [
      {
        type: 'list',
        items: [
          '**Browse and search** anime, manga, music themes and characters, with filters and a relevance-ranked search.',
          '**Watch** anime in the built-in player, with subtitles or dubs when a source offers them, and resume where you stopped.',
          '**Read** manga in the chapter reader.',
          '**Listen** to opening and ending themes, with synced lyrics where available, and build playlists.',
          '**Watch together** in AniParty rooms: playback and the queue stay in sync for everyone in the room.',
          '**Keep lists** with a free account, or import a public MyAnimeList or AniList list.',
        ],
      },
    ],
  },
  {
    id: 'where-data-comes-from',
    title: 'Where the data comes from',
    kanji: '出典',
    blocks: [
      {
        type: 'p',
        text: 'Catalog data comes from [MyAnimeList](https://myanimelist.net) and [AniList](https://anilist.co). Artwork such as backgrounds and logos comes from [TheTVDB](https://thetvdb.com) and [fanart.tv](https://fanart.tv). Opening and ending themes link to [AnimeThemes](https://animethemes.moe) media.',
      },
      {
        type: 'note',
        text: 'AniDev does not host video. Episodes come from third-party providers and reach you through our own proxy. See the [FAQ](/faq) for what that means when an episode fails.',
      },
    ],
  },
  {
    id: 'open-source',
    title: 'Open source',
    kanji: '公開',
    blocks: [
      {
        type: 'p',
        text: `The whole project is public on [GitHub](${REPO_URL}). You can read the code, follow the work, report bugs and send pull requests.`,
      },
      {
        type: 'p',
        text: 'Under the hood it uses Bun, Astro with server rendering, React for the few interactive parts (the player and similar), Tailwind CSS, TypeScript, PostgreSQL with Drizzle, Better Auth and a Redis-compatible cache.',
      },
    ],
  },
  {
    id: 'who-makes-it',
    title: 'Who makes it',
    kanji: '制作',
    blocks: [
      {
        type: 'p',
        text: 'AniDev is made by Santy and Sebas. For questions, ideas or problems, see the [contact page](/contact).',
      },
    ],
  },
]
