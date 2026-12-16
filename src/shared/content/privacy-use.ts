/**
 * Privacy page sections about sharing, retention and contact.
 *
 * @module shared/content/privacy-use
 */
import {
  IconAdjustments,
  IconBrandGoogle,
  IconBrandYoutube,
  IconBrowser,
  IconBug,
  IconClock,
  IconCloud,
  IconFileImport,
  IconRefresh,
  IconSearch,
  IconServer,
  IconShare3,
  IconTrash,
  IconUser,
  IconVideo,
} from '@tabler/icons-react'
import type { ContentSection } from '@components/prose'
import { CONTACT_EMAIL } from './constants'

export const PRIVACY_USE_SECTIONS: readonly ContentSection[] = [
  {
    id: 'sharing',
    icon: IconShare3,
    title: 'Who else is involved',
    kanji: '共有',
    blocks: [
      {
        type: 'p',
        text: 'We do not sell or rent your data. These parties take part in running the service:',
      },
      {
        type: 'table',
        caption: 'Third parties involved in running AniDev',
        icons: [
          IconCloud,
          IconServer,
          IconBrandGoogle,
          IconFileImport,
          IconVideo,
          IconBrandYoutube,
          IconBug,
        ],
        head: ['Who', 'What they see', 'Learn more'],
        rows: [
          [
            '**Cloudflare**',
            'It sits in front of the site as a CDN and proxy, so it sees the requests that reach us.',
            '[Privacy policy](https://www.cloudflare.com/privacypolicy/)',
          ],
          [
            '**Our hosting**',
            'A server we operate; the database, cache and uploaded images live there.',
            'Operated by us',
          ],
          [
            '**Google**, only if you choose Google sign-in',
            'We receive your email, name and picture.',
            '[Privacy policy](https://policies.google.com/privacy)',
          ],
          [
            '**MyAnimeList and AniList**, only when you import a list',
            'We send the public username you typed.',
            '[MyAnimeList](https://myanimelist.net/about/privacy_policy), [AniList](https://anilist.co/terms)',
          ],
          [
            '**Episode providers**',
            'They never see you: episode streams, subtitles and keys are fetched by our server and delivered through AniDev, so they only see our server.',
            'Not applicable',
          ],
          [
            '**AnimeThemes and YouTube**',
            'Your browser connects to them directly when you play theme songs and videos (AnimeThemes) or watch trailers and see their thumbnails (YouTube). They see your IP address and handle it under their own policies.',
            '[AnimeThemes](https://animethemes.moe), [YouTube](https://policies.google.com/privacy)',
          ],
          [
            '**Error monitoring**',
            'Technical error reports go to a self-hosted tracker we operate when it is enabled; credentials are removed from them.',
            'Operated by us',
          ],
        ],
      },
    ],
  },
  {
    id: 'retention-and-deletion',
    icon: IconTrash,
    title: 'Keeping and deleting data',
    kanji: '削除',
    blocks: [
      {
        type: 'table',
        caption: 'How long data is kept and how to remove it',
        icons: [IconUser, IconSearch, IconClock, IconBrowser],
        head: ['Data', 'How long', 'How to remove it'],
        rows: [
          [
            'Account data',
            'While your account exists.',
            `Write to [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}) from the address of the account.`,
          ],
          [
            'Recent searches',
            'Only your 50 latest are kept.',
            'Removed with your account.',
          ],
          [
            'Your IP address for rate limits',
            'About a minute, in the cache.',
            'Nothing to do; it is only used to apply rate limits.',
          ],
          [
            'Player settings, queue, positions and cookies in your browser',
            'Until you clear them.',
            'Clear the site data in your browser settings.',
          ],
        ],
      },
      {
        type: 'p',
        text: `Account data stays while your account exists. To delete your account or any of its data, write to [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}) from the address of the account. Deleting an account also removes its profile, lists, progress, playlists and search history.`,
      },
      {
        type: 'p',
        text: 'To remove data kept in your browser (player settings, queue, local positions, cookies), clear the site data in your browser settings.',
      },
    ],
  },
  {
    id: 'your-choices',
    icon: IconAdjustments,
    title: 'Your choices',
    kanji: '選択',
    blocks: [
      {
        type: 'p',
        text: 'You can use AniDev without an account, block cookies (you will not be able to sign in), and ask for a copy, correction or deletion of your data by email. The preference fields on your profile are optional.',
      },
    ],
  },
  {
    id: 'changes-and-contact',
    icon: IconRefresh,
    title: 'Changes and contact',
    kanji: '更新',
    blocks: [
      {
        type: 'p',
        text:
          'When this policy changes, the date at the top changes with it. Questions about it go to the [contact page](/contact) or [' +
          CONTACT_EMAIL +
          '](mailto:' +
          CONTACT_EMAIL +
          ').',
      },
    ],
  },
]
