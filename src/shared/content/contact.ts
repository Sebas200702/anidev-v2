/**
 * Content of the Contact page.
 *
 * @module shared/content/contact
 */
import type { ContactCardProps, ContentSection } from '@components/prose'
import { FOOTER_SOCIAL_LINKS } from '@components/footer/constants'
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from './constants'

const COMMUNITY_DESCRIPTIONS: Record<string, string> = {
  Discord: 'Chat with the community and the team.',
  X: 'News and updates.',
  YouTube: 'Videos from the project.',
}

const communityCards: ContactCardProps[] = FOOTER_SOCIAL_LINKS.filter(
  ({ name }) => name in COMMUNITY_DESCRIPTIONS
).map(({ name, href }) => ({
  title: name,
  description: COMMUNITY_DESCRIPTIONS[name],
  label: href.replace(/^https?:\/\//, ''),
  href,
  external: true,
}))

export const CONTACT_SECTIONS: readonly ContentSection[] = [
  {
    id: 'reach-us',
    title: 'Reach us',
    kanji: '連絡',
    blocks: [
      {
        type: 'cards',
        items: [
          {
            title: 'Email',
            description:
              'General questions, account or data requests and anything private.',
            label: CONTACT_EMAIL,
            href: `mailto:${CONTACT_EMAIL}`,
          },
          {
            title: 'Report a bug',
            description:
              'Something broken or missing? Open an issue so it can be tracked in public.',
            label: 'GitHub issues',
            href: ISSUES_URL,
            external: true,
          },
          {
            title: 'Source code',
            description:
              'Read the code, suggest a change or send a pull request.',
            label: 'Sebas200702/anidev-v2',
            href: REPO_URL,
            external: true,
          },
        ],
      },
    ],
  },
  {
    id: 'community',
    title: 'Community',
    kanji: '仲間',
    blocks: [{ type: 'cards', items: communityCards }],
  },
  {
    id: 'before-you-write',
    title: 'Before you write',
    kanji: '準備',
    blocks: [
      {
        type: 'list',
        items: [
          'Check the [FAQ](/faq): many questions about playback and accounts are answered there.',
          'For a bug, say which page you were on, what you expected and what happened. A screenshot helps.',
          'For an episode that will not play, include the anime and the episode number.',
          'To request your data or its removal, write from the email address of your account.',
        ],
      },
    ],
  },
]
