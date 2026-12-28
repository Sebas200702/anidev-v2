/**
 * Content of the FAQ page.
 *
 * @module shared/content/faq
 */
import type { ContentSection } from '@components/prose'
import {
  IconDatabase,
  IconLifebuoy,
  IconPlayerPlay,
  IconSparkles,
} from '@tabler/icons-react'
import { CONTACT_EMAIL, ISSUES_URL } from './constants'

export const FAQ_SECTIONS: readonly ContentSection[] = [
  {
    id: 'using-anidev',
    icon: IconSparkles,
    title: 'Using AniDev',
    isSectionHeading: true,
    kanji: '使い方',
    blocks: [
      {
        type: 'faq',
        icon: IconSparkles,
        items: [
          {
            question: 'Do I need an account?',
            answer:
              'No. You can browse the catalog and watch without one, and the player keeps your position in your own browser. An account adds lists, playlists, AniParty rooms and progress that follows you across devices. You can sign up with email and password or with Google.',
          },
          {
            question: 'Does it cost anything?',
            answer:
              'No. AniDev is free and shows no ads. It is an open source project: the code is public on [GitHub](https://github.com/Sebas200702/anidev-v2).',
          },
          {
            question: 'Can I move my list from MyAnimeList or AniList?',
            answer:
              'Yes, if you have an account. The list import reads a **public** MyAnimeList or AniList list by username and adds the matching anime to your list (up to the 5000 most recently updated entries). Re-importing is safe: it updates entries instead of duplicating them, and your favorites are never touched. A private list cannot be imported.',
          },
          {
            question: 'What is AniParty?',
            answer:
              'AniParty rooms let signed-in users watch together: playback and the queue stay synchronized for everyone in the room. See [About](/about) for a look. A room can be public, invite-only (by code) or protected by a password.',
          },
        ],
      },
    ],
  },
  {
    id: 'playback',
    icon: IconPlayerPlay,
    title: 'Playback and sources',
    isSectionHeading: true,
    kanji: '再生',
    blocks: [
      {
        type: 'faq',
        icon: IconPlayerPlay,
        items: [
          {
            question: 'Why does an episode not play?',
            answer:
              'AniDev does not host video. Episodes come from third-party providers, and a provider can be slow, change its files or go offline. The player tries the other available sources when one fails and remembers failing sources for everyone. If an episode still does not play, try again later or [report it](/contact).',
          },
          {
            question: 'Are subtitles and dubs available?',
            answer:
              'When a source offers them. Each source is marked as subbed or dubbed, and the available subtitle and audio languages depend on the provider, so they vary from one anime and episode to the next.',
          },
          {
            question: 'Does AniDev store my playback position?',
            answer:
              'Yes. Without an account it stays in your browser (local storage). With an account it is also saved to our database so you can resume on another device.',
          },
        ],
      },
    ],
  },
  {
    id: 'content-and-data',
    icon: IconDatabase,
    title: 'Content and data',
    isSectionHeading: true,
    kanji: '情報',
    blocks: [
      {
        type: 'faq',
        icon: IconDatabase,
        items: [
          {
            question: 'Where does the catalog data come from?',
            answer:
              'From MyAnimeList and AniList, with artwork from TheTVDB and fanart.tv. See [About](/about) for details.',
          },
          {
            question: 'Is adult content shown?',
            answer:
              'Adult-rated titles are hidden by default from browse and search results.',
          },
          {
            question: 'What does AniDev store about me?',
            answer:
              'Only what the features you use need: your account and profile, your lists and progress, your recent searches and any avatar or banner you upload. The [Privacy page](/privacy) lists everything.',
          },
          {
            question: 'How do I delete my account or my data?',
            answer: `Write to [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}) from the address of your account and we will remove it. Your search history is capped at your 50 most recent searches.`,
          },
        ],
      },
    ],
  },
  {
    id: 'help',
    icon: IconLifebuoy,
    title: 'Getting help',
    isSectionHeading: true,
    kanji: '支援',
    blocks: [
      {
        type: 'faq',
        icon: IconLifebuoy,
        items: [
          {
            question: 'How do I report a bug or suggest something?',
            answer: `Open an issue on [GitHub](${ISSUES_URL}) or write to [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}). Say what page you were on and what you expected; screenshots help.`,
          },
          {
            question: 'Is there an API?',
            answer:
              'Yes, a public read-only JSON API for the catalog. See the [docs](/docs).',
          },
        ],
      },
    ],
  },
]
